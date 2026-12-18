import { BookingStatus, NotificationType, SessionStatus } from '@prisma/client';
import { bookingModel } from '../models/booking.model.js';
import { emitAvailabilityUpdate } from '../realtime/socketServer.js';
import ApiError from '../utils/ApiError.js';
import { createAndEmitNotification } from './notification.service.js';
import {
  validateCheckInPayload,
  validateCreateBookingPayload,
} from '../utils/validators.js';

const BOOKING_GRACE_MINUTES = 30;

function generateBookingCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  const alpha = Math.random().toString(36).slice(2, 4).toUpperCase();
  return `BK-NGP-${num}${alpha}`;
}

function generateBayCode(vehicleType) {
  const prefix = vehicleType === 'CAR' ? 'C' : 'B';
  const num = String(Math.floor(1 + Math.random() * 45)).padStart(2, '0');
  return `${prefix}-${num}`;
}

function parseMinutes(time24) {
  const [h, m] = (time24 || '00:00').split(':').map(Number);
  return h * 60 + m;
}

function checkWithinOperatingHours(location, arrivalTime, endTime) {
  if (location.openingTime === '00:00' && location.closingTime === '23:59') {
    return;
  }

  const openMin = parseMinutes(location.openingTime);
  const closeMin = parseMinutes(location.closingTime);

  const arrivalMin = arrivalTime.getHours() * 60 + arrivalTime.getMinutes();
  const sameDay =
    arrivalTime.getFullYear() === endTime.getFullYear() &&
    arrivalTime.getMonth() === endTime.getMonth() &&
    arrivalTime.getDate() === endTime.getDate();
  const endMin = endTime.getHours() * 60 + endTime.getMinutes();

  if (!sameDay || arrivalMin < openMin || endMin > closeMin) {
    throw new ApiError(
      400,
      `Booking must fall within operating hours (${location.operatingHours}).`
    );
  }
}

function calculateEstimatedFee(location, vehicleType, durationMinutes) {
  if (location.isFree) return 0;
  const hourlyRate =
    vehicleType === 'CAR' ? location.carRatePerHour : location.bikeRatePerHour;
  return Math.max(1, Math.ceil(durationMinutes / 60)) * hourlyRate;
}

function calculateSessionFee(location, vehicleType, entryTime, exitTime) {
  const durationMinutes = Math.max(
    1,
    Math.ceil((exitTime.getTime() - new Date(entryTime).getTime()) / 60000)
  );
  if (location.isFree) {
    return { durationMinutes, feeAmount: 0 };
  }
  const hourlyRate =
    vehicleType === 'CAR' ? location.carRatePerHour : location.bikeRatePerHour;
  const billedHours = Math.max(1, Math.ceil(durationMinutes / 60));
  return {
    durationMinutes,
    feeAmount: billedHours * hourlyRate,
  };
}

async function recordBookingHistoryInTx(tx, updatedLoc, actorId, note) {
  if (!tx.availabilityHistory || !updatedLoc) return null;
  const totalAvailable = updatedLoc.availableCarSpaces + updatedLoc.availableBikeSpaces;
  return tx.availabilityHistory.create({
    data: {
      parkingLocationId: updatedLoc.id,
      availableCarSpaces: updatedLoc.availableCarSpaces,
      availableBikeSpaces: updatedLoc.availableBikeSpaces,
      occupiedSpaces: Math.max(0, updatedLoc.totalCapacity - totalAvailable),
      totalCapacity: updatedLoc.totalCapacity,
      source: 'BOOKING_SYSTEM',
      actorId: actorId ?? null,
      note,
    },
  });
}

async function expireStaleBookingsInTx(tx, now = new Date(), updatesToEmit = []) {
  const stale = await tx.booking.findMany({
    where: {
      status: BookingStatus.CONFIRMED,
      expiresAt: { lt: now },
    },
  });

  for (const booking of stale) {
    const loc = await tx.parkingLocation.findUnique({
      where: { id: booking.parkingLocationId },
    });

    await tx.booking.update({
      where: { id: booking.id },
      data: { status: BookingStatus.EXPIRED },
    });

    if (loc) {
      const updatedLoc = await tx.parkingLocation.update({
        where: { id: loc.id },
        data: {
          availableCarSpaces:
            booking.vehicleType === 'CAR'
              ? Math.min(loc.carCapacity, loc.availableCarSpaces + 1)
              : loc.availableCarSpaces,
          availableBikeSpaces:
            booking.vehicleType === 'BIKE'
              ? Math.min(loc.bikeCapacity, loc.availableBikeSpaces + 1)
              : loc.availableBikeSpaces,
          availabilitySource: 'BOOKING_SYSTEM',
          lastAvailabilityAt: now,
        },
      });
      const historyEntry = await recordBookingHistoryInTx(
        tx,
        updatedLoc,
        booking.driverId,
        `Booking ${booking.bookingCode} expired`
      );
      updatesToEmit.push({ updatedLoc, historyEntry });
    }
  }

  return stale.length;
}

export async function expireOverdueBookings() {
  const updatesToEmit = [];
  const count = await bookingModel.runTransaction((tx) =>
    expireStaleBookingsInTx(tx, new Date(), updatesToEmit)
  );
  for (const item of updatesToEmit) {
    emitAvailabilityUpdate(item.updatedLoc, item.historyEntry);
  }
  return count;
}

export async function createBooking(driver, payload) {
  const {
    parkingLocationId,
    vehicleType,
    vehicleNumber,
    arrivalTime,
    durationMinutes,
  } = validateCreateBookingPayload(payload);

  const endTime = new Date(arrivalTime.getTime() + durationMinutes * 60 * 1000);
  const expiresAt = new Date(arrivalTime.getTime() + BOOKING_GRACE_MINUTES * 60 * 1000);
  const now = new Date();

  const expiryUpdates = [];
  const { createdBooking, updatedLoc, historyEntry } = await bookingModel.runTransaction(
    async (tx) => {
      await expireStaleBookingsInTx(tx, now, expiryUpdates);

    const location = await tx.parkingLocation.findUnique({
      where: { id: parkingLocationId },
    });

    if (!location || location.approvalStatus !== 'APPROVED' || !location.isVerified) {
      throw new ApiError(404, 'Approved parking location not found.');
    }

    if (!location.supportsBooking) {
      throw new ApiError(
        400,
        'This parking location does not support advance reservations. Walk-in parking only.'
      );
    }

    if (vehicleType === 'CAR' && (!location.supportsCar || location.carCapacity <= 0)) {
      throw new ApiError(400, 'This parking location does not accept 4-wheeler vehicles.');
    }
    if (vehicleType === 'BIKE' && (!location.supportsBike || location.bikeCapacity <= 0)) {
      throw new ApiError(400, 'This parking location does not accept 2-wheeler vehicles.');
    }

    checkWithinOperatingHours(location, arrivalTime, endTime);

    // Prevent double booking for same driver or same vehicle number across overlapping windows
    const overlappingDriverOrVehicleBooking = await tx.booking.findFirst({
      where: {
        status: { in: [BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN] },
        OR: [{ driverId: driver.id }, { vehicleNumber }],
        arrivalTime: { lt: endTime },
        endTime: { gt: arrivalTime },
      },
    });

    if (overlappingDriverOrVehicleBooking) {
      throw new ApiError(
        409,
        'Double booking prevented: you or this vehicle already have an overlapping active booking.'
      );
    }

    // Prevent booking if this vehicle already has an active parking session
    const duplicateActiveSession = await tx.parkingSession.findFirst({
      where: {
        vehicleNumber,
        status: SessionStatus.ACTIVE,
      },
    });

    if (duplicateActiveSession) {
      throw new ApiError(
        409,
        `Vehicle ${vehicleNumber} already has an active parking session.`
      );
    }

    // Verify capacity inside serializable transaction
    const availableForVehicle =
      vehicleType === 'CAR' ? location.availableCarSpaces : location.availableBikeSpaces;
    const vehicleCapacity =
      vehicleType === 'CAR' ? location.carCapacity : location.bikeCapacity;

    const overlappingBookingsCount = await tx.booking.count({
      where: {
        parkingLocationId: location.id,
        vehicleType,
        status: { in: [BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN] },
        arrivalTime: { lt: endTime },
        endTime: { gt: arrivalTime },
      },
    });

    if (availableForVehicle <= 0 || overlappingBookingsCount >= vehicleCapacity) {
      throw new ApiError(
        409,
        `No ${vehicleType.toLowerCase()} spaces available for the selected time window.`
      );
    }

    const estimatedAmount = calculateEstimatedFee(location, vehicleType, durationMinutes);

    const updatedLoc = await tx.parkingLocation.update({
      where: { id: location.id },
      data: {
        availableCarSpaces:
          vehicleType === 'CAR'
            ? Math.max(0, location.availableCarSpaces - 1)
            : location.availableCarSpaces,
        availableBikeSpaces:
          vehicleType === 'BIKE'
            ? Math.max(0, location.availableBikeSpaces - 1)
            : location.availableBikeSpaces,
        availabilitySource: 'BOOKING_SYSTEM',
        lastAvailabilityAt: now,
      },
    });

    const createdBooking = await tx.booking.create({
      data: {
        bookingCode: generateBookingCode(),
        parkingLocationId: location.id,
        driverId: driver.id,
        vehicleType,
        vehicleNumber,
        arrivalTime,
        durationMinutes,
        endTime,
        expiresAt,
        estimatedAmount,
        status: BookingStatus.CONFIRMED,
      },
      include: {
        parkingLocation: {
          select: {
            id: true,
            name: true,
            address: true,
            area: true,
            isFree: true,
            carRatePerHour: true,
            bikeRatePerHour: true,
            operatingHours: true,
          },
        },
      },
    });

    const historyEntry = await recordBookingHistoryInTx(
      tx,
      updatedLoc,
      driver.id,
      `Reservation ${createdBooking.bookingCode} created`
    );

    return { createdBooking, updatedLoc, historyEntry };
  });

  for (const item of expiryUpdates) {
    emitAvailabilityUpdate(item.updatedLoc, item.historyEntry);
  }
  emitAvailabilityUpdate(updatedLoc, historyEntry);

  await createAndEmitNotification({
    userId: driver.id,
    type: NotificationType.BOOKING_CONFIRMED,
    title: `Booking Confirmed: ${createdBooking.parkingLocation?.name}`,
    message: `Reservation ${createdBooking.bookingCode} (${createdBooking.vehicleType} • ${createdBooking.vehicleNumber}) is confirmed.`,
    relatedId: createdBooking.id,
  });

  return createdBooking;
}

export async function getDriverBookings(driverId) {
  await expireOverdueBookings();
  return bookingModel.findDriverBookings(driverId);
}

export async function getBookingById(bookingId, actor) {
  await expireOverdueBookings();
  const booking = await bookingModel.findBookingById(bookingId);
  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  const isOwnerDriver = booking.driverId === actor.id;
  const isLotProvider = booking.parkingLocation?.providerId === actor.id;
  const isAdmin = actor.role === 'ADMIN';

  if (!isOwnerDriver && !isLotProvider && !isAdmin) {
    throw new ApiError(403, 'Forbidden: you do not have access to this booking.');
  }

  return booking;
}

export async function cancelBooking(bookingId, driver, payload = {}) {
  const now = new Date();
  const reason =
    typeof payload.reason === 'string' && payload.reason.trim()
      ? payload.reason.trim().slice(0, 200)
      : 'Cancelled by driver';

  const expiryUpdates = [];
  const { updatedBooking, updatedLoc, historyEntry } = await bookingModel.runTransaction(
    async (tx) => {
      await expireStaleBookingsInTx(tx, now, expiryUpdates);

    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { parkingLocation: true },
    });

    if (!booking) {
      throw new ApiError(404, 'Booking not found.');
    }
    if (booking.driverId !== driver.id) {
      throw new ApiError(403, 'Forbidden: you can only cancel your own bookings.');
    }
    if (booking.status !== BookingStatus.CONFIRMED) {
      throw new ApiError(
        400,
        `Booking cannot be cancelled because its status is ${booking.status}.`
      );
    }

    const updatedBooking = await tx.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.CANCELLED,
        cancelledAt: now,
        cancellationReason: reason,
      },
      include: {
        parkingLocation: {
          select: {
            id: true,
            name: true,
            address: true,
            area: true,
          },
        },
      },
    });

    const loc = booking.parkingLocation;
    let updatedLoc = null;
    let historyEntry = null;
    if (loc) {
      updatedLoc = await tx.parkingLocation.update({
        where: { id: loc.id },
        data: {
          availableCarSpaces:
            booking.vehicleType === 'CAR'
              ? Math.min(loc.carCapacity, loc.availableCarSpaces + 1)
              : loc.availableCarSpaces,
          availableBikeSpaces:
            booking.vehicleType === 'BIKE'
              ? Math.min(loc.bikeCapacity, loc.availableBikeSpaces + 1)
              : loc.availableBikeSpaces,
          availabilitySource: 'BOOKING_SYSTEM',
          lastAvailabilityAt: now,
        },
      });
      historyEntry = await recordBookingHistoryInTx(
        tx,
        updatedLoc,
        driver.id,
        `Booking ${updatedBooking.bookingCode} cancelled`
      );
    }

    return { updatedBooking, updatedLoc, historyEntry };
  });

  for (const item of expiryUpdates) {
    emitAvailabilityUpdate(item.updatedLoc, item.historyEntry);
  }
  if (updatedLoc) {
    emitAvailabilityUpdate(updatedLoc, historyEntry);
  }

  await createAndEmitNotification({
    userId: driver.id,
    type: NotificationType.BOOKING_CANCELLED,
    title: `Booking Cancelled: ${updatedBooking.bookingCode}`,
    message: `Your reservation at ${updatedBooking.parkingLocation?.name} was cancelled and the bay was released.`,
    relatedId: updatedBooking.id,
  });

  return updatedBooking;
}

export async function checkInSession(actor, payload) {
  const input = validateCheckInPayload(payload);
  const now = new Date();

  const expiryUpdates = [];
  const { session, updatedLoc, historyEntry } = await bookingModel.runTransaction(
    async (tx) => {
      await expireStaleBookingsInTx(tx, now, expiryUpdates);

    if (input.bookingId) {
      const booking = await tx.booking.findUnique({
        where: { id: input.bookingId },
        include: {
          parkingLocation: true,
          driver: { select: { id: true, fullName: true } },
        },
      });

      if (!booking) {
        throw new ApiError(404, 'Booking not found.');
      }

      const isDriverOwner = actor.role === 'DRIVER' && booking.driverId === actor.id;
      const isProviderOwner =
        actor.role === 'PARKING_PROVIDER' &&
        booking.parkingLocation?.providerId === actor.id;

      if (!isDriverOwner && !isProviderOwner && actor.role !== 'ADMIN') {
        throw new ApiError(403, 'Forbidden: cannot check in this booking.');
      }

      if (booking.status === BookingStatus.EXPIRED) {
        throw new ApiError(400, 'This booking has expired because the arrival grace window passed.');
      }
      if (booking.status !== BookingStatus.CONFIRMED) {
        throw new ApiError(
          400,
          `Cannot check in booking with status ${booking.status}.`
        );
      }

      // Prevent duplicate active session for the same booking or vehicle
      const duplicateSession = await tx.parkingSession.findFirst({
        where: {
          status: SessionStatus.ACTIVE,
          OR: [{ bookingId: booking.id }, { vehicleNumber: booking.vehicleNumber }],
        },
      });

      if (duplicateSession) {
        throw new ApiError(
          409,
          `Vehicle ${booking.vehicleNumber} already has an active parking session.`
        );
      }

      await tx.booking.update({
        where: { id: booking.id },
        data: { status: BookingStatus.CHECKED_IN },
      });

      // Space was already reserved when booking was created; record entryTime now
      const createdSession = await tx.parkingSession.create({
        data: {
          parkingLocationId: booking.parkingLocationId,
          bookingId: booking.id,
          driverId: booking.driverId,
          driverName: booking.driver?.fullName || actor.fullName,
          vehicleNumber: booking.vehicleNumber,
          vehicleType: booking.vehicleType,
          bayCode: generateBayCode(booking.vehicleType),
          status: SessionStatus.ACTIVE,
          entryTime: now,
          feeAmount: booking.estimatedAmount,
        },
        include: {
          parkingLocation: { select: { id: true, name: true, area: true } },
        },
      });
      return { session: createdSession, updatedLoc: null, historyEntry: null };
    }

    // Walk-in check-in
    const location = await tx.parkingLocation.findUnique({
      where: { id: input.parkingLocationId },
    });

    if (!location || location.approvalStatus !== 'APPROVED' || !location.isVerified) {
      throw new ApiError(404, 'Approved parking location not found.');
    }

    if (actor.role === 'PARKING_PROVIDER' && location.providerId !== actor.id) {
      throw new ApiError(403, 'Forbidden: you can only check in vehicles at your own locations.');
    }

    const duplicateWalkIn = await tx.parkingSession.findFirst({
      where: {
        vehicleNumber: input.vehicleNumber,
        status: SessionStatus.ACTIVE,
      },
    });

    if (duplicateWalkIn) {
      throw new ApiError(
        409,
        `Vehicle ${input.vehicleNumber} already has an active parking session.`
      );
    }

    const available =
      input.vehicleType === 'CAR' ? location.availableCarSpaces : location.availableBikeSpaces;

    if (available <= 0) {
      throw new ApiError(
        409,
        `No ${input.vehicleType.toLowerCase()} spaces available at ${location.name}.`
      );
    }

    const updatedLoc = await tx.parkingLocation.update({
      where: { id: location.id },
      data: {
        availableCarSpaces:
          input.vehicleType === 'CAR'
            ? Math.max(0, location.availableCarSpaces - 1)
            : location.availableCarSpaces,
        availableBikeSpaces:
          input.vehicleType === 'BIKE'
            ? Math.max(0, location.availableBikeSpaces - 1)
            : location.availableBikeSpaces,
        availabilitySource: 'BOOKING_SYSTEM',
        lastAvailabilityAt: now,
      },
    });

    const createdSession = await tx.parkingSession.create({
      data: {
        parkingLocationId: location.id,
        driverId: actor.role === 'DRIVER' ? actor.id : null,
        driverName: input.driverName || actor.fullName,
        vehicleNumber: input.vehicleNumber,
        vehicleType: input.vehicleType,
        bayCode: generateBayCode(input.vehicleType),
        status: SessionStatus.ACTIVE,
        entryTime: now,
        feeAmount: 0,
      },
      include: {
        parkingLocation: { select: { id: true, name: true, area: true } },
      },
    });

    const historyEntry = await recordBookingHistoryInTx(
      tx,
      updatedLoc,
      actor.id,
      `Walk-in check-in for ${input.vehicleNumber}`
    );

    return { session: createdSession, updatedLoc, historyEntry };
  });

  for (const item of expiryUpdates) {
    emitAvailabilityUpdate(item.updatedLoc, item.historyEntry);
  }
  if (updatedLoc) {
    emitAvailabilityUpdate(updatedLoc, historyEntry);
  }

  if (session?.driverId) {
    await createAndEmitNotification({
      userId: session.driverId,
      type: NotificationType.SESSION_REMINDER,
      title: `Session Started: ${session.parkingLocation?.name}`,
      message: `Vehicle ${session.vehicleNumber} is checked in at Bay ${session.bayCode}. Remember to check out when leaving.`,
      relatedId: session.id,
    });
  }

  return session;
}

export async function checkOutSession(sessionId, actor) {
  const now = new Date();

  const { completedSession, updatedLoc, historyEntry } = await bookingModel.runTransaction(
    async (tx) => {
    const session = await tx.parkingSession.findUnique({
      where: { id: sessionId },
      include: { parkingLocation: true },
    });

    if (!session) {
      throw new ApiError(404, 'Parking session not found.');
    }

    const isDriverOwner = actor.role === 'DRIVER' && session.driverId === actor.id;
    const isProviderOwner =
      actor.role === 'PARKING_PROVIDER' &&
      session.parkingLocation?.providerId === actor.id;

    if (!isDriverOwner && !isProviderOwner && actor.role !== 'ADMIN') {
      throw new ApiError(403, 'Forbidden: you do not have permission to check out this session.');
    }

    if (session.status !== SessionStatus.ACTIVE) {
      throw new ApiError(400, 'This parking session has already ended.');
    }

    const loc = session.parkingLocation;
    const { durationMinutes, feeAmount } = calculateSessionFee(
      loc,
      session.vehicleType,
      session.entryTime,
      now
    );

    const completedSession = await tx.parkingSession.update({
      where: { id: sessionId },
      data: {
        status: SessionStatus.COMPLETED,
        exitTime: now,
        durationMinutes,
        feeAmount,
      },
      include: {
        parkingLocation: { select: { id: true, name: true, area: true } },
      },
    });

    if (session.bookingId) {
      await tx.booking.update({
        where: { id: session.bookingId },
        data: { status: BookingStatus.COMPLETED },
      });
    }

    let updatedLoc = null;
    let historyEntry = null;
    if (loc) {
      updatedLoc = await tx.parkingLocation.update({
        where: { id: loc.id },
        data: {
          availableCarSpaces:
            session.vehicleType === 'CAR'
              ? Math.min(loc.carCapacity, loc.availableCarSpaces + 1)
              : loc.availableCarSpaces,
          availableBikeSpaces:
            session.vehicleType === 'BIKE'
              ? Math.min(loc.bikeCapacity, loc.availableBikeSpaces + 1)
              : loc.availableBikeSpaces,
          availabilitySource: 'BOOKING_SYSTEM',
          lastAvailabilityAt: now,
        },
      });
      historyEntry = await recordBookingHistoryInTx(
        tx,
        updatedLoc,
        actor.id,
        `Check-out for ${session.vehicleNumber} (${durationMinutes} mins)`
      );
    }

    return { completedSession, updatedLoc, historyEntry };
  });

  if (updatedLoc) {
    emitAvailabilityUpdate(updatedLoc, historyEntry);
  }

  return completedSession;
}

export async function getDriverSessions(driverId) {
  return bookingModel.findDriverSessions(driverId);
}

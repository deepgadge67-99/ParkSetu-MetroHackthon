import QRCode from 'qrcode';
import { AvailabilitySource, BookingStatus, SessionStatus } from '@prisma/client';
import { bookingModel } from '../models/booking.model.js';
import { providerModel } from '../models/provider.model.js';
import { emitAvailabilityUpdate } from '../realtime/socketServer.js';
import ApiError from '../utils/ApiError.js';
import {
  decodeQrTokenUnsafe,
  generateLocationQrSecret,
  signLocationQrToken,
  verifyLocationQrToken,
} from '../utils/qrToken.js';
import { normalizeVehicleNumber } from '../utils/validators.js';
import { notifyLocationAvailabilityChange } from './notification.service.js';

const VEHICLE_TYPES = ['CAR', 'BIKE'];
const VEHICLE_NUMBER_REGEX = /^[A-Z0-9-]{4,16}$/;

function generateBayCode(vehicleType) {
  const prefix = vehicleType === 'CAR' ? 'C' : 'B';
  const num = String(Math.floor(1 + Math.random() * 45)).padStart(2, '0');
  return `${prefix}-${num}`;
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
  return { durationMinutes, feeAmount: billedHours * hourlyRate };
}

async function buildQrResponse(location) {
  const qrToken = signLocationQrToken(location);
  const qrDataUrl = await QRCode.toDataURL(qrToken, {
    width: 300,
    margin: 2,
    color: { dark: '#0f172a', light: '#ffffff' },
  });

  return {
    locationId: location.id,
    locationName: location.name,
    area: location.area,
    approvalStatus: location.approvalStatus,
    isVerified: location.isVerified,
    qrToken,
    qrDataUrl,
  };
}

export async function getProviderLocationQr(providerId, locationId) {
  let location = await providerModel.findLocationById(locationId);
  if (!location) {
    throw new ApiError(404, 'Parking location not found.');
  }
  if (location.providerId !== providerId) {
    throw new ApiError(403, 'Forbidden: you can only access QR codes for your own locations.');
  }
  if (location.approvalStatus !== 'APPROVED' || !location.isVerified) {
    throw new ApiError(
      400,
      'QR check-in codes are only issued for administrator-approved parking locations.'
    );
  }

  if (!location.qrTokenSecret) {
    location = await providerModel.updateLocation(location.id, {
      qrTokenSecret: generateLocationQrSecret(),
    });
  }

  return buildQrResponse(location);
}

export async function rotateProviderLocationQr(providerId, locationId) {
  const existing = await providerModel.findLocationById(locationId);
  if (!existing) {
    throw new ApiError(404, 'Parking location not found.');
  }
  if (existing.providerId !== providerId) {
    throw new ApiError(403, 'Forbidden: you can only rotate QR codes for your own locations.');
  }
  if (existing.approvalStatus !== 'APPROVED' || !existing.isVerified) {
    throw new ApiError(400, 'Only approved parking locations have active QR codes.');
  }

  const updated = await providerModel.updateLocation(locationId, {
    qrTokenSecret: generateLocationQrSecret(),
  });

  return buildQrResponse(updated);
}

function validateQrScanInput(payload = {}) {
  const errors = {};
  const qrToken = typeof payload.qrToken === 'string' ? payload.qrToken.trim() : '';
  const action = typeof payload.action === 'string' ? payload.action.trim().toUpperCase() : 'CHECK_IN';
  const vehicleType =
    typeof payload.vehicleType === 'string' ? payload.vehicleType.trim().toUpperCase() : '';
  const vehicleNumber = normalizeVehicleNumber(payload.vehicleNumber);

  if (!qrToken) {
    errors.qrToken = 'A valid QR token is required.';
  }
  if (!['CHECK_IN', 'CHECK_OUT'].includes(action)) {
    errors.action = 'Scan action must be CHECK_IN or CHECK_OUT.';
  }
  if (action === 'CHECK_IN' && !VEHICLE_TYPES.includes(vehicleType)) {
    errors.vehicleType = 'Vehicle type must be CAR or BIKE.';
  }
  if (!VEHICLE_NUMBER_REGEX.test(vehicleNumber)) {
    errors.vehicleNumber = 'Enter a valid vehicle registration number (e.g., MH-31-AB-4821).';
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'Invalid QR scan details.', errors);
  }

  return { qrToken, action, vehicleType, vehicleNumber };
}

export async function processQrScan(actor, payload) {
  const { qrToken, action, vehicleType, vehicleNumber } = validateQrScanInput(payload);

  const unsafeDecoded = decodeQrTokenUnsafe(qrToken);
  if (!unsafeDecoded?.locationId) {
    throw new ApiError(400, 'Invalid or unrecognized ParkSmart QR code.');
  }

  const now = new Date();
  let broadcastPayload = null;

  const result = await bookingModel.runTransaction(async (tx) => {
    const location = await tx.parkingLocation.findUnique({
      where: { id: unsafeDecoded.locationId },
    });

    if (!location || location.approvalStatus !== 'APPROVED' || !location.isVerified) {
      throw new ApiError(403, 'This parking location is not currently approved for QR parking.');
    }

    // Cryptographically verify signed QR token against per-location secret in PostgreSQL
    try {
      verifyLocationQrToken(qrToken, location);
    } catch {
      throw new ApiError(401, 'QR signature is invalid or this QR code has been rotated/revoked.');
    }

    if (action === 'CHECK_IN') {
      if (vehicleType === 'CAR' && (!location.supportsCar || location.carCapacity <= 0)) {
        throw new ApiError(400, 'This location does not support 4-wheeler parking.');
      }
      if (vehicleType === 'BIKE' && (!location.supportsBike || location.bikeCapacity <= 0)) {
        throw new ApiError(400, 'This location does not support 2-wheeler parking.');
      }

      // Prevent repeated QR scans from creating duplicate active sessions
      const existingActive = await tx.parkingSession.findFirst({
        where: {
          status: SessionStatus.ACTIVE,
          OR: [
            { vehicleNumber },
            ...(actor.role === 'DRIVER' ? [{ driverId: actor.id }] : []),
          ],
        },
      });

      if (existingActive) {
        throw new ApiError(
          409,
          `Duplicate scan blocked: an active session already exists for ${existingActive.vehicleNumber} (Bay ${existingActive.bayCode}). Check out first.`
        );
      }

      // Check if driver/vehicle has an active CONFIRMED booking at this location
      const confirmedBooking = await tx.booking.findFirst({
        where: {
          parkingLocationId: location.id,
          status: BookingStatus.CONFIRMED,
          OR: [
            ...(actor.role === 'DRIVER' ? [{ driverId: actor.id }] : []),
            { vehicleNumber },
          ],
        },
      });

      let updatedLocation = location;

      if (confirmedBooking) {
        await tx.booking.update({
          where: { id: confirmedBooking.id },
          data: { status: BookingStatus.CHECKED_IN },
        });
        updatedLocation = await tx.parkingLocation.update({
          where: { id: location.id },
          data: {
            availabilitySource: AvailabilitySource.QR_SCAN,
            lastAvailabilityAt: now,
          },
        });
      } else {
        const available =
          vehicleType === 'CAR' ? location.availableCarSpaces : location.availableBikeSpaces;

        if (available <= 0) {
          throw new ApiError(
            409,
            `No ${vehicleType.toLowerCase()} spaces available at ${location.name}.`
          );
        }

        updatedLocation = await tx.parkingLocation.update({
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
            availabilitySource: AvailabilitySource.QR_SCAN,
            lastAvailabilityAt: now,
          },
        });
      }

      const session = await tx.parkingSession.create({
        data: {
          parkingLocationId: location.id,
          bookingId: confirmedBooking?.id ?? null,
          driverId: actor.role === 'DRIVER' ? actor.id : confirmedBooking?.driverId ?? null,
          driverName: actor.fullName,
          vehicleNumber,
          vehicleType,
          bayCode: generateBayCode(vehicleType),
          status: SessionStatus.ACTIVE,
          entryTime: now,
          feeAmount: confirmedBooking?.estimatedAmount ?? 0,
        },
        include: {
          parkingLocation: { select: { id: true, name: true, area: true } },
        },
      });

      let historyEntry = null;
      if (tx.availabilityHistory) {
        const totalAvail =
          updatedLocation.availableCarSpaces + updatedLocation.availableBikeSpaces;
        historyEntry = await tx.availabilityHistory.create({
          data: {
            parkingLocationId: location.id,
            availableCarSpaces: updatedLocation.availableCarSpaces,
            availableBikeSpaces: updatedLocation.availableBikeSpaces,
            occupiedSpaces: Math.max(0, updatedLocation.totalCapacity - totalAvail),
            totalCapacity: updatedLocation.totalCapacity,
            source: AvailabilitySource.QR_SCAN,
            actorId: actor.id,
            note: `QR check-in for ${vehicleNumber} (${vehicleType})`,
          },
        });
      }

      broadcastPayload = { updatedLocation, historyEntry };
      return { action: 'CHECK_IN', session, location: updatedLocation };
    }

    // CHECK_OUT via QR scan
    const activeSession = await tx.parkingSession.findFirst({
      where: {
        parkingLocationId: location.id,
        vehicleNumber,
        status: SessionStatus.ACTIVE,
      },
    });

    if (!activeSession) {
      throw new ApiError(
        404,
        `No active parking session found for ${vehicleNumber} at ${location.name}.`
      );
    }

    if (
      actor.role === 'DRIVER' &&
      activeSession.driverId &&
      activeSession.driverId !== actor.id
    ) {
      throw new ApiError(403, 'Forbidden: you cannot check out another driver’s session.');
    }

    const { durationMinutes, feeAmount } = calculateSessionFee(
      location,
      activeSession.vehicleType,
      activeSession.entryTime,
      now
    );

    const completedSession = await tx.parkingSession.update({
      where: { id: activeSession.id },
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

    if (activeSession.bookingId) {
      await tx.booking.update({
        where: { id: activeSession.bookingId },
        data: { status: BookingStatus.COMPLETED },
      });
    }

    const updatedLocation = await tx.parkingLocation.update({
      where: { id: location.id },
      data: {
        availableCarSpaces:
          activeSession.vehicleType === 'CAR'
            ? Math.min(location.carCapacity, location.availableCarSpaces + 1)
            : location.availableCarSpaces,
        availableBikeSpaces:
          activeSession.vehicleType === 'BIKE'
            ? Math.min(location.bikeCapacity, location.availableBikeSpaces + 1)
            : location.availableBikeSpaces,
        availabilitySource: AvailabilitySource.QR_SCAN,
        lastAvailabilityAt: now,
      },
    });

    let historyEntry = null;
    if (tx.availabilityHistory) {
      const totalAvail =
        updatedLocation.availableCarSpaces + updatedLocation.availableBikeSpaces;
      historyEntry = await tx.availabilityHistory.create({
        data: {
          parkingLocationId: location.id,
          availableCarSpaces: updatedLocation.availableCarSpaces,
          availableBikeSpaces: updatedLocation.availableBikeSpaces,
          occupiedSpaces: Math.max(0, updatedLocation.totalCapacity - totalAvail),
          totalCapacity: updatedLocation.totalCapacity,
          source: AvailabilitySource.QR_SCAN,
          actorId: actor.id,
          note: `QR check-out for ${vehicleNumber} (${durationMinutes} mins)`,
        },
      });
    }

    broadcastPayload = { updatedLocation, historyEntry };
    return { action: 'CHECK_OUT', session: completedSession, location: updatedLocation };
  });

  if (broadcastPayload?.updatedLocation) {
    emitAvailabilityUpdate(broadcastPayload.updatedLocation, broadcastPayload.historyEntry);
    await notifyLocationAvailabilityChange(broadcastPayload.updatedLocation);
  }

  return result;
}

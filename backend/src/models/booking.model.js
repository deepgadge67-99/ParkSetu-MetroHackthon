import { Prisma } from '@prisma/client';
import prisma from '../config/prisma.js';

export const bookingModel = {
  runTransaction(fn) {
    return prisma.$transaction(fn, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
  },

  findDriverBookings(driverId) {
    return prisma.booking.findMany({
      where: { driverId },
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
        session: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  findDriverSessions(driverId) {
    return prisma.parkingSession.findMany({
      where: { driverId },
      include: {
        parkingLocation: {
          select: {
            id: true,
            name: true,
            address: true,
            area: true,
          },
        },
        booking: {
          select: {
            id: true,
            bookingCode: true,
          },
        },
      },
      orderBy: { entryTime: 'desc' },
    });
  },

  findBookingById(id) {
    return prisma.booking.findUnique({
      where: { id },
      include: {
        parkingLocation: true,
        session: true,
      },
    });
  },

  findExpiredConfirmedBookings(now) {
    return prisma.booking.findMany({
      where: {
        status: 'CONFIRMED',
        expiresAt: { lt: now },
      },
      select: { id: true },
    });
  },
};

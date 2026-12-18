import prisma from '../config/prisma.js';

export const providerModel = {
  findLocationsByProvider(providerId) {
    return prisma.parkingLocation.findMany({
      where: { providerId },
      orderBy: { createdAt: 'desc' },
    });
  },

  findLocationById(id) {
    return prisma.parkingLocation.findUnique({
      where: { id },
    });
  },

  createLocation(data) {
    return prisma.parkingLocation.create({ data });
  },

  updateLocation(id, data) {
    return prisma.parkingLocation.update({
      where: { id },
      data,
    });
  },

  findSessionsByProvider(providerId, status) {
    const where = {
      parkingLocation: { providerId },
    };
    if (status) {
      where.status = status;
    }

    return prisma.parkingSession.findMany({
      where,
      include: {
        parkingLocation: {
          select: { id: true, name: true, area: true },
        },
      },
      orderBy: { entryTime: 'desc' },
    });
  },

  findSessionById(id) {
    return prisma.parkingSession.findUnique({
      where: { id },
      include: {
        parkingLocation: true,
      },
    });
  },

  completeSession(sessionId, exitTime) {
    return prisma.parkingSession.update({
      where: { id: sessionId },
      data: {
        status: 'COMPLETED',
        exitTime,
      },
      include: {
        parkingLocation: {
          select: { id: true, name: true, area: true },
        },
      },
    });
  },
};

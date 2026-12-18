import { ApprovalStatus } from '@prisma/client';
import prisma from '../config/prisma.js';

export const authorityModel = {
  findApprovedLocations({ area } = {}) {
    const where = {
      approvalStatus: ApprovalStatus.APPROVED,
      isVerified: true,
    };
    if (area && area !== 'ALL') {
      where.area = area;
    }

    return prisma.parkingLocation.findMany({
      where,
      orderBy: { name: 'asc' },
    });
  },

  findAvailabilityHistory({ startDate, endDate, area } = {}) {
    const where = {};
    if (startDate || endDate) {
      where.recordedAt = {};
      if (startDate) where.recordedAt.gte = startDate;
      if (endDate) where.recordedAt.lte = endDate;
    }
    if (area && area !== 'ALL') {
      where.parkingLocation = { area };
    }

    return prisma.availabilityHistory.findMany({
      where,
      include: {
        parkingLocation: {
          select: { id: true, name: true, area: true, parkingType: true },
        },
      },
      orderBy: { recordedAt: 'asc' },
    });
  },

  findSessionsInRange({ startDate, endDate, area } = {}) {
    const where = {};
    if (startDate || endDate) {
      where.entryTime = {};
      if (startDate) where.entryTime.gte = startDate;
      if (endDate) where.entryTime.lte = endDate;
    }
    if (area && area !== 'ALL') {
      where.parkingLocation = { area };
    }

    return prisma.parkingSession.findMany({
      where,
      include: {
        parkingLocation: {
          select: { id: true, name: true, area: true, parkingType: true },
        },
      },
      orderBy: { entryTime: 'asc' },
    });
  },

  findBookingsInRange({ startDate, endDate, area } = {}) {
    const where = {};
    if (startDate || endDate) {
      where.arrivalTime = {};
      if (startDate) where.arrivalTime.gte = startDate;
      if (endDate) where.arrivalTime.lte = endDate;
    }
    if (area && area !== 'ALL') {
      where.parkingLocation = { area };
    }

    return prisma.booking.findMany({
      where,
      include: {
        parkingLocation: {
          select: { id: true, name: true, area: true },
        },
      },
      orderBy: { arrivalTime: 'asc' },
    });
  },

  findComplaints({ startDate, endDate, area } = {}) {
    const where = {};
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }
    if (area && area !== 'ALL') {
      where.parkingLocation = { area };
    }

    return prisma.complaint.findMany({
      where,
      include: {
        parkingLocation: {
          select: { id: true, name: true, area: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  findMainRoadObservations({ startDate, endDate, area, pilotPhase } = {}) {
    const where = {};
    if (area && area !== 'ALL') {
      where.area = area;
    }
    if (pilotPhase && pilotPhase !== 'ALL') {
      where.pilotPhase = pilotPhase;
    }
    if (startDate || endDate) {
      where.observedAt = {};
      if (startDate) where.observedAt.gte = startDate;
      if (endDate) where.observedAt.lte = endDate;
    }

    return prisma.mainRoadObservation.findMany({
      where,
      orderBy: { observedAt: 'desc' },
    });
  },

  findAllPilotObservations({ area } = {}) {
    const where = {};
    if (area && area !== 'ALL') {
      where.area = area;
    }
    return prisma.mainRoadObservation.findMany({
      where,
      orderBy: { observedAt: 'asc' },
    });
  },

  createMainRoadObservation(data) {
    return prisma.mainRoadObservation.create({ data });
  },
};

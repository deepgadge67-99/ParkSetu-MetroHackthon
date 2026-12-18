import { ApprovalStatus } from '@prisma/client';
import prisma from '../config/prisma.js';

export const parkingModel = {
  findApprovedLocations({ vehicleType, freeOnly, search } = {}) {
    const where = {
      approvalStatus: ApprovalStatus.APPROVED,
      isVerified: true,
    };

    if (vehicleType === 'CAR') {
      where.supportsCar = true;
    } else if (vehicleType === 'BIKE') {
      where.supportsBike = true;
    }

    if (freeOnly) {
      where.isFree = true;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { area: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } },
      ];
    }

    return prisma.parkingLocation.findMany({
      where,
      orderBy: { name: 'asc' },
    });
  },

  findById(id) {
    return prisma.parkingLocation.findUnique({
      where: { id },
    });
  },
};

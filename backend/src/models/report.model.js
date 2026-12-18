import prisma from '../config/prisma.js';

export const reportModel = {
  create(data) {
    return prisma.complaint.create({
      data,
      include: {
        parkingLocation: {
          select: { id: true, name: true, area: true, providerId: true },
        },
      },
    });
  },

  findByUser(userId) {
    return prisma.complaint.findMany({
      where: { reportedById: userId },
      include: {
        parkingLocation: {
          select: { id: true, name: true, area: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  findAll({ status, category, search } = {}) {
    const where = {};
    if (status) where.status = status;
    if (category) where.category = category;
    if (search) {
      where.OR = [
        { reporterName: { contains: search, mode: 'insensitive' } },
        { issueType: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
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

  findById(id) {
    return prisma.complaint.findUnique({
      where: { id },
      include: {
        parkingLocation: {
          select: { id: true, name: true, area: true },
        },
      },
    });
  },

  updateResolution(id, data) {
    return prisma.complaint.update({
      where: { id },
      data,
      include: {
        parkingLocation: {
          select: { id: true, name: true, area: true },
        },
      },
    });
  },
};

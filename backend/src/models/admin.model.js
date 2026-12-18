import { ApprovalStatus, ComplaintStatus, Role } from '@prisma/client';
import prisma from '../config/prisma.js';
import { SAFE_USER_SELECT } from './user.model.js';

export const adminModel = {
  async getOverviewAggregates() {
    const [
      usersByRole,
      locations,
      totalComplaints,
      openComplaints,
    ] = await Promise.all([
      prisma.user.groupBy({
        by: ['role'],
        _count: { id: true },
      }),
      prisma.parkingLocation.findMany({
        select: {
          id: true,
          approvalStatus: true,
          totalCapacity: true,
          carCapacity: true,
          bikeCapacity: true,
          availableCarSpaces: true,
          availableBikeSpaces: true,
        },
      }),
      prisma.complaint.count(),
      prisma.complaint.count({ where: { status: ComplaintStatus.OPEN } }),
    ]);

    return { usersByRole, locations, totalComplaints, openComplaints };
  },

  async findUsersPaginated({ page, limit, search, role, isActive }) {
    const where = {};
    if (role) where.role = role;
    if (typeof isActive === 'boolean') where.isActive = isActive;
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: SAFE_USER_SELECT,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    return { items, total };
  },

  updateUserActiveStatus(id, isActive) {
    return prisma.user.update({
      where: { id },
      data: {
        isActive,
        ...(isActive ? {} : { tokenVersion: { increment: 1 } }),
      },
      select: SAFE_USER_SELECT,
    });
  },

  async findProvidersPaginated({ page, limit, search }) {
    const where = { role: Role.PARKING_PROVIDER };
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          ...SAFE_USER_SELECT,
          parkingLocations: {
            select: {
              id: true,
              name: true,
              approvalStatus: true,
              totalCapacity: true,
              availableCarSpaces: true,
              availableBikeSpaces: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    return { items, total };
  },

  async findLocationsPaginated({ page, limit, search, status }) {
    const where = {};
    if (status) where.approvalStatus = status;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { area: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.parkingLocation.findMany({
        where,
        include: {
          provider: {
            select: { id: true, fullName: true, email: true, phone: true },
          },
        },
        orderBy: [{ submittedForApprovalAt: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.parkingLocation.count({ where }),
    ]);

    return { items, total };
  },

  findLocationById(id) {
    return prisma.parkingLocation.findUnique({
      where: { id },
      include: {
        provider: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });
  },

  updateLocationApproval(id, data) {
    return prisma.parkingLocation.update({
      where: { id },
      data,
      include: {
        provider: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });
  },

  async findComplaintsPaginated({ page, limit, search, status }) {
    const where = {};
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { reporterName: { contains: search, mode: 'insensitive' } },
        { issueType: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.complaint.findMany({
        where,
        include: {
          parkingLocation: {
            select: { id: true, name: true, area: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.complaint.count({ where }),
    ]);

    return { items, total };
  },

  findComplaintById(id) {
    return prisma.complaint.findUnique({ where: { id } });
  },

  updateComplaint(id, data) {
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

  async findActivityLogsPaginated({ page, limit, search, action }) {
    const where = {};
    if (action) where.action = action;
    if (search) {
      where.OR = [
        { actorName: { contains: search, mode: 'insensitive' } },
        { action: { contains: search, mode: 'insensitive' } },
        { details: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.activityLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.activityLog.count({ where }),
    ]);

    return { items, total };
  },

  createActivityLog(data) {
    return prisma.activityLog.create({ data });
  },

  async getSystemStatsData() {
    const [locations, sessions, complaintsByStatus] = await Promise.all([
      prisma.parkingLocation.findMany({
        select: {
          area: true,
          approvalStatus: true,
          totalCapacity: true,
          carCapacity: true,
          bikeCapacity: true,
          availableCarSpaces: true,
          availableBikeSpaces: true,
        },
      }),
      prisma.parkingSession.findMany({
        select: {
          status: true,
          vehicleType: true,
          feeAmount: true,
        },
      }),
      prisma.complaint.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
    ]);

    return { locations, sessions, complaintsByStatus };
  },
};

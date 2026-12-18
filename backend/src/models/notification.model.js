import prisma from '../config/prisma.js';

export const notificationModel = {
  create(data) {
    return prisma.notification.create({ data });
  },

  findByUser(userId, limit = 30) {
    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  },

  countUnread(userId) {
    return prisma.notification.count({
      where: { userId, isRead: false },
    });
  },

  findById(id) {
    return prisma.notification.findUnique({ where: { id } });
  },

  markAsRead(id) {
    return prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  },

  markAllAsRead(userId) {
    return prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  },

  findRecentByUserAndType(userId, type, relatedId) {
    return prisma.notification.findFirst({
      where: {
        userId,
        type,
        relatedId,
        createdAt: { gte: new Date(Date.now() - 30 * 60 * 1000) },
      },
    });
  },

  findUsersWithUpcomingBookings(parkingLocationId) {
    return prisma.booking.findMany({
      where: {
        parkingLocationId,
        status: { in: ['CONFIRMED', 'CHECKED_IN'] },
      },
      select: { driverId: true },
      distinct: ['driverId'],
    });
  },

  findActiveSessionsForUser(userId) {
    return prisma.parkingSession.findMany({
      where: { driverId: userId, status: 'ACTIVE' },
      include: {
        parkingLocation: { select: { id: true, name: true } },
      },
    });
  },

  findAdmins() {
    return prisma.user.findMany({
      where: { role: 'ADMIN', isActive: true },
      select: { id: true },
    });
  },
};

import { NotificationType } from '@prisma/client';
import { notificationModel } from '../models/notification.model.js';
import { emitUserNotification } from '../realtime/socketServer.js';
import ApiError from '../utils/ApiError.js';

export async function createAndEmitNotification({
  userId,
  type = NotificationType.SYSTEM,
  title,
  message,
  relatedId = null,
}) {
  if (!userId) return null;

  try {
    const created = await notificationModel.create({
      userId,
      type,
      title,
      message,
      relatedId,
    });
    emitUserNotification(userId, created);
    return created;
  } catch {
    // Keep domain transactions resilient if notification write fails in isolated mock tests
    return null;
  }
}

export async function notifyLocationAvailabilityChange(location) {
  if (!location?.id) return;
  try {
    const bookings = await notificationModel.findUsersWithUpcomingBookings(location.id);
    const totalOpen = location.availableCarSpaces + location.availableBikeSpaces;

    for (const row of bookings) {
      if (!row.driverId) continue;
      const recent = await notificationModel.findRecentByUserAndType(
        row.driverId,
        NotificationType.AVAILABILITY_CHANGE,
        location.id
      );
      if (recent) continue;

      await createAndEmitNotification({
        userId: row.driverId,
        type: NotificationType.AVAILABILITY_CHANGE,
        title: `Availability Update: ${location.name}`,
        message: `Live open spaces updated to ${location.availableCarSpaces} Car & ${location.availableBikeSpaces} Bike (${totalOpen} total).`,
        relatedId: location.id,
      });
    }
  } catch {
    // Non-blocking notification fan-out
  }
}

export async function listUserNotifications(userId, limit = 30) {
  const [notifications, unreadCount] = await Promise.all([
    notificationModel.findByUser(userId, limit),
    notificationModel.countUnread(userId),
  ]);
  return { notifications, unreadCount };
}

export async function markUserNotificationRead(notificationId, userId) {
  const existing = await notificationModel.findById(notificationId);
  if (!existing) {
    throw new ApiError(404, 'Notification not found.');
  }
  if (existing.userId !== userId) {
    throw new ApiError(403, 'Forbidden: you can only manage your own notifications.');
  }
  return notificationModel.markAsRead(notificationId);
}

export async function markAllUserNotificationsRead(userId) {
  await notificationModel.markAllAsRead(userId);
  return { markedRead: true };
}

export async function generateSessionRemindersForUser(userId) {
  const activeSessions = await notificationModel.findActiveSessionsForUser(userId);
  const createdReminders = [];

  for (const session of activeSessions) {
    const alreadySent = await notificationModel.findRecentByUserAndType(
      userId,
      NotificationType.SESSION_REMINDER,
      session.id
    );
    if (alreadySent) continue;

    const elapsedMins = Math.max(
      1,
      Math.round((Date.now() - new Date(session.entryTime).getTime()) / 60000)
    );

    const reminder = await createAndEmitNotification({
      userId,
      type: NotificationType.SESSION_REMINDER,
      title: `Session Reminder: ${session.parkingLocation?.name || 'Active Parking'}`,
      message: `Vehicle ${session.vehicleNumber} (Bay ${session.bayCode}) has been parked for ${elapsedMins} minutes. Remember to check out when exiting.`,
      relatedId: session.id,
    });
    if (reminder) createdReminders.push(reminder);
  }

  return createdReminders;
}

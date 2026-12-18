import {
  generateSessionRemindersForUser,
  listUserNotifications,
  markAllUserNotificationsRead,
  markUserNotificationRead,
} from '../services/notification.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMyNotifications = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 30));
  const data = await listUserNotifications(req.user.id, limit);
  res.status(200).json({ success: true, data });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await markUserNotificationRead(req.params.id, req.user.id);
  res.status(200).json({
    success: true,
    data: { notification },
  });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await markAllUserNotificationsRead(req.user.id);
  res.status(200).json({
    success: true,
    message: 'All notifications marked as read.',
  });
});

export const checkSessionReminders = asyncHandler(async (req, res) => {
  const reminders = await generateSessionRemindersForUser(req.user.id);
  res.status(200).json({
    success: true,
    data: {
      createdCount: reminders.length,
      reminders,
    },
  });
});

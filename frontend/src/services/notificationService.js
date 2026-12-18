import apiClient from './apiClient.js';

export async function fetchMyNotifications(limit = 30) {
  const response = await apiClient.get('/notifications', { params: { limit } });
  return response.data?.data || { notifications: [], unreadCount: 0 };
}

export async function markNotificationRead(id) {
  const response = await apiClient.patch(`/notifications/${id}/read`);
  return response.data?.data?.notification;
}

export async function markAllNotificationsRead() {
  const response = await apiClient.patch('/notifications/read-all');
  return response.data;
}

export async function checkSessionReminders() {
  const response = await apiClient.post('/notifications/session-reminders');
  return response.data?.data;
}

import apiClient from './apiClient.js';

export async function createBooking(payload) {
  const response = await apiClient.post('/bookings', payload);
  return response.data?.data?.booking;
}

export async function fetchMyBookings() {
  const response = await apiClient.get('/bookings/my');
  return response.data?.data?.bookings || [];
}

export async function cancelBooking(bookingId, reason) {
  const response = await apiClient.post(`/bookings/${bookingId}/cancel`, { reason });
  return response.data?.data?.booking;
}

export async function fetchProviderUpcomingBookings() {
  const response = await apiClient.get('/bookings/provider/upcoming');
  return response.data?.data?.bookings || [];
}

export async function fetchMySessions() {
  const response = await apiClient.get('/sessions/my');
  return response.data?.data?.sessions || [];
}

export async function checkInSession(payload) {
  const response = await apiClient.post('/sessions/check-in', payload);
  return response.data?.data?.session;
}

export async function checkOutSession(sessionId) {
  const response = await apiClient.post(`/sessions/${sessionId}/check-out`);
  return response.data?.data?.session;
}

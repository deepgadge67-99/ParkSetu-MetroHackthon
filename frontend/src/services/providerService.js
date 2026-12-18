import apiClient from './apiClient.js';

export async function fetchProviderOverview() {
  const response = await apiClient.get('/provider/overview');
  return response.data?.data;
}

export async function createProviderLocation(payload) {
  const response = await apiClient.post('/provider/locations', payload);
  return response.data?.data?.location;
}

export async function updateProviderLocation(id, payload) {
  const response = await apiClient.patch(`/provider/locations/${id}`, payload);
  return response.data?.data?.location;
}

export async function submitProviderLocationForApproval(id) {
  const response = await apiClient.post(`/provider/locations/${id}/submit`);
  return response.data?.data?.location;
}

export async function updateProviderLocationAvailability(id, payload) {
  const response = await apiClient.patch(`/provider/locations/${id}/availability`, payload);
  return response.data?.data?.location;
}

export async function updateProviderLocationHours(id, payload) {
  const response = await apiClient.patch(`/provider/locations/${id}/hours`, payload);
  return response.data?.data?.location;
}

export async function fetchProviderSessions(status) {
  const params = status ? { status } : undefined;
  const response = await apiClient.get('/provider/sessions', { params });
  return response.data?.data?.sessions || [];
}

export async function checkoutProviderSession(sessionId) {
  const response = await apiClient.post(`/provider/sessions/${sessionId}/checkout`);
  return response.data?.data?.session;
}

export async function fetchProviderReports() {
  const response = await apiClient.get('/provider/reports');
  return response.data?.data;
}

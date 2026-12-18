import apiClient from './apiClient.js';

export async function fetchLocationQr(locationId) {
  const response = await apiClient.get(`/qr/location/${locationId}`);
  return response.data?.data;
}

export async function rotateLocationQr(locationId) {
  const response = await apiClient.post(`/qr/location/${locationId}/rotate`);
  return response.data?.data;
}

export async function scanLocationQr(payload) {
  const response = await apiClient.post('/qr/scan', payload);
  return response.data?.data;
}

export async function fetchAvailabilityHistory(locationId, limit = 15) {
  const response = await apiClient.get(`/qr/history/${locationId}`, {
    params: { limit },
  });
  return response.data?.data?.history || [];
}

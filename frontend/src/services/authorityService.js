import apiClient, { API_BASE_URL } from './apiClient.js';

export async function fetchAuthorityAnalytics(params = {}) {
  const response = await apiClient.get('/authority/analytics', { params });
  return response.data?.data;
}

export async function createRoadObservation(payload) {
  const response = await apiClient.post('/authority/observations', payload);
  return response.data?.data?.observation;
}

export function getAuthorityReportDownloadUrl(params = {}, format = 'csv') {
  const query = new URLSearchParams();
  if (params.startDate) query.set('startDate', params.startDate);
  if (params.endDate) query.set('endDate', params.endDate);
  if (params.area && params.area !== 'ALL') query.set('area', params.area);
  query.set('format', format);
  return `${API_BASE_URL}/authority/reports/export?${query.toString()}`;
}

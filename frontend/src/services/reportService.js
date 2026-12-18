import apiClient from './apiClient.js';

export async function submitReport(payload) {
  const response = await apiClient.post('/reports', payload);
  return response.data?.data?.report;
}

export async function fetchMyReports() {
  const response = await apiClient.get('/reports/my');
  return response.data?.data?.reports || [];
}

export async function fetchAdminReports(params = {}) {
  const response = await apiClient.get('/reports/admin', { params });
  return response.data?.data?.reports || [];
}

export async function resolveAdminReport(reportId, payload) {
  const response = await apiClient.patch(`/reports/${reportId}/resolve`, payload);
  return response.data?.data?.report;
}

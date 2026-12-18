import apiClient from './apiClient.js';

export async function fetchDriverPortal() {
  const response = await apiClient.get('/portals/driver');
  return response.data?.data;
}

export async function fetchProviderPortal() {
  const response = await apiClient.get('/portals/provider');
  return response.data?.data;
}

export async function fetchAuthorityPortal() {
  const response = await apiClient.get('/portals/authority');
  return response.data?.data;
}

export async function fetchAdminOverview() {
  const response = await apiClient.get('/admin/overview');
  return response.data?.data;
}

export async function fetchAdminUsers() {
  const response = await apiClient.get('/admin/users');
  return response.data?.data?.users || [];
}

export async function provisionAdminUser(payload) {
  const response = await apiClient.post('/admin/users', payload);
  return response.data?.data?.user;
}

export async function updateAdminUserRole(userId, role) {
  const response = await apiClient.patch(`/admin/users/${userId}/role`, { role });
  return response.data?.data?.user;
}

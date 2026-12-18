import apiClient from './apiClient.js';

export async function registerUser(payload) {
  const response = await apiClient.post('/auth/register', payload);
  return response.data?.data?.user;
}

export async function registerProvider(payload) {
  const response = await apiClient.post('/auth/register-provider', payload);
  return response.data?.data?.user;
}

export async function loginUser(payload) {
  const response = await apiClient.post('/auth/login', payload);
  return response.data?.data?.user;
}

export async function logoutUser() {
  const response = await apiClient.post('/auth/logout');
  return response.data;
}

export async function fetchCurrentUser(signal) {
  const response = await apiClient.get('/auth/me', { signal });
  return response.data?.data?.user;
}

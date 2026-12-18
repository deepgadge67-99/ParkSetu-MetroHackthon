import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'Unable to reach the ParkSmart Nagpur API.';
    const apiError = new Error(message);
    apiError.status = error.response?.status;
    apiError.details = error.response?.data?.details || null;
    return Promise.reject(apiError);
  }
);

export { API_BASE_URL };
export default apiClient;

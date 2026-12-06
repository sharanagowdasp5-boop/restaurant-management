import { apiClient } from './apiClient';

export const authService = {
  login: (credentials) => apiClient.post('/auth/login', credentials),
  register: (details) => apiClient.post('/auth/register', details),
  registerOwner: (details) => apiClient.post('/auth/register-owner', details),
  logout: () => apiClient.post('/auth/logout'),
  currentUser: () => apiClient.get('/auth/me'),
  refresh: () => apiClient.post('/auth/refresh'),
  requestPasswordReset: (email) => apiClient.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => apiClient.post('/auth/reset-password', { token, password }),
};

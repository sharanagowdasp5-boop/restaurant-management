import { apiClient } from './apiClient';

export const orderService = {
  list: (params) => apiClient.get('/orders', { params }),
  get: (id) => apiClient.get(`/orders/${id}`),
  create: (order, config) => apiClient.post('/orders', order, config),
  updateStatus: (id, status) => apiClient.patch(`/orders/${id}/status`, { status }),
};

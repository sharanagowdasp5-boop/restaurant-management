import { apiClient } from './apiClient';

export const inventoryService = {
  list: (params) => apiClient.get('/inventory', { params }),
  create: (item) => apiClient.post('/inventory', item),
  update: (id, changes) => apiClient.patch(`/inventory/${id}`, changes),
  remove: (id) => apiClient.delete(`/inventory/${id}`),
};

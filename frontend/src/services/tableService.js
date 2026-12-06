import { apiClient } from './apiClient';

export const tableService = {
  list: () => apiClient.get('/tables'),
  create: (table) => apiClient.post('/tables', table),
  update: (id, changes) => apiClient.patch(`/tables/${id}`, changes),
  remove: (id) => apiClient.delete(`/tables/${id}`),
};

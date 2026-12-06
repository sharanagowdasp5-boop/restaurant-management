import { apiClient } from './apiClient';

export const menuService = {
  list: (params) => apiClient.get('/menu', { params }),
  categories: () => apiClient.get('/menu/categories'),
  get: (id) => apiClient.get(`/menu/${id}`),
  create: (item) => apiClient.post('/menu', item),
  update: (id, changes) => apiClient.patch(`/menu/${id}`, changes),
  remove: (id) => apiClient.delete(`/menu/${id}`),
};

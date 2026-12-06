import { apiClient } from './apiClient';

export const reservationService = {
  list: (params) => apiClient.get('/reservations', { params }),
  create: (reservation) => apiClient.post('/reservations', reservation),
  update: (id, changes) => apiClient.patch(`/reservations/${id}`, changes),
  cancel: (id) => apiClient.delete(`/reservations/${id}`),
};

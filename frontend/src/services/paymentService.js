import { apiClient } from './apiClient';

export const paymentService = {
  list: (params) => apiClient.get('/payments', { params }),
  createRefundRequest: (paymentId, details) => apiClient.post(`/payments/${paymentId}/refund-requests`, details),
};

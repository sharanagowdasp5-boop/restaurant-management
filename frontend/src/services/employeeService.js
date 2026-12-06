import { apiClient } from './apiClient';

export const employeeService = {
  list: (params) => apiClient.get('/employees', { params }),
  invite: (employee) => apiClient.post('/employees', employee),
  update: (id, changes) => apiClient.patch(`/employees/${id}`, changes),
};

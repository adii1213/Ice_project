import api from './api';

export const feeService = {
  getStructure: (courseId) => api.get(`/fee-structure/${courseId}`),
  addFee:       (data)     => api.post('/fee-structure', data),
  updateFee:    (id, data) => api.put(`/fee-structure/${id}`, data),
  deleteFee:    (id)       => api.delete(`/fee-structure/${id}`),
  getDueReport: ()         => api.get('/payments/due-report'),
};
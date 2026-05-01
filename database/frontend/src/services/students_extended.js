import api from './api';

export const studentExtService = {
  getProfile: (id) => api.get(`/students/${id}/profile`),
  getReceipt: (paymentId) => api.get(`/payments/${paymentId}/receipt`),
};
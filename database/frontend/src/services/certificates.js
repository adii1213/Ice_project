import api from './api';

export const certificateService = {
  getAll: (params) => api.get('/certificates', { params }),
  issue:  (data)   => api.post('/certificates', data),
  verify: (number) => api.get(`/certificates/verify/${number}`),
};
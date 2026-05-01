import api from './api';

export const batchService = {
  getAll:      ()         => api.get('/batches'),
  getById:     (id)       => api.get(`/batches/${id}`),
  create:      (data)     => api.post('/batches', data),
  update:      (id, data) => api.put(`/batches/${id}`, data),
  getStudents: (id)       => api.get(`/batches/${id}/students`),
};
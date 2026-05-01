import api from './api';

export const salaryService = {
  getAll:       (params) => api.get('/salary', { params }),
  generate:     (data)   => api.post('/salary/generate', data),
  bulkGenerate: (data)   => api.post('/salary/bulk-generate', data),
  markPaid:     (id, data) => api.put(`/salary/${id}/pay`, data),
  getSummary:   (params) => api.get('/salary/summary', { params }),
};
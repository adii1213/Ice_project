import api from './api';

export const examService = {
  getAll:     (params) => api.get('/exams', { params }),
  create:     (data)   => api.post('/exams', data),
  getResults: (id)     => api.get(`/exams/${id}/results`),
  addResults: (id, data) => api.post(`/exams/${id}/results`, data),
};
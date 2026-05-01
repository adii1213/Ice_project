import api from './api';

export const noticeService = {
  getAll:   (params) => api.get('/notices', { params }),
  create:   (data)   => api.post('/notices', data),
  update:   (id, data) => api.put(`/notices/${id}`, data),
  delete:   (id)     => api.delete(`/notices/${id}`),
};
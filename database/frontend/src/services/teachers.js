// File: src/services/teachers.js

import api from './api';

export const teacherService = {
  // ✅ FIXED - use /users?role=teacher not /teachers
  getAll:        ()          => api.get('/users?role=teacher'),
  getById:       (id)        => api.get(`/users/${id}`),
  create:        (data)      => api.post('/users', { ...data, role: 'teacher' }),
  update:        (id, data)  => api.put(`/users/${id}`, data),
  delete:        (id)        => api.delete(`/users/${id}`),
  getDetails:    (id)        => api.get(`/teachers/${id}/details`),
  updateDetails: (id, data)  => api.put(`/teachers/${id}/details`, data),
  uploadPhoto:   (id, photo) => api.post(`/teachers/${id}/upload-photo`, { photo }),
};
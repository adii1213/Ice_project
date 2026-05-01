import api from './api';

export const studentService = {
  getAll:     ()        => api.get('/users?role=student'),
  getById:    (id)      => api.get(`/users/${id}`),
  create:     (data)    => api.post('/users', { ...data, role: 'student' }),
  update:     (id, data)=> api.put(`/users/${id}`, data),
  delete:     (id)      => api.delete(`/users/${id}`),
  getResults: (id)      => api.get(`/students/${id}/results`),
  getAttendanceSummary: (id) => api.get(`/attendance/student-summary/${id}`),
};
import api from './api';

export const attendanceService = {
  getAll:    (params) => api.get('/attendance', { params }),
  mark:      (data)   => api.post('/attendance/mark', data),
  getReport: (params) => api.get('/attendance/report', { params }),
};
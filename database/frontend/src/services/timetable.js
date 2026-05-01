import api from './api';

export const timetableService = {
  getByBatch: (batchId) => api.get(`/timetable/${batchId}`),
  addSlot:    (data)    => api.post('/timetable', data),
  deleteSlot: (id)      => api.delete(`/timetable/${id}`),
};
import api from './api';

export const enquiryService = {
  getAll:  (params)    => api.get('/enquiries', { params }),
  create:  (data)      => api.post('/enquiries', data),
  update:  (id, data)  => api.put(`/enquiries/${id}`, data),
};
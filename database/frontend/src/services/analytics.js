import api from './api';

export const analyticsService = {
  enrollmentTrend:    () => api.get('/analytics/enrollment-trend'),
  courseRevenue:      () => api.get('/analytics/course-revenue'),
  teacherPerformance: () => api.get('/analytics/teacher-performance'),
};
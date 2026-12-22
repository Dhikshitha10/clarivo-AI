import api from './api';

export const fetchDashboardOverview = async () => {
  const response = await api.get('/dashboard/overview');
  return response.data;
};

export const fetchRecentActivity = async () => {
  const response = await api.get('/dashboard/recent-activity');
  return response.data;
};

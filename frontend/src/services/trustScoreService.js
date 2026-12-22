import api from './api';

export const fetchTrustScore = async () => {
  const response = await api.get('/trust-score');
  return response.data;
};

export const fetchTrustScoreHistory = async (limit = 20) => {
  const response = await api.get('/trust-score/history', {
    params: { limit },
  });
  return response.data;
};

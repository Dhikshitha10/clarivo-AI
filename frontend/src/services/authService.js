import api, { ensureCsrfToken } from './api';

export const fetchCurrentSession = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

export const registerUser = async (payload) => {
  await ensureCsrfToken();
  const response = await api.post('/auth/register', payload);
  return response.data;
};

export const loginUser = async (payload) => {
  await ensureCsrfToken();
  const response = await api.post('/auth/login', payload);
  return response.data;
};

export const logoutUser = async () => {
  await ensureCsrfToken();
  const response = await api.post('/auth/logout');
  return response.data;
};

export const requestPasswordReset = async (email) => {
  await ensureCsrfToken();
  const response = await api.post('/auth/forgot-password', { email });
  return response.data;
};

export const resetPasswordWithToken = async (payload) => {
  await ensureCsrfToken();
  const response = await api.post('/auth/reset-password', payload);
  return response.data;
};

export const changeUserPassword = async (payload) => {
  await ensureCsrfToken();
  const response = await api.post('/auth/change-password', payload);
  return response.data;
};

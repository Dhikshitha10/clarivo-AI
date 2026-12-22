import api, { ensureCsrfToken, resolveAssetUrl } from './api';

export const generateTrustReport = async () => {
  await ensureCsrfToken();
  const response = await api.post('/reports/generate');
  return response.data;
};

export const fetchReports = async () => {
  const response = await api.get('/reports');
  return response.data;
};

export const fetchReportById = async (id) => {
  const response = await api.get(`/reports/${id}`);
  return response.data;
};

export const getReportDownloadUrl = (id) =>
  resolveAssetUrl(`/api/reports/${id}/download`);

export const revokeOwnReport = async (id, reason = '') => {
  await ensureCsrfToken();
  const response = await api.post(`/reports/${id}/revoke`, { reason });
  return response.data;
};

export const fetchPublicReportVerification = async (verificationId) => {
  const response = await api.get(`/public/verify/${verificationId}`);
  return response.data;
};

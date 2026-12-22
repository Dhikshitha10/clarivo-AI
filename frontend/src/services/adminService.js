import api, { ensureCsrfToken } from './api';

export const fetchAdminOverview = async () => {
  const response = await api.get('/admin/overview');
  return response.data;
};

export const fetchAdminUsers = async (search = '') => {
  const response = await api.get('/admin/users', {
    params: search ? { search } : {},
  });
  return response.data;
};

export const toggleAdminUserStatus = async (id, isActive) => {
  await ensureCsrfToken();
  const response = await api.patch(`/admin/users/${id}/status`, { isActive });
  return response.data;
};

export const fetchAdminEvidence = async (params = {}) => {
  const response = await api.get('/admin/evidence', { params });
  return response.data;
};

export const reviewAdminEvidence = async (id, status, reviewNote = '') => {
  await ensureCsrfToken();
  const response = await api.patch(`/admin/evidence/${id}/review`, {
    status,
    reviewNote,
  });
  return response.data;
};

export const fetchAdminReports = async () => {
  const response = await api.get('/admin/reports');
  return response.data;
};

export const revokeAdminReport = async (id, reason = '') => {
  await ensureCsrfToken();
  const response = await api.patch(`/admin/reports/${id}/revoke`, { reason });
  return response.data;
};

export const fetchAdminAuditLogs = async (limit = 50) => {
  const response = await api.get('/admin/audit-logs', { params: { limit } });
  return response.data;
};

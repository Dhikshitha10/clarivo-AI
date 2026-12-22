import api, { ensureCsrfToken, resolveAssetUrl } from './api';

export const uploadEvidence = async (formData, onUploadProgress) => {
  await ensureCsrfToken();
  const response = await api.post('/evidence/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress,
  });
  return response.data;
};

export const fetchEvidenceList = async (params = {}) => {
  const response = await api.get('/evidence', { params });
  return response.data;
};

export const fetchEvidenceById = async (id) => {
  const response = await api.get(`/evidence/${id}`);
  return response.data;
};

export const deleteEvidenceRecord = async (id) => {
  await ensureCsrfToken();
  const response = await api.delete(`/evidence/${id}`);
  return response.data;
};

export const triggerVerification = async (id) => {
  await ensureCsrfToken();
  const response = await api.post(`/evidence/${id}/verify`);
  return response.data;
};

export const fetchVerificationResult = async (id) => {
  const response = await api.get(`/evidence/${id}/result`);
  return response.data;
};

export const getPrivateEvidenceFileUrl = (id, fileIndex = 0) =>
  resolveAssetUrl(`/api/evidence/${id}/files/${fileIndex}`);

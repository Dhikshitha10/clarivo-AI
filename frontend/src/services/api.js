import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || '/api';

const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

let inMemoryCsrfToken = '';

const getCookieValue = (name) => {
  if (typeof document === 'undefined') return '';
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=')[1]) : '';
};

export const setCsrfToken = (token) => {
  inMemoryCsrfToken = token || '';
};

export const resolveAssetUrl = (assetPath) => {
  if (!assetPath) return '';
  if (assetPath.startsWith('http://') || assetPath.startsWith('https://')) {
    return assetPath;
  }
  return `${BACKEND_ORIGIN}${assetPath.startsWith('/') ? '' : '/'}${assetPath}`;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    const csrf = getCookieValue('clarivo_csrf') || inMemoryCsrfToken;
    if (csrf) {
      config.headers['X-CSRF-Token'] = csrf;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalizedError = {
      status: error.response?.status || 0,
      message:
        error.response?.data?.message ||
        error.message ||
        'Unable to reach the CLARIVO API server.',
      details: error.response?.data?.details || null,
    };
    return Promise.reject(normalizedError);
  }
);

export const ensureCsrfToken = async () => {
  const existing = getCookieValue('clarivo_csrf') || inMemoryCsrfToken;
  if (existing) return existing;
  const response = await api.get('/auth/csrf-token');
  const token = response.data?.csrfToken || '';
  setCsrfToken(token);
  return token;
};

export default api;

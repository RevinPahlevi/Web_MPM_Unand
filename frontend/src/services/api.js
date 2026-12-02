import axios from 'axios';

const CSRF_COOKIE_NAME = 'mpm_csrf_token';
let cachedCsrfToken = '';

export function setCachedCsrfToken(token) {
  if (token) {
    cachedCsrfToken = token;
  }
}

export function getCookieValue(name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toUpperCase();

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrfToken = getCookieValue(CSRF_COOKIE_NAME) || cachedCsrfToken;
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
  }

  // Biarkan browser menyetel boundary multipart secara otomatis untuk FormData
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }

  return config;
});

export function getErrorMessage(error, fallback = 'Terjadi kesalahan. Silakan coba lagi.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.code === 'ECONNABORTED') {
    return 'Permintaan melebihi batas waktu. Periksa koneksi server lokal.';
  }
  if (!error?.response) {
    return 'Tidak dapat terhubung ke server backend. Pastikan server Express.js sedang berjalan.';
  }
  return fallback;
}

export default api;

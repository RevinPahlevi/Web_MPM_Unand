import api, { setCachedCsrfToken } from './api';

export async function fetchCsrfToken() {
  const { data } = await api.get('/auth/csrf-token');
  const token = data?.data?.csrfToken || '';
  setCachedCsrfToken(token);
  return token;
}

export async function loginAdmin({ username, password, rememberMe = false }) {
  const { data } = await api.post('/auth/login', {
    username,
    password,
    rememberMe,
  });
  if (data?.data?.csrfToken) {
    setCachedCsrfToken(data.data.csrfToken);
  }
  return data;
}

export async function logoutAdmin() {
  await fetchCsrfToken();
  const { data } = await api.post('/auth/logout');
  return data;
}

export async function fetchCurrentAdmin() {
  const { data } = await api.get('/auth/me');
  if (data?.data?.csrfToken) {
    setCachedCsrfToken(data.data.csrfToken);
  }
  return data?.data?.admin || null;
}

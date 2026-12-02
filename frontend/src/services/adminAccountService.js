import api from './api';

export async function getAdminAccounts() {
  const { data } = await api.get('/admin/akun');
  return data?.data || [];
}

export async function updateMyAdminProfile(payload) {
  const { data } = await api.put('/admin/akun/me', payload);
  return data;
}

export async function changeMyAdminPassword(payload) {
  const { data } = await api.put('/admin/akun/me/password', payload);
  return data;
}

export async function createAdminAccount(payload) {
  const { data } = await api.post('/admin/akun', payload);
  return data;
}

export async function updateAdminAccount(id, payload) {
  const { data } = await api.put(`/admin/akun/${id}`, payload);
  return data;
}

export async function deleteAdminAccount(id) {
  const { data } = await api.delete(`/admin/akun/${id}`);
  return data;
}

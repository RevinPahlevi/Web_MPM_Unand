import api from './api';

// FR-PUB-02 & FR-ADM-03 — Undang-Undang (Anggota 2)

function buildFormData(payload) {
  const formData = new FormData();
  formData.append('judul', payload.judul);
  formData.append('nomor_peraturan', payload.nomor_peraturan);
  formData.append('tahun', String(payload.tahun));
  formData.append('deskripsi', payload.deskripsi);
  if (payload.file instanceof File) {
    formData.append('file', payload.file);
  }
  return formData;
}

export async function getPublicUndangUndang(params = {}) {
  const { data } = await api.get('/public/undang-undang', { params });
  return { items: data?.data || [], meta: data?.meta || {} };
}

export async function getPublicUndangUndangById(id) {
  const { data } = await api.get(`/public/undang-undang/${id}`);
  return data?.data || null;
}

export async function getAdminUndangUndang(params = {}) {
  const { data } = await api.get('/admin/undang-undang', { params });
  return { items: data?.data || [], meta: data?.meta || {} };
}

export async function createUndangUndang(payload) {
  const { data } = await api.post('/admin/undang-undang', buildFormData(payload));
  return data;
}

export async function updateUndangUndang(id, payload) {
  const { data } = await api.put(`/admin/undang-undang/${id}`, buildFormData(payload));
  return data;
}

export async function deleteUndangUndang(id) {
  const { data } = await api.delete(`/admin/undang-undang/${id}`);
  return data;
}

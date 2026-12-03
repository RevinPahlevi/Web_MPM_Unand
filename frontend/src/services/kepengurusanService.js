import api from './api';

// FR-PUB-04 & FR-ADM-05 — Kepengurusan (Anggota 2)

function buildFormData(payload) {
  const formData = new FormData();
  formData.append('nama_lengkap', payload.nama_lengkap);
  formData.append('jabatan', payload.jabatan);
  formData.append('unit_id', String(payload.unit_id ?? ''));
  if (payload.foto instanceof File) {
    formData.append('foto', payload.foto);
  }
  if (payload.hapus_foto) {
    formData.append('hapus_foto', 'true');
  }
  return formData;
}

export async function getPublicKepengurusan() {
  const { data } = await api.get('/public/kepengurusan');
  return data?.data || [];
}

export async function getAdminKepengurusan() {
  const { data } = await api.get('/admin/kepengurusan');
  return data?.data || [];
}

export async function createKepengurusan(payload) {
  const { data } = await api.post('/admin/kepengurusan', buildFormData(payload));
  return data;
}

export async function updateKepengurusan(id, payload) {
  const { data } = await api.put(`/admin/kepengurusan/${id}`, buildFormData(payload));
  return data;
}

export async function deleteKepengurusan(id) {
  const { data } = await api.delete(`/admin/kepengurusan/${id}`);
  return data;
}

// ---- Unit / struktur kepengurusan ----

export async function getPublicUnits() {
  const { data } = await api.get('/public/unit-kepengurusan');
  return data?.data || [];
}

export async function getAdminUnits() {
  const { data } = await api.get('/admin/unit-kepengurusan');
  return data?.data || [];
}

export async function createUnit(payload) {
  const { data } = await api.post('/admin/unit-kepengurusan', payload);
  return data;
}

export async function updateUnit(id, payload) {
  const { data } = await api.put(`/admin/unit-kepengurusan/${id}`, payload);
  return data;
}

export async function deleteUnit(id) {
  const { data } = await api.delete(`/admin/unit-kepengurusan/${id}`);
  return data;
}

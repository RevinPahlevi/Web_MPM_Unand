import api from './api';

// FR-PUB-04 & FR-ADM-05 — Kepengurusan (Anggota 2)

function buildFormData(payload) {
  const formData = new FormData();
  formData.append('nama_lengkap', payload.nama_lengkap);
  formData.append('jabatan', payload.jabatan);
  formData.append('unit_id', String(payload.unit_id ?? ''));
  formData.append('periode_id', String(payload.periode_id ?? ''));
  if (payload.foto instanceof File) {
    formData.append('foto', payload.foto);
  }
  if (payload.hapus_foto) {
    formData.append('hapus_foto', 'true');
  }
  return formData;
}

/** @param {number|string} [periodeId] tanpa nilai = periode aktif */
export async function getPublicKepengurusan(periodeId) {
  const { data } = await api.get('/public/kepengurusan', {
    params: periodeId ? { periode: periodeId } : {},
  });
  return data?.data || [];
}

export async function getAdminKepengurusan(periodeId) {
  const { data } = await api.get('/admin/kepengurusan', {
    params: periodeId ? { periode: periodeId } : {},
  });
  return data?.data || [];
}

// ---- Periode kepengurusan ----

export async function getPublicPeriode() {
  const { data } = await api.get('/public/periode-kepengurusan');
  return data?.data || [];
}

export async function getAdminPeriode() {
  const { data } = await api.get('/admin/periode-kepengurusan');
  return data?.data || [];
}

export async function createPeriode(payload) {
  const { data } = await api.post('/admin/periode-kepengurusan', payload);
  return data;
}

export async function updatePeriode(id, payload) {
  const { data } = await api.put(`/admin/periode-kepengurusan/${id}`, payload);
  return data;
}

export async function deletePeriode(id) {
  const { data } = await api.delete(`/admin/periode-kepengurusan/${id}`);
  return data;
}

/** Label tampilan periode, mis. "Periode 2026" atau "Periode 2025/2026". */
export function labelPeriode(p) {
  if (!p) return '';
  return /periode/i.test(p.nama) ? p.nama : `Periode ${p.nama}`;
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

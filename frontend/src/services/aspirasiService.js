import api from './api';

// FR-PUB-05 & FR-ADM-06 — Layanan Publik & Admin Aspirasi (Anggota 3)

export async function getPublicAspirasi() {
  const { data } = await api.get('/public/aspirasi');
  return data?.data || [];
}

export async function submitPublicAspirasi(payload) {
  const { data } = await api.post('/public/aspirasi', {
    nama_pengirim: payload.nama_pengirim,
    fakultas: payload.fakultas,
    kontak: payload.kontak || '',
    subjek: payload.subjek,
    isi_aspirasi: payload.isi_aspirasi,
  });
  return data;
}

export async function getAdminAspirasi(params = {}) {
  const { data } = await api.get('/admin/aspirasi', { params });
  return {
    items: data?.data || [],
    meta: data?.meta || { total: 0, totalSemua: 0, totalPublik: 0 },
  };
}

export async function getAdminAspirasiById(id) {
  const { data } = await api.get(`/admin/aspirasi/${id}`);
  return data?.data || null;
}

export async function setAdminAspirasiPublik(id, tampilPublik) {
  const { data } = await api.patch(`/admin/aspirasi/${id}/publik`, {
    tampil_publik: Boolean(tampilPublik),
  });
  return data;
}

export async function reorderAdminAspirasiPublik(orderedIds) {
  const { data } = await api.put('/admin/aspirasi/urutan-publik', {
    orderedIds,
  });
  return data;
}

export async function deleteAdminAspirasi(id) {
  const { data } = await api.delete(`/admin/aspirasi/${id}`);
  return data;
}

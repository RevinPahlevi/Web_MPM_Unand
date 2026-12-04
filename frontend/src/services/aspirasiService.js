import api from './api';

// FR-PUB-05 & FR-ADM-06 — Layanan Publik & Admin Aspirasi (Anggota 3)
// NFR-04 — Pembacaan dan penghapusan aspirasi hanya tersedia melalui endpoint /admin/aspirasi.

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
    meta: data?.meta || { total: 0, totalSemua: 0 },
  };
}

export async function getAdminAspirasiById(id) {
  const { data } = await api.get(`/admin/aspirasi/${id}`);
  return data?.data || null;
}

export async function deleteAdminAspirasi(id) {
  const { data } = await api.delete(`/admin/aspirasi/${id}`);
  return data;
}

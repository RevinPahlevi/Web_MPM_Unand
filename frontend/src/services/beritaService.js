import api from './api';

// FR-PUB-03 — Layanan Publik Berita & Detail Berita (Anggota 3)

export async function getPublicBerita(params = {}) {
  const { data } = await api.get('/public/berita', { params });
  return {
    items: data?.data || [],
    meta: data?.meta || { total: 0, tahunTersedia: [] },
  };
}

export async function getPublicBeritaById(id) {
  const { data } = await api.get(`/public/berita/${id}`);
  return data?.data || null;
}

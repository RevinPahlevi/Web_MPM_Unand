import api from './api';

// FR-PUB-03 & FR-ADM-04 — Layanan Publik & Admin Berita (Anggota 3)

function buildBeritaFormData(payload) {
  const formData = new FormData();
  formData.append('judul', payload.judul);
  formData.append('isi_berita', payload.isi_berita);
  if (payload.tanggal_publikasi) {
    formData.append('tanggal_publikasi', payload.tanggal_publikasi);
  }
  if (payload.gambar instanceof File) {
    formData.append('gambar', payload.gambar);
  }
  if (payload.hapus_gambar) {
    formData.append('hapus_gambar', 'true');
  }
  return formData;
}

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

export async function getAdminBerita(params = {}) {
  const { data } = await api.get('/admin/berita', { params });
  return {
    items: data?.data || [],
    meta: data?.meta || { total: 0, tahunTersedia: [] },
  };
}

export async function getAdminBeritaById(id) {
  const { data } = await api.get(`/admin/berita/${id}`);
  return data?.data || null;
}

export async function createAdminBerita(payload) {
  const { data } = await api.post('/admin/berita', buildBeritaFormData(payload));
  return data;
}

export async function updateAdminBerita(id, payload) {
  const { data } = await api.put(
    `/admin/berita/${id}`,
    buildBeritaFormData(payload)
  );
  return data;
}

export async function deleteAdminBerita(id) {
  const { data } = await api.delete(`/admin/berita/${id}`);
  return data;
}

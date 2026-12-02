import api from './api';

export async function getPublicBeranda() {
  const { data } = await api.get('/public/beranda');
  return data?.data || null;
}

export async function getAdminBeranda() {
  const { data } = await api.get('/admin/beranda');
  return data?.data || null;
}

export async function updateAdminBeranda(payload) {
  const formData = new FormData();
  formData.append('judul', payload.judul);
  formData.append('deskripsi_mpm', payload.deskripsi_mpm);
  formData.append('visi', payload.visi);
  formData.append('misi', payload.misi);
  formData.append('kontak', payload.kontak);

  if (payload.gambarFile instanceof File) {
    formData.append('gambar_utama', payload.gambarFile);
  }

  const { data } = await api.put('/admin/beranda', formData);
  return data;
}

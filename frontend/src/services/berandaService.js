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
  formData.append('periode_aktif', payload.periode_aktif || 'Periode 2025/2026');
  formData.append(
    'proker_unggulan',
    JSON.stringify(Array.isArray(payload.proker_unggulan) ? payload.proker_unggulan : [])
  );
  formData.append('instagram_handle', payload.instagram_handle || '@mpmkmunand');
  formData.append('instagram_url', payload.instagram_url || '');
  formData.append('instagram_deskripsi', payload.instagram_deskripsi || '');

  if (payload.gambarFile instanceof File) {
    formData.append('gambar_utama', payload.gambarFile);
  }

  const { data } = await api.put('/admin/beranda', formData);
  return data;
}

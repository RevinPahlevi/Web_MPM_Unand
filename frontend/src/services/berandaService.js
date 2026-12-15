import api from './api';

export async function getPublicBeranda() {
  const { data } = await api.get('/public/beranda');
  return data?.data || null;
}

export async function getAdminBeranda() {
  const { data } = await api.get('/admin/beranda');
  return data?.data || null;
}

export async function previewInstagramPost(url) {
  const { data } = await api.post('/admin/beranda/instagram-preview', { url });
  return data;
}

export async function updateAdminBeranda(payload) {
  const formData = new FormData();
  formData.append('judul', payload.judul);
  formData.append('deskripsi_mpm', payload.deskripsi_mpm);
  formData.append('visi', payload.visi);
  formData.append('misi', payload.misi);
  formData.append('kontak', payload.kontak);
  formData.append('periode_aktif', payload.periode_aktif || 'Periode 2025/2026');
  formData.append('teks_marquee', payload.teks_marquee || '');
  formData.append('nama_kabinet', payload.nama_kabinet || '');
  formData.append('deskripsi_kabinet', payload.deskripsi_kabinet || '');
  formData.append(
    'pilar_utama',
    JSON.stringify(Array.isArray(payload.pilar_utama) ? payload.pilar_utama : [])
  );
  formData.append(
    'proker_unggulan',
    JSON.stringify(
      Array.isArray(payload.proker_unggulan) ? payload.proker_unggulan : []
    )
  );
  formData.append('instagram_handle', payload.instagram_handle || '@mpmkmunand');
  formData.append('instagram_url', payload.instagram_url || '');
  formData.append('instagram_deskripsi', payload.instagram_deskripsi || '');
  formData.append(
    'instagram_highlights',
    JSON.stringify(
      Array.isArray(payload.instagram_highlights)
        ? payload.instagram_highlights
        : []
    )
  );
  formData.append('aspirasi_judul', payload.aspirasi_judul || '');
  formData.append('aspirasi_deskripsi', payload.aspirasi_deskripsi || '');
  formData.append('youtube_url', payload.youtube_url || '');
  formData.append('tiktok_url', payload.tiktok_url || '');

  if (payload.gambarFile instanceof File) {
    formData.append('gambar_utama', payload.gambarFile);
  }
  if (payload.logoMpmFile instanceof File) {
    formData.append('logo_mpm', payload.logoMpmFile);
  }
  if (payload.logoKabinetFile instanceof File) {
    formData.append('logo_kabinet', payload.logoKabinetFile);
  }
  if (Array.isArray(payload.igPhotoFiles)) {
    payload.igPhotoFiles.slice(0, 4).forEach((file, idx) => {
      if (file instanceof File) {
        formData.append(`ig_photo_${idx}`, file);
      }
    });
  }

  const { data } = await api.put('/admin/beranda', formData);
  return data;
}

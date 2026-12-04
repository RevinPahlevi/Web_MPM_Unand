import api from './api';

// FR-PUB-05 — Layanan Publik Pengiriman Aspirasi & Masukan (Anggota 3)
// NFR-04 — Tidak ada fungsi pembacaan daftar aspirasi pada sisi publik.

export async function submitPublicAspirasi(payload) {
  const { data } = await api.post('/public/aspirasi', {
    nama_pengirim: payload.nama_pengirim,
    kontak: payload.kontak,
    subjek: payload.subjek,
    isi_aspirasi: payload.isi_aspirasi,
  });
  return data;
}

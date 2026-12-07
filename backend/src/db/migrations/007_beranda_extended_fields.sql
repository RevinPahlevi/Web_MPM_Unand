-- Migrasi 007: Penambahan kolom pendukung Beranda (Periode Aktif, Proker Unggulan, & Highlight Instagram)

ALTER TABLE beranda
  ADD COLUMN IF NOT EXISTS periode_aktif VARCHAR(80) NOT NULL DEFAULT 'Periode 2025/2026',
  ADD COLUMN IF NOT EXISTS proker_unggulan JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS instagram_handle VARCHAR(80) NOT NULL DEFAULT '@mpmkmunand',
  ADD COLUMN IF NOT EXISTS instagram_url TEXT NOT NULL DEFAULT 'https://www.instagram.com/mpmkmunand',
  ADD COLUMN IF NOT EXISTS instagram_deskripsi TEXT NOT NULL DEFAULT 'Ikuti dokumentasi sidang paripurna, dengar pendapat umum, kajian strategis, dan aktivitas legislatif MPM KM Universitas Andalas secara langsung melalui kanal Instagram resmi kami.';

-- Isi default 3 program kerja unggulan jika masih kosong
UPDATE beranda
SET proker_unggulan = '[
  {
    "id": "proker-1",
    "nomor": "01",
    "komisi": "Badan Musyawarah & Legislasi",
    "judul": "Sidang Umum KM UNAND",
    "deskripsi": "Forum permusyawaratan tertinggi mahasiswa Universitas Andalas untuk membahas ketetapan konstitusi, GBHK, serta laporan pertanggungjawaban lembaga eksekutif dan legislatif.",
    "keterangan": "Cakupan: 15 Fakultas & Seluruh UKM"
  },
  {
    "id": "proker-2",
    "nomor": "02",
    "komisi": "Komisi I — Legislasi & Hukum",
    "judul": "Sekolah Legislatif Mahasiswa",
    "deskripsi": "Program kaderisasi dan pelatihan perancangan peraturan mahasiswa (legal drafting), teknik persidangan, serta penguatan etika parlemen bagi delegasi fakultas.",
    "keterangan": "Cakupan: Delegasi DPMF & Mahasiswa Aktif"
  },
  {
    "id": "proker-3",
    "nomor": "03",
    "komisi": "Komisi III — Aspirasi & Advokasi",
    "judul": "Serap Aspirasi & Dialog Publik",
    "deskripsi": "Kanal tatap muka terbuka dan audiensi berkala bersama perwakilan fakultas untuk menghimpun keluhan akademik, fasilitas kampus, hingga advokasi ke pimpinan Rektorat.",
    "keterangan": "Cakupan: Sivitas Akademika UNAND"
  }
]'::jsonb
WHERE proker_unggulan = '[]'::jsonb OR proker_unggulan IS NULL;

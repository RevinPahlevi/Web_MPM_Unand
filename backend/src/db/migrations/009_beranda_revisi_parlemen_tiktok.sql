-- Migrasi 009: Penambahan kolom TikTok, Logo MPM, dan Deskripsi Parlemen/Kabinet (Slide Mengenal Parlemen)

ALTER TABLE beranda
  ADD COLUMN IF NOT EXISTS tiktok_url TEXT NOT NULL DEFAULT 'https://www.tiktok.com',
  ADD COLUMN IF NOT EXISTS logo_mpm TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS deskripsi_kabinet TEXT NOT NULL DEFAULT '';

-- Isi default deskripsi parlemen/kabinet jika masih kosong
UPDATE beranda
SET deskripsi_kabinet = 'Parlemen Arunika Mandala hadir sebagai simbol cahaya fajar yang membawa semangat pembaruan, transparansi, dan kolaborasi aktif dalam mengawal aspirasi Keluarga Mahasiswa Universitas Andalas.' || E'\n\n' || 'Berlandaskan integritas dan musyawarah mufakat, Parlemen Arunika Mandala berkomitmen memperkuat fungsi legislasi, pengawasan konstruktif, serta menjembatani suara mahasiswa dari seluruh fakultas menuju tata kelola kampus yang inklusif dan progresif.'
WHERE deskripsi_kabinet = '' OR deskripsi_kabinet IS NULL;

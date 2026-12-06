-- Migrasi 004_periode_dan_lingkup.sql (Anggota 2) — revisi klien
-- 1) Kepengurusan per periode (rekap beberapa periode).
-- 2) Produk hukum dipilah per bentuk peraturan (UUD, UU, TAP MPM, Keputusan MPM),
--    per lingkup (KM UNAND / tiap fakultas), dan status (berlaku / dicabut).

-- =========================================================
-- 1. PERIODE KEPENGURUSAN
-- =========================================================
CREATE TABLE IF NOT EXISTS periode_kepengurusan (
  id SERIAL PRIMARY KEY,
  nama VARCHAR(60) NOT NULL,
  tahun_mulai INTEGER NOT NULL CHECK (tahun_mulai BETWEEN 1990 AND 2100),
  tahun_selesai INTEGER CHECK (tahun_selesai IS NULL OR tahun_selesai BETWEEN 1990 AND 2100),
  keterangan VARCHAR(255) NOT NULL DEFAULT '',
  aktif BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_periode_kepengurusan_nama
  ON periode_kepengurusan (LOWER(nama));
-- Hanya satu periode yang boleh aktif
CREATE UNIQUE INDEX IF NOT EXISTS uq_periode_kepengurusan_aktif
  ON periode_kepengurusan (aktif) WHERE aktif;

INSERT INTO periode_kepengurusan (nama, tahun_mulai, tahun_selesai, aktif)
VALUES ('2026', 2026, 2026, TRUE)
ON CONFLICT DO NOTHING;

ALTER TABLE kepengurusan
  ADD COLUMN IF NOT EXISTS periode_id INTEGER
  REFERENCES periode_kepengurusan(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_kepengurusan_periode ON kepengurusan (periode_id);

UPDATE kepengurusan
SET periode_id = (SELECT id FROM periode_kepengurusan WHERE aktif LIMIT 1)
WHERE periode_id IS NULL;

-- =========================================================
-- 2a. BENTUK PERATURAN (memakai tabel kategori_produk_hukum)
-- =========================================================
UPDATE kategori_produk_hukum
SET nama = 'UU', deskripsi = 'Undang-Undang.', urutan = 2
WHERE nama = 'UUD & UU KM UNAND';

UPDATE kategori_produk_hukum
SET nama = 'TAP MPM', deskripsi = 'Ketetapan Majelis Permusyawaratan Mahasiswa.', urutan = 3
WHERE nama = 'TAP MPM KM UNAND';

UPDATE kategori_produk_hukum
SET nama = 'Keputusan MPM', deskripsi = 'Keputusan Majelis Permusyawaratan Mahasiswa.', urutan = 4
WHERE nama = 'Keputusan MPM KM UNAND';

INSERT INTO kategori_produk_hukum (nama, deskripsi, urutan)
VALUES ('UUD', 'Undang-Undang Dasar.', 1)
ON CONFLICT DO NOTHING;

-- Status dicabut menggantikan kategori "yang Dicabut"
ALTER TABLE undang_undang
  ADD COLUMN IF NOT EXISTS dicabut BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE undang_undang
SET dicabut = TRUE,
    kategori_id = (SELECT id FROM kategori_produk_hukum WHERE nama = 'UU')
WHERE kategori_id = (
  SELECT id FROM kategori_produk_hukum WHERE nama = 'Produk Hukum KM UNAND yang Dicabut'
);

DELETE FROM kategori_produk_hukum
WHERE nama = 'Produk Hukum KM UNAND yang Dicabut';

-- Dokumen UUD dipindah ke bentuk UUD
UPDATE undang_undang
SET kategori_id = (SELECT id FROM kategori_produk_hukum WHERE nama = 'UUD')
WHERE nomor_peraturan ILIKE 'UUD%' OR judul ILIKE 'Undang-Undang Dasar%';

-- =========================================================
-- 2b. LINGKUP (KM UNAND / FAKULTAS)
-- =========================================================
CREATE TABLE IF NOT EXISTS lingkup_produk_hukum (
  id SERIAL PRIMARY KEY,
  nama VARCHAR(150) NOT NULL,
  singkatan VARCHAR(30) NOT NULL DEFAULT '',
  jenis VARCHAR(20) NOT NULL DEFAULT 'fakultas' CHECK (jenis IN ('universitas', 'fakultas')),
  urutan INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_lingkup_produk_hukum_nama
  ON lingkup_produk_hukum (LOWER(nama));

INSERT INTO lingkup_produk_hukum (nama, singkatan, jenis, urutan) VALUES
  ('KM UNAND', 'KM UNAND', 'universitas', 0),
  ('Fakultas Hukum', 'FH', 'fakultas', 1),
  ('Fakultas Pertanian', 'FAPERTA', 'fakultas', 2),
  ('Fakultas Kedokteran', 'FK', 'fakultas', 3),
  ('Fakultas Matematika dan Ilmu Pengetahuan Alam', 'FMIPA', 'fakultas', 4),
  ('Fakultas Ekonomi dan Bisnis', 'FEB', 'fakultas', 5),
  ('Fakultas Peternakan', 'FAPET', 'fakultas', 6),
  ('Fakultas Ilmu Budaya', 'FIB', 'fakultas', 7),
  ('Fakultas Ilmu Sosial dan Ilmu Politik', 'FISIP', 'fakultas', 8),
  ('Fakultas Teknik', 'FT', 'fakultas', 9),
  ('Fakultas Farmasi', 'FFARMASI', 'fakultas', 10),
  ('Fakultas Teknologi Pertanian', 'FATETA', 'fakultas', 11),
  ('Fakultas Kesehatan Masyarakat', 'FKM', 'fakultas', 12),
  ('Fakultas Keperawatan', 'FKEP', 'fakultas', 13),
  ('Fakultas Kedokteran Gigi', 'FKG', 'fakultas', 14),
  ('Fakultas Teknologi Informasi', 'FTI', 'fakultas', 15)
ON CONFLICT DO NOTHING;

ALTER TABLE undang_undang
  ADD COLUMN IF NOT EXISTS lingkup_id INTEGER
  REFERENCES lingkup_produk_hukum(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_undang_undang_lingkup ON undang_undang (lingkup_id);
CREATE INDEX IF NOT EXISTS idx_undang_undang_dicabut ON undang_undang (dicabut);

UPDATE undang_undang
SET lingkup_id = (SELECT id FROM lingkup_produk_hukum WHERE nama = 'KM UNAND')
WHERE lingkup_id IS NULL;

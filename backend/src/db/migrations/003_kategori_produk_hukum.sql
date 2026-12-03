-- Migrasi 003_kategori_produk_hukum.sql (Anggota 2)
-- Pengelompokan dokumen produk hukum per kategori, mengikuti folder
-- "Produk Legislasi KM UNAND" (FR-PUB-02 & FR-ADM-03).

CREATE TABLE IF NOT EXISTS kategori_produk_hukum (
  id SERIAL PRIMARY KEY,
  nama VARCHAR(150) NOT NULL,
  deskripsi VARCHAR(255) NOT NULL DEFAULT '',
  urutan INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_kategori_produk_hukum_nama
  ON kategori_produk_hukum (LOWER(nama));

INSERT INTO kategori_produk_hukum (nama, deskripsi, urutan) VALUES
  ('UUD & UU KM UNAND', 'Undang-Undang Dasar dan Undang-Undang Keluarga Mahasiswa Universitas Andalas.', 1),
  ('TAP MPM KM UNAND', 'Ketetapan Majelis Permusyawaratan Mahasiswa KM UNAND.', 2),
  ('Keputusan MPM KM UNAND', 'Keputusan Majelis Permusyawaratan Mahasiswa KM UNAND.', 3),
  ('Produk Hukum KM UNAND yang Dicabut', 'Arsip produk hukum yang sudah dicabut atau tidak berlaku lagi.', 4)
ON CONFLICT DO NOTHING;

ALTER TABLE undang_undang
  ADD COLUMN IF NOT EXISTS kategori_id INTEGER
  REFERENCES kategori_produk_hukum(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_undang_undang_kategori ON undang_undang (kategori_id);

-- Dokumen yang sudah ada dimasukkan ke kategori UUD & UU
UPDATE undang_undang
SET kategori_id = (SELECT id FROM kategori_produk_hukum WHERE nama = 'UUD & UU KM UNAND')
WHERE kategori_id IS NULL;

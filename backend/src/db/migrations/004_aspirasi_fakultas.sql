-- Migrasi 004_aspirasi_fakultas.sql (Anggota 3)
-- Penambahan kolom fakultas asal pengirim serta penyesuaian nilai bawaan kontak opsional
-- pada tabel aspirasi (FR-PUB-05 & FR-ADM-06).

ALTER TABLE aspirasi
  ADD COLUMN IF NOT EXISTS fakultas VARCHAR(150) NOT NULL DEFAULT '';

ALTER TABLE aspirasi
  ALTER COLUMN kontak SET DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_aspirasi_fakultas ON aspirasi (fakultas);

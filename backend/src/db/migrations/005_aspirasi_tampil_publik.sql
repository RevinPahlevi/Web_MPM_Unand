-- Migrasi 005_aspirasi_tampil_publik.sql (Anggota 3)
-- Penambahan kolom kurasi tampilan publik (tampil_publik & urutan_publik) pada tabel aspirasi.
-- Secara bawaan setiap aspirasi masuk bersifat privat (tampil_publik = FALSE) dan hanya
-- ditampilkan di halaman publik setelah dipilih & diatur oleh Admin (tanpa mengekspos identitas pengirim).

ALTER TABLE aspirasi
  ADD COLUMN IF NOT EXISTS tampil_publik BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE aspirasi
  ADD COLUMN IF NOT EXISTS urutan_publik INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_aspirasi_publik
  ON aspirasi (tampil_publik, urutan_publik ASC, created_at DESC);

-- Migrasi 005_profil_unit_kepengurusan.sql (Anggota 2)
-- Profil unit kepengurusan: foto sampul & deskripsi lengkap untuk kartu dan
-- halaman detail unit (DPM, DPF, Biro, Komisi) di website publik.

ALTER TABLE unit_kepengurusan
  ADD COLUMN IF NOT EXISTS foto_url VARCHAR(255) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS deskripsi TEXT NOT NULL DEFAULT '';

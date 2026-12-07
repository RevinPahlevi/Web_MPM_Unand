-- Migrasi 006_latar_bagan_periode.sql (Anggota 2)
-- Foto latar bagan organisasi di halaman Kepengurusan publik, diatur per periode
-- (foto bersama pengurus tiap periode). Kosong = memakai gambar bawaan.

ALTER TABLE periode_kepengurusan
  ADD COLUMN IF NOT EXISTS latar_bagan_url VARCHAR(255) NOT NULL DEFAULT '';

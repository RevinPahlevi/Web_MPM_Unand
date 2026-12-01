-- Skrip inisialisasi awal PostgreSQL untuk Web MPM Universitas Andalas
-- Jalankan setelah membuat database `web_mpm_unand`

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Contoh tabel awal (silakan sesuaikan dengan kebutuhan proyek)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'anggota',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

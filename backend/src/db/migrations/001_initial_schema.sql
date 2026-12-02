-- Migrasi Awal (001_initial_schema.sql)
-- 6 Entitas Utama Website Profil Publik & Web Admin MPM KM Universitas Andalas
-- Sesuai BRD-MPM-UNAND-001 (Versi 1.1)

-- 1. Tabel Admin (Autentikasi Web Admin - FR-ADM-01)
CREATE TABLE IF NOT EXISTS admin (
  id SERIAL PRIMARY KEY,
  username VARCHAR(120) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  nama VARCHAR(150) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Beranda (Konten Halaman Utama & Kontak Resmi - FR-PUB-01 & FR-ADM-02)
CREATE TABLE IF NOT EXISTS beranda (
  id SERIAL PRIMARY KEY,
  judul VARCHAR(255) NOT NULL,
  deskripsi_mpm TEXT NOT NULL,
  visi TEXT NOT NULL,
  misi TEXT NOT NULL,
  gambar_utama TEXT DEFAULT '',
  kontak TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel UndangUndang (Arsip Produk Hukum & Ketetapan - Anggota 2)
CREATE TABLE IF NOT EXISTS undang_undang (
  id SERIAL PRIMARY KEY,
  judul VARCHAR(255) NOT NULL,
  nomor_peraturan VARCHAR(120) NOT NULL,
  tahun INTEGER NOT NULL CHECK (tahun >= 1950 AND tahun <= 2100),
  deskripsi TEXT NOT NULL,
  file_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_undang_undang_tahun ON undang_undang (tahun DESC);
CREATE INDEX IF NOT EXISTS idx_undang_undang_created_at ON undang_undang (created_at DESC);

-- 4. Tabel Berita (Publikasi Warta & Kegiatan Parlemen - Anggota 3)
CREATE TABLE IF NOT EXISTS berita (
  id SERIAL PRIMARY KEY,
  judul VARCHAR(255) NOT NULL,
  gambar_url TEXT DEFAULT '',
  isi_berita TEXT NOT NULL,
  tanggal_publikasi TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_berita_tanggal_publikasi ON berita (tanggal_publikasi DESC);

-- 5. Tabel Kepengurusan (Struktur Pengurus & Komisi - Anggota 2)
CREATE TABLE IF NOT EXISTS kepengurusan (
  id SERIAL PRIMARY KEY,
  nama_lengkap VARCHAR(150) NOT NULL,
  jabatan VARCHAR(150) NOT NULL,
  divisi_komisi VARCHAR(150) NOT NULL,
  foto_url TEXT DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_kepengurusan_divisi_komisi ON kepengurusan (divisi_komisi);

-- 6. Tabel Aspirasi (Aspirasi & Masukan Mahasiswa - Anggota 3)
CREATE TABLE IF NOT EXISTS aspirasi (
  id SERIAL PRIMARY KEY,
  nama_pengirim VARCHAR(150) NOT NULL,
  kontak VARCHAR(150) NOT NULL,
  subjek VARCHAR(255) NOT NULL,
  isi_aspirasi TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aspirasi_created_at ON aspirasi (created_at DESC);

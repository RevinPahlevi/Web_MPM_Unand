-- Migrasi 008: Kolom CMS lengkap halaman Beranda (seluruh teks & foto dapat dikelola via Web Admin)

ALTER TABLE beranda
  ADD COLUMN IF NOT EXISTS teks_marquee VARCHAR(200) NOT NULL DEFAULT 'PARLEMEN ARUNIKA MANDALA',
  ADD COLUMN IF NOT EXISTS nama_kabinet VARCHAR(120) NOT NULL DEFAULT 'Arunika Mandala',
  ADD COLUMN IF NOT EXISTS logo_kabinet TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS pilar_utama JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS pimpinan_beranda JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS instagram_highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS aspirasi_judul VARCHAR(255) NOT NULL DEFAULT 'Punya Aspirasi atau Masukan untuk KM UNAND?',
  ADD COLUMN IF NOT EXISTS aspirasi_deskripsi TEXT NOT NULL DEFAULT 'Sampaikan keluhan, saran kebijakan, maupun evaluasi kegiatan kemahasiswaan secara langsung kepada MPM KM Universitas Andalas untuk kami tindak lanjuti secara objektif.',
  ADD COLUMN IF NOT EXISTS youtube_url TEXT NOT NULL DEFAULT 'https://www.youtube.com';

-- Isi default 4 Pilar jika masih kosong
UPDATE beranda
SET pilar_utama = '[
  {
    "title": "Legislasi",
    "description": "Merancang, membahas, dan mengesahkan ketetapan serta produk hukum kemahasiswaan KM UNAND."
  },
  {
    "title": "Pengawasan",
    "description": "Melakukan evaluasi objektif dan pengawasan konstruktif atas kinerja lembaga eksekutif kampus."
  },
  {
    "title": "Penyaluran Aspirasi",
    "description": "Menghimpun, mengkaji, dan mengadvokasi suara mahasiswa dari 15 fakultas secara konstitusional."
  },
  {
    "title": "Komisi & Biro Aktif",
    "description": "Didukung alat kelengkapan dewan, komisi bidang strategis, dan biro pendukung yang profesional."
  }
]'::jsonb
WHERE pilar_utama = '[]'::jsonb OR pilar_utama IS NULL;

-- Isi default 3 Pimpinan Beranda jika masih kosong
UPDATE beranda
SET pimpinan_beranda = '[
  {
    "id": "pimpinan-1",
    "nama_lengkap": "Muhammad Farhan Al-Rasyid",
    "jabatan": "Wakil Ketua I",
    "divisi_komisi": "Bidang Legislasi & Pengawasan Internal",
    "foto_url": ""
  },
  {
    "id": "pimpinan-2",
    "nama_lengkap": "Ahmad Zaki Ramadhan",
    "jabatan": "Ketua Umum",
    "divisi_komisi": "Pimpinan Majelis Permusyawaratan Mahasiswa",
    "foto_url": ""
  },
  {
    "id": "pimpinan-3",
    "nama_lengkap": "Aisyah Putri Maharani",
    "jabatan": "Wakil Ketua II",
    "divisi_komisi": "Bidang Aspirasi, Humas & Kesekretariatan",
    "foto_url": ""
  }
]'::jsonb
WHERE pimpinan_beranda = '[]'::jsonb OR pimpinan_beranda IS NULL;

-- Isi default 4 Sorotan Instagram jika masih kosong
UPDATE beranda
SET instagram_highlights = '[
  {
    "id": "ig-1",
    "tag": "Sidang Paripurna",
    "caption": "Pengesahan Ketetapan & Agenda Legislasi KM UNAND",
    "foto_url": ""
  },
  {
    "id": "ig-2",
    "tag": "Serap Aspirasi",
    "caption": "Dialog Terbuka Bersama Perwakilan 15 Fakultas",
    "foto_url": ""
  },
  {
    "id": "ig-3",
    "tag": "Sekolah Legislatif",
    "caption": "Pelatihan Legal Drafting & Teknik Persidangan",
    "foto_url": ""
  },
  {
    "id": "ig-4",
    "tag": "Kajian Publik",
    "caption": "Rilis Sikap & Pengawasan Kebijakan Kampus",
    "foto_url": ""
  }
]'::jsonb
WHERE instagram_highlights = '[]'::jsonb OR instagram_highlights IS NULL;

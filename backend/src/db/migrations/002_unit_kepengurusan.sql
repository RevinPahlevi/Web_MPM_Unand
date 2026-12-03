-- Migrasi 002_unit_kepengurusan.sql (Anggota 2)
-- Daftar unit/struktur kepengurusan yang dapat dikelola admin (FR-ADM-05).
-- Struktur berbentuk pohon (maks. 3 tingkat): MPM -> DPM/DPF/Biro -> Komisi/Biro.

CREATE TABLE IF NOT EXISTS unit_kepengurusan (
  id SERIAL PRIMARY KEY,
  nama VARCHAR(150) NOT NULL,
  singkatan VARCHAR(60) NOT NULL DEFAULT '',
  keterangan VARCHAR(255) NOT NULL DEFAULT '',
  parent_id INTEGER REFERENCES unit_kepengurusan(id) ON DELETE RESTRICT,
  urutan INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_unit_kepengurusan_nama
  ON unit_kepengurusan (LOWER(nama));
CREATE INDEX IF NOT EXISTS idx_unit_kepengurusan_parent
  ON unit_kepengurusan (parent_id, urutan);

-- Struktur awal sesuai bagan "Part of MPM KM UNAND"
INSERT INTO unit_kepengurusan (nama, singkatan, keterangan, parent_id, urutan)
VALUES ('MPM KM UNAND', 'MPM KM UNAND',
        'Majelis Permusyawaratan Mahasiswa, lembaga tertinggi negara KM UNAND.', NULL, 1)
ON CONFLICT DO NOTHING;

INSERT INTO unit_kepengurusan (nama, singkatan, keterangan, parent_id, urutan)
SELECT v.nama, v.singkatan, v.keterangan, root.id, v.urutan
FROM (VALUES
  ('DPM KM UNAND', 'DPM KM UNAND', 'Dewan Perwakilan Mahasiswa: fungsi legislasi, anggaran, pengawasan, dan aspirasi.', 1),
  ('DPF KM UNAND', 'DPF KM UNAND', 'Dewan Perwakilan Fakultas: senator utusan setiap negara bagian (fakultas).', 2),
  ('Biro MPM', 'Biro MPM', 'Unit pendukung alat kelengkapan MPM KM UNAND.', 3)
) AS v(nama, singkatan, keterangan, urutan)
CROSS JOIN (SELECT id FROM unit_kepengurusan WHERE nama = 'MPM KM UNAND') AS root
ON CONFLICT DO NOTHING;

INSERT INTO unit_kepengurusan (nama, singkatan, keterangan, parent_id, urutan)
SELECT v.nama, v.singkatan, v.keterangan, p.id, v.urutan
FROM (VALUES
  ('Komisi 1 DPM KM UNAND', 'Komisi 1', '', 'DPM KM UNAND', 1),
  ('Komisi 2 DPM KM UNAND', 'Komisi 2', '', 'DPM KM UNAND', 2),
  ('Komisi 3 DPM KM UNAND', 'Komisi 3', '', 'DPM KM UNAND', 3),
  ('Komisi 1 DPF KM UNAND', 'Komisi 1', '', 'DPF KM UNAND', 1),
  ('Komisi 2 DPF KM UNAND', 'Komisi 2', '', 'DPF KM UNAND', 2),
  ('Biro URT', 'Biro URT', 'Biro Urusan Rumah Tangga.', 'Biro MPM', 1),
  ('Biro Infokom', 'Biro Infokom', 'Biro Informasi dan Komunikasi.', 'Biro MPM', 2)
) AS v(nama, singkatan, keterangan, parent_nama, urutan)
JOIN unit_kepengurusan p ON p.nama = v.parent_nama
ON CONFLICT DO NOTHING;

-- Relasi pengurus -> unit. Kolom divisi_komisi tetap disimpan (nama unit) sesuai entitas BRD.
ALTER TABLE kepengurusan
  ADD COLUMN IF NOT EXISTS unit_id INTEGER REFERENCES unit_kepengurusan(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_kepengurusan_unit_id ON kepengurusan (unit_id);

-- Hubungkan data pengurus lama berdasarkan nama unit
UPDATE kepengurusan k
SET unit_id = u.id
FROM unit_kepengurusan u
WHERE k.unit_id IS NULL
  AND LOWER(TRIM(k.divisi_komisi)) = LOWER(u.nama);

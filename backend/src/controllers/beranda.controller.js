import { query } from '../config/db.js';
import { deleteLocalFile } from '../middlewares/uploadMiddleware.js';
import { sanitizeString } from '../utils/sanitize.js';

const DEFAULT_PROKER_UNGGULAN = [
  {
    id: 'proker-1',
    nomor: '01',
    komisi: 'Badan Musyawarah & Legislasi',
    judul: 'Sidang Umum KM UNAND',
    deskripsi:
      'Forum permusyawaratan tertinggi mahasiswa Universitas Andalas untuk membahas ketetapan konstitusi, GBHK, serta laporan pertanggungjawaban lembaga eksekutif dan legislatif.',
    keterangan: 'Cakupan: 15 Fakultas & Seluruh UKM',
  },
  {
    id: 'proker-2',
    nomor: '02',
    komisi: 'Komisi I — Legislasi & Hukum',
    judul: 'Sekolah Legislatif Mahasiswa',
    deskripsi:
      'Program kaderisasi dan pelatihan perancangan peraturan mahasiswa (legal drafting), teknik persidangan, serta penguatan etika parlemen bagi delegasi fakultas.',
    keterangan: 'Cakupan: Delegasi DPMF & Mahasiswa Aktif',
  },
  {
    id: 'proker-3',
    nomor: '03',
    komisi: 'Komisi III — Aspirasi & Advokasi',
    judul: 'Serap Aspirasi & Dialog Publik',
    deskripsi:
      'Kanal tatap muka terbuka dan audiensi berkala bersama perwakilan fakultas untuk menghimpun keluhan akademik, fasilitas kampus, hingga advokasi ke pimpinan Rektorat.',
    keterangan: 'Cakupan: Sivitas Akademika UNAND',
  },
];

const SELECT_COLUMNS = `
  id,
  judul,
  deskripsi_mpm,
  visi,
  misi,
  gambar_utama,
  kontak,
  periode_aktif,
  proker_unggulan,
  instagram_handle,
  instagram_url,
  instagram_deskripsi,
  updated_at
`;

function normalizeProkerList(rawValue) {
  let parsed = rawValue;

  if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    if (!trimmed) return [];
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return null; // Menandakan JSON tidak valid
    }
  }

  if (!Array.isArray(parsed)) {
    return null;
  }

  return parsed
    .slice(0, 6)
    .map((item, idx) => ({
      id: sanitizeString(String(item?.id || `proker-${idx + 1}`)),
      nomor: String(idx + 1).padStart(2, '0'),
      komisi: sanitizeString(String(item?.komisi || '')),
      judul: sanitizeString(String(item?.judul || '')),
      deskripsi: sanitizeString(String(item?.deskripsi || '')),
      keterangan: sanitizeString(String(item?.keterangan || '')),
    }))
    .filter((item) => item.judul || item.deskripsi);
}

async function fetchLatestBeranda() {
  const { rows } = await query(
    `
    SELECT ${SELECT_COLUMNS}
    FROM beranda
    ORDER BY id ASC
    LIMIT 1
    `
  );
  return rows[0] || null;
}

export async function getPublicBeranda(_req, res, next) {
  try {
    const beranda = await fetchLatestBeranda();

    if (!beranda) {
      return res.status(404).json({
        status: 'error',
        message:
          'Data Beranda belum tersedia. Jalankan seeder atau isi melalui Web Admin.',
      });
    }

    return res.status(200).json({
      status: 'ok',
      data: beranda,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getAdminBeranda(_req, res, next) {
  try {
    const beranda = await fetchLatestBeranda();

    if (!beranda) {
      return res.status(200).json({
        status: 'ok',
        data: {
          id: null,
          judul: '',
          deskripsi_mpm: '',
          visi: '',
          misi: '',
          gambar_utama: '',
          kontak: '',
          periode_aktif: 'Periode 2025/2026',
          proker_unggulan: DEFAULT_PROKER_UNGGULAN,
          instagram_handle: '@mpmkmunand',
          instagram_url: 'https://www.instagram.com/mpmkmunand',
          instagram_deskripsi: '',
          updated_at: null,
        },
      });
    }

    return res.status(200).json({
      status: 'ok',
      data: beranda,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateAdminBeranda(req, res, next) {
  try {
    const {
      judul,
      deskripsi_mpm,
      visi,
      misi,
      kontak,
      periode_aktif,
      proker_unggulan,
      instagram_handle,
      instagram_url,
      instagram_deskripsi,
    } = req.body || {};

    const errors = [];
    if (!judul || !String(judul).trim()) {
      errors.push('Judul beranda wajib diisi.');
    } else if (String(judul).trim().length > 255) {
      errors.push('Judul beranda maksimal 255 karakter.');
    }
    if (!deskripsi_mpm || !String(deskripsi_mpm).trim()) {
      errors.push('Deskripsi MPM wajib diisi.');
    }
    if (!visi || !String(visi).trim()) {
      errors.push('Visi wajib diisi.');
    }
    if (!misi || !String(misi).trim()) {
      errors.push('Misi wajib diisi.');
    }
    if (!kontak || !String(kontak).trim()) {
      errors.push('Informasi kontak wajib diisi.');
    }

    let normalizedProker = undefined;
    if (proker_unggulan !== undefined) {
      normalizedProker = normalizeProkerList(proker_unggulan);
      if (normalizedProker === null) {
        errors.push('Format data program kerja unggulan tidak valid.');
      }
    }

    const cleanInstagramUrl = String(instagram_url || '').trim();
    if (
      cleanInstagramUrl &&
      !/^https?:\/\/.+/i.test(cleanInstagramUrl)
    ) {
      errors.push('URL Instagram harus diawali dengan https:// atau http://.');
    }

    if (errors.length > 0) {
      if (req.file?.publicUrl) {
        await deleteLocalFile(req.file.publicUrl);
      }
      return res.status(400).json({
        status: 'error',
        message: errors[0],
        errors,
      });
    }

    const existing = await fetchLatestBeranda();
    const newImageUrl = req.file?.publicUrl || null;

    const finalPeriode =
      String(periode_aktif || '').trim() ||
      existing?.periode_aktif ||
      'Periode 2025/2026';
    const finalProker =
      normalizedProker !== undefined
        ? normalizedProker
        : existing?.proker_unggulan || DEFAULT_PROKER_UNGGULAN;
    const finalIgHandle =
      String(instagram_handle || '').trim() ||
      existing?.instagram_handle ||
      '@mpmkmunand';
    const finalIgUrl =
      cleanInstagramUrl ||
      existing?.instagram_url ||
      'https://www.instagram.com/mpmkmunand';
    const finalIgDesc =
      String(instagram_deskripsi || '').trim() ||
      existing?.instagram_deskripsi ||
      'Ikuti dokumentasi sidang paripurna, dengar pendapat umum, kajian strategis, dan aktivitas legislatif MPM KM Universitas Andalas secara langsung melalui kanal Instagram resmi kami.';

    if (!existing) {
      const { rows } = await query(
        `
        INSERT INTO beranda (
          judul, deskripsi_mpm, visi, misi, gambar_utama, kontak,
          periode_aktif, proker_unggulan, instagram_handle, instagram_url, instagram_deskripsi,
          updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, NOW())
        RETURNING ${SELECT_COLUMNS}
        `,
        [
          String(judul).trim(),
          String(deskripsi_mpm).trim(),
          String(visi).trim(),
          String(misi).trim(),
          newImageUrl || '',
          String(kontak).trim(),
          finalPeriode,
          JSON.stringify(finalProker),
          finalIgHandle,
          finalIgUrl,
          finalIgDesc,
        ]
      );

      return res.status(200).json({
        status: 'ok',
        message: 'Data Beranda berhasil disimpan.',
        data: rows[0],
      });
    }

    const finalImageUrl = newImageUrl || existing.gambar_utama || '';

    const { rows } = await query(
      `
      UPDATE beranda
      SET judul = $1,
          deskripsi_mpm = $2,
          visi = $3,
          misi = $4,
          gambar_utama = $5,
          kontak = $6,
          periode_aktif = $7,
          proker_unggulan = $8::jsonb,
          instagram_handle = $9,
          instagram_url = $10,
          instagram_deskripsi = $11,
          updated_at = NOW()
      WHERE id = $12
      RETURNING ${SELECT_COLUMNS}
      `,
      [
        String(judul).trim(),
        String(deskripsi_mpm).trim(),
        String(visi).trim(),
        String(misi).trim(),
        finalImageUrl,
        String(kontak).trim(),
        finalPeriode,
        JSON.stringify(finalProker),
        finalIgHandle,
        finalIgUrl,
        finalIgDesc,
        existing.id,
      ]
    );

    // Hapus file gambar lama dari penyimpanan lokal jika diganti dengan unggahan baru
    if (
      newImageUrl &&
      existing.gambar_utama &&
      existing.gambar_utama !== newImageUrl
    ) {
      await deleteLocalFile(existing.gambar_utama);
    }

    return res.status(200).json({
      status: 'ok',
      message: 'Perubahan konten Beranda berhasil disimpan.',
      data: rows[0],
    });
  } catch (err) {
    if (req.file?.publicUrl) {
      await deleteLocalFile(req.file.publicUrl);
    }
    return next(err);
  }
}

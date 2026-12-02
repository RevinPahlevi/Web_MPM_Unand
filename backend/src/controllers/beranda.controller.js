import { query } from '../config/db.js';
import { deleteLocalFile } from '../middlewares/uploadMiddleware.js';

async function fetchLatestBeranda() {
  const { rows } = await query(
    `
    SELECT id, judul, deskripsi_mpm, visi, misi, gambar_utama, kontak, updated_at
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
    const { judul, deskripsi_mpm, visi, misi, kontak } = req.body || {};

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

    if (!existing) {
      const { rows } = await query(
        `
        INSERT INTO beranda (judul, deskripsi_mpm, visi, misi, gambar_utama, kontak, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, NOW())
        RETURNING id, judul, deskripsi_mpm, visi, misi, gambar_utama, kontak, updated_at
        `,
        [
          String(judul).trim(),
          String(deskripsi_mpm).trim(),
          String(visi).trim(),
          String(misi).trim(),
          newImageUrl || '',
          String(kontak).trim(),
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
          updated_at = NOW()
      WHERE id = $7
      RETURNING id, judul, deskripsi_mpm, visi, misi, gambar_utama, kontak, updated_at
      `,
      [
        String(judul).trim(),
        String(deskripsi_mpm).trim(),
        String(visi).trim(),
        String(misi).trim(),
        finalImageUrl,
        String(kontak).trim(),
        existing.id,
      ]
    );

    // Hapus file gambar lama dari penyimpanan lokal jika diganti dengan unggahan baru
    if (newImageUrl && existing.gambar_utama && existing.gambar_utama !== newImageUrl) {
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

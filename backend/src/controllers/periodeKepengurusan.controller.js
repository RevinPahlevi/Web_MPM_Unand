import { pool, query } from '../config/db.js';
import { deleteLocalFile } from '../middlewares/uploadMiddleware.js';

// Periode kepengurusan (rekap beberapa periode) — Anggota 2

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function fetchAll(client = { query }) {
  const { rows } = await client.query(
    `SELECT p.id, p.nama, p.tahun_mulai, p.tahun_selesai, p.keterangan, p.aktif,
            p.latar_bagan_url,
            COUNT(k.id)::int AS jumlah_pengurus
     FROM periode_kepengurusan p
     LEFT JOIN kepengurusan k ON k.periode_id = p.id
     GROUP BY p.id
     ORDER BY p.tahun_mulai DESC, p.id DESC`
  );
  return rows;
}

/** Periode aktif; bila tidak ada, periode terbaru. */
export async function resolveDefaultPeriodeId() {
  const { rows } = await query(
    `SELECT id FROM periode_kepengurusan
     ORDER BY aktif DESC, tahun_mulai DESC, id DESC
     LIMIT 1`
  );
  return rows[0]?.id || null;
}

function validate(body, all, selfId = null) {
  const errors = [];
  const nama = String(body?.nama ?? '').trim();
  const keterangan = String(body?.keterangan ?? '').trim();
  const tahunMulai = Number(body?.tahun_mulai);
  const rawSelesai = body?.tahun_selesai;
  const tahunSelesai =
    rawSelesai === undefined || rawSelesai === null || rawSelesai === '' ? null : Number(rawSelesai);
  const aktif = body?.aktif === true || body?.aktif === 'true';

  if (!nama) errors.push('Nama periode wajib diisi.');
  else if (nama.length > 60) errors.push('Nama periode maksimal 60 karakter.');
  else if (all.some((p) => p.id !== selfId && p.nama.toLowerCase() === nama.toLowerCase())) {
    errors.push(`Periode "${nama}" sudah ada.`);
  }
  if (!Number.isInteger(tahunMulai) || tahunMulai < 1990 || tahunMulai > 2100) {
    errors.push('Tahun mulai harus berupa angka 1990–2100.');
  }
  if (tahunSelesai !== null) {
    if (!Number.isInteger(tahunSelesai) || tahunSelesai < 1990 || tahunSelesai > 2100) {
      errors.push('Tahun selesai harus berupa angka 1990–2100.');
    } else if (Number.isInteger(tahunMulai) && tahunSelesai < tahunMulai) {
      errors.push('Tahun selesai tidak boleh lebih awal dari tahun mulai.');
    }
  }
  if (keterangan.length > 255) errors.push('Keterangan maksimal 255 karakter.');

  return {
    errors,
    values: { nama, keterangan, tahun_mulai: tahunMulai, tahun_selesai: tahunSelesai, aktif },
  };
}

export async function listPeriode(_req, res, next) {
  try {
    return res.status(200).json({ status: 'ok', data: await fetchAll() });
  } catch (err) {
    return next(err);
  }
}

async function save(req, res, next, id = null) {
  const client = await pool.connect();
  try {
    const all = await fetchAll(client);
    const existing = id ? all.find((p) => p.id === id) : null;
    if (id && !existing) {
      return res.status(404).json({ status: 'error', message: 'Periode tidak ditemukan.' });
    }

    const { errors, values } = validate(req.body, all, id);
    if (errors.length) {
      return res.status(400).json({ status: 'error', message: errors[0], errors });
    }

    await client.query('BEGIN');
    // Hanya satu periode aktif
    if (values.aktif) {
      await client.query('UPDATE periode_kepengurusan SET aktif = FALSE WHERE aktif AND id <> $1', [
        id || 0,
      ]);
    }

    let savedId = id;
    if (id) {
      await client.query(
        `UPDATE periode_kepengurusan
         SET nama = $1, tahun_mulai = $2, tahun_selesai = $3, keterangan = $4,
             aktif = $5, updated_at = NOW()
         WHERE id = $6`,
        [values.nama, values.tahun_mulai, values.tahun_selesai, values.keterangan, values.aktif, id]
      );
    } else {
      const { rows } = await client.query(
        `INSERT INTO periode_kepengurusan (nama, tahun_mulai, tahun_selesai, keterangan, aktif)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [values.nama, values.tahun_mulai, values.tahun_selesai, values.keterangan, values.aktif]
      );
      savedId = rows[0].id;
    }
    await client.query('COMMIT');

    const saved = (await fetchAll()).find((p) => p.id === savedId);
    return res.status(id ? 200 : 201).json({
      status: 'ok',
      message: id ? 'Perubahan periode berhasil disimpan.' : 'Periode berhasil ditambahkan.',
      data: saved,
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    if (err.code === '23505') {
      return res.status(409).json({ status: 'error', message: 'Nama periode sudah ada.' });
    }
    return next(err);
  } finally {
    client.release();
  }
}

export function createPeriode(req, res, next) {
  return save(req, res, next);
}

export function updatePeriode(req, res, next) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ status: 'error', message: 'ID tidak valid.' });
  return save(req, res, next, id);
}

export async function deletePeriode(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ status: 'error', message: 'ID tidak valid.' });

    const existing = (await fetchAll()).find((p) => p.id === id);
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Periode tidak ditemukan.' });
    }
    if (existing.jumlah_pengurus > 0) {
      return res.status(409).json({
        status: 'error',
        message: `Periode "${existing.nama}" masih memiliki ${existing.jumlah_pengurus} pengurus. Hapus pengurusnya terlebih dahulu.`,
      });
    }
    await query('DELETE FROM periode_kepengurusan WHERE id = $1', [id]);
    await deleteLocalFile(existing.latar_bagan_url);
    return res.status(200).json({ status: 'ok', message: 'Periode berhasil dihapus.' });
  } catch (err) {
    return next(err);
  }
}

/**
 * Mengganti atau menghapus foto latar bagan organisasi sebuah periode.
 * Multipart: field "foto" (gambar baru) atau "hapus_foto=true" (kembali ke bawaan).
 */
export async function updateLatarBagan(req, res, next) {
  const newUrl = req.file?.publicUrl || null;
  try {
    const id = parseId(req.params.id);
    if (!id) {
      if (newUrl) await deleteLocalFile(newUrl);
      return res.status(400).json({ status: 'error', message: 'ID tidak valid.' });
    }

    const { rows } = await query(
      'SELECT id, latar_bagan_url FROM periode_kepengurusan WHERE id = $1',
      [id]
    );
    const existing = rows[0];
    if (!existing) {
      if (newUrl) await deleteLocalFile(newUrl);
      return res.status(404).json({ status: 'error', message: 'Periode tidak ditemukan.' });
    }

    const hapus = req.body?.hapus_foto === 'true' || req.body?.hapus_foto === true;
    if (!newUrl && !hapus) {
      return res
        .status(400)
        .json({ status: 'error', message: 'Pilih foto latar yang akan diunggah.' });
    }

    const finalUrl = newUrl || '';
    await query(
      'UPDATE periode_kepengurusan SET latar_bagan_url = $1, updated_at = NOW() WHERE id = $2',
      [finalUrl, id]
    );
    if (existing.latar_bagan_url && existing.latar_bagan_url !== finalUrl) {
      await deleteLocalFile(existing.latar_bagan_url);
    }

    const saved = (await fetchAll()).find((p) => p.id === id);
    return res.status(200).json({
      status: 'ok',
      message: newUrl
        ? 'Foto latar bagan berhasil diperbarui.'
        : 'Foto latar bagan dikembalikan ke gambar bawaan.',
      data: saved,
    });
  } catch (err) {
    if (newUrl) await deleteLocalFile(newUrl);
    return next(err);
  }
}

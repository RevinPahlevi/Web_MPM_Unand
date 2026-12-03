import { query } from '../config/db.js';
import { deleteLocalFile } from '../middlewares/uploadMiddleware.js';

// FR-PUB-02 & FR-ADM-03 — Undang-Undang / Produk Hukum MPM KM UNAND (Anggota 2)

const BASE_SELECT = `
  SELECT u.id, u.judul, u.nomor_peraturan, u.tahun, u.deskripsi, u.file_url,
         u.created_at, u.kategori_id, k.nama AS kategori_nama
  FROM undang_undang u
  LEFT JOIN kategori_produk_hukum k ON k.id = u.kategori_id`;

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function validatePayload(body) {
  const { judul, nomor_peraturan, tahun, deskripsi, kategori_id } = body || {};
  const errors = [];

  const judulStr = String(judul ?? '').trim();
  const nomorStr = String(nomor_peraturan ?? '').trim();
  const deskripsiStr = String(deskripsi ?? '').trim();
  const tahunNum = Number(tahun);
  const kategoriId = parseId(kategori_id);

  if (!judulStr) errors.push('Judul wajib diisi.');
  else if (judulStr.length > 255) errors.push('Judul maksimal 255 karakter.');

  if (!nomorStr) errors.push('Nomor peraturan wajib diisi.');
  else if (nomorStr.length > 120) errors.push('Nomor peraturan maksimal 120 karakter.');

  if (!Number.isInteger(tahunNum) || tahunNum < 1950 || tahunNum > 2100) {
    errors.push('Tahun harus berupa angka antara 1950 dan 2100.');
  }

  if (!deskripsiStr) errors.push('Deskripsi wajib diisi.');

  if (!kategoriId) {
    errors.push('Kategori wajib dipilih.');
  } else {
    const { rows } = await query('SELECT 1 FROM kategori_produk_hukum WHERE id = $1', [kategoriId]);
    if (rows.length === 0) errors.push('Kategori tidak ditemukan. Muat ulang halaman.');
  }

  return {
    errors,
    values: {
      judul: judulStr,
      nomor_peraturan: nomorStr,
      tahun: tahunNum,
      deskripsi: deskripsiStr,
      kategori_id: kategoriId,
    },
  };
}

async function findById(id) {
  const { rows } = await query(`${BASE_SELECT} WHERE u.id = $1`, [id]);
  return rows[0] || null;
}

/**
 * GET daftar produk hukum dengan pencarian (q), filter tahun, dan filter kategori opsional.
 * Dipakai bersama oleh rute publik dan admin.
 */
export async function listUndangUndang(req, res, next) {
  try {
    const conditions = [];
    const params = [];

    const q = String(req.query.q ?? '').trim();
    if (q) {
      params.push(`%${q}%`);
      const p = `$${params.length}`;
      conditions.push(`(u.judul ILIKE ${p} OR u.nomor_peraturan ILIKE ${p} OR u.deskripsi ILIKE ${p})`);
    }

    const tahun = Number(req.query.tahun);
    if (req.query.tahun && Number.isInteger(tahun)) {
      params.push(tahun);
      conditions.push(`u.tahun = $${params.length}`);
    }

    const kategoriId = parseId(req.query.kategori);
    if (kategoriId) {
      params.push(kategoriId);
      conditions.push(`u.kategori_id = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    // Daftar tahun mengikuti kategori terpilih (bila ada)
    const tahunWhere = kategoriId ? 'WHERE kategori_id = $1' : '';
    const [{ rows }, { rows: tahunRows }] = await Promise.all([
      query(`${BASE_SELECT} ${where} ORDER BY u.tahun DESC, u.created_at DESC, u.id DESC`, params),
      query(
        `SELECT DISTINCT tahun FROM undang_undang ${tahunWhere} ORDER BY tahun DESC`,
        kategoriId ? [kategoriId] : []
      ),
    ]);

    return res.status(200).json({
      status: 'ok',
      data: rows,
      meta: {
        total: rows.length,
        tahunTersedia: tahunRows.map((r) => r.tahun),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getUndangUndangById(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ status: 'error', message: 'ID tidak valid.' });
    }

    const item = await findById(id);
    if (!item) {
      return res.status(404).json({ status: 'error', message: 'Dokumen tidak ditemukan.' });
    }

    return res.status(200).json({ status: 'ok', data: item });
  } catch (err) {
    return next(err);
  }
}

export async function createUndangUndang(req, res, next) {
  try {
    const { errors, values } = await validatePayload(req.body);
    if (!req.file?.publicUrl) {
      errors.push('Dokumen PDF wajib diunggah.');
    }

    if (errors.length > 0) {
      if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
      return res.status(400).json({ status: 'error', message: errors[0], errors });
    }

    const { rows } = await query(
      `INSERT INTO undang_undang (judul, nomor_peraturan, tahun, deskripsi, file_url, kategori_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [
        values.judul,
        values.nomor_peraturan,
        values.tahun,
        values.deskripsi,
        req.file.publicUrl,
        values.kategori_id,
      ]
    );

    return res.status(201).json({
      status: 'ok',
      message: 'Dokumen berhasil ditambahkan.',
      data: await findById(rows[0].id),
    });
  } catch (err) {
    if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
    return next(err);
  }
}

export async function updateUndangUndang(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
      return res.status(400).json({ status: 'error', message: 'ID tidak valid.' });
    }

    const existing = await findById(id);
    if (!existing) {
      if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
      return res.status(404).json({ status: 'error', message: 'Dokumen tidak ditemukan.' });
    }

    const { errors, values } = await validatePayload(req.body);
    if (errors.length > 0) {
      if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
      return res.status(400).json({ status: 'error', message: errors[0], errors });
    }

    const newFileUrl = req.file?.publicUrl || null;

    await query(
      `UPDATE undang_undang
       SET judul = $1, nomor_peraturan = $2, tahun = $3, deskripsi = $4,
           file_url = $5, kategori_id = $6
       WHERE id = $7`,
      [
        values.judul,
        values.nomor_peraturan,
        values.tahun,
        values.deskripsi,
        newFileUrl || existing.file_url,
        values.kategori_id,
        id,
      ]
    );

    if (newFileUrl && existing.file_url && existing.file_url !== newFileUrl) {
      await deleteLocalFile(existing.file_url);
    }

    return res.status(200).json({
      status: 'ok',
      message: 'Perubahan dokumen berhasil disimpan.',
      data: await findById(id),
    });
  } catch (err) {
    if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
    return next(err);
  }
}

export async function deleteUndangUndang(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ status: 'error', message: 'ID tidak valid.' });
    }

    const { rows } = await query(
      'DELETE FROM undang_undang WHERE id = $1 RETURNING file_url',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Dokumen tidak ditemukan.' });
    }

    await deleteLocalFile(rows[0].file_url);

    return res.status(200).json({ status: 'ok', message: 'Dokumen berhasil dihapus.' });
  } catch (err) {
    return next(err);
  }
}

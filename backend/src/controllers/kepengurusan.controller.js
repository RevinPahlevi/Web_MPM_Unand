import { query } from '../config/db.js';
import { deleteLocalFile } from '../middlewares/uploadMiddleware.js';
import { resolveDefaultPeriodeId } from './periodeKepengurusan.controller.js';

// FR-PUB-04 & FR-ADM-05 — Struktur Kepengurusan MPM KM UNAND (Anggota 2)

const SELECT_COLUMNS = 'id, nama_lengkap, jabatan, divisi_komisi, unit_id, periode_id, foto_url';

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * Validasi input pengurus. Unit dipilih dari tabel unit_kepengurusan (unit_id);
 * kolom divisi_komisi otomatis diisi nama unit tersebut.
 */
async function validatePayload(body) {
  const { nama_lengkap, jabatan, unit_id, periode_id } = body || {};
  const errors = [];

  const nama = String(nama_lengkap ?? '').trim();
  const jabatanStr = String(jabatan ?? '').trim();
  const unitId = parseId(unit_id);
  const periodeId = parseId(periode_id);

  if (!nama) errors.push('Nama lengkap wajib diisi.');
  else if (nama.length > 150) errors.push('Nama lengkap maksimal 150 karakter.');

  if (!jabatanStr) errors.push('Jabatan wajib diisi.');
  else if (jabatanStr.length > 150) errors.push('Jabatan maksimal 150 karakter.');

  let unitNama = '';
  if (!unitId) {
    errors.push('Unit/komisi wajib dipilih.');
  } else {
    const { rows } = await query('SELECT nama FROM unit_kepengurusan WHERE id = $1', [unitId]);
    if (rows.length === 0) errors.push('Unit/komisi tidak ditemukan. Muat ulang halaman.');
    else unitNama = rows[0].nama;
  }

  if (!periodeId) {
    errors.push('Periode kepengurusan wajib dipilih.');
  } else {
    const { rows } = await query('SELECT 1 FROM periode_kepengurusan WHERE id = $1', [periodeId]);
    if (rows.length === 0) errors.push('Periode tidak ditemukan. Muat ulang halaman.');
  }

  return {
    errors,
    values: {
      nama_lengkap: nama,
      jabatan: jabatanStr,
      unit_id: unitId,
      periode_id: periodeId,
      divisi_komisi: unitNama,
    },
  };
}

async function findById(id) {
  const { rows } = await query(
    `SELECT ${SELECT_COLUMNS} FROM kepengurusan WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

/**
 * GET pengurus satu periode (?periode=id). Tanpa parameter: periode aktif
 * (atau periode terbaru bila belum ada yang aktif).
 */
export async function listKepengurusan(req, res, next) {
  try {
    const periodeId = parseId(req.query.periode) || (await resolveDefaultPeriodeId());
    const { rows } = periodeId
      ? await query(
          `SELECT ${SELECT_COLUMNS} FROM kepengurusan
           WHERE periode_id = $1
           ORDER BY unit_id ASC NULLS LAST, id ASC`,
          [periodeId]
        )
      : { rows: [] };
    return res.status(200).json({ status: 'ok', data: rows, meta: { periode_id: periodeId } });
  } catch (err) {
    return next(err);
  }
}

export async function createKepengurusan(req, res, next) {
  try {
    const { errors, values } = await validatePayload(req.body);
    if (errors.length > 0) {
      if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
      return res.status(400).json({ status: 'error', message: errors[0], errors });
    }

    const { rows } = await query(
      `INSERT INTO kepengurusan (nama_lengkap, jabatan, divisi_komisi, unit_id, periode_id, foto_url)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${SELECT_COLUMNS}`,
      [
        values.nama_lengkap,
        values.jabatan,
        values.divisi_komisi,
        values.unit_id,
        values.periode_id,
        req.file?.publicUrl || '',
      ]
    );

    return res.status(201).json({
      status: 'ok',
      message: 'Data pengurus berhasil ditambahkan.',
      data: rows[0],
    });
  } catch (err) {
    if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
    return next(err);
  }
}

export async function updateKepengurusan(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
      return res.status(400).json({ status: 'error', message: 'ID tidak valid.' });
    }

    const existing = await findById(id);
    if (!existing) {
      if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
      return res.status(404).json({
        status: 'error',
        message: 'Data pengurus tidak ditemukan.',
      });
    }

    const { errors, values } = await validatePayload(req.body);
    if (errors.length > 0) {
      if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
      return res.status(400).json({ status: 'error', message: errors[0], errors });
    }

    const newFotoUrl = req.file?.publicUrl || null;
    const hapusFoto = String(req.body?.hapus_foto ?? '') === 'true';

    let finalFotoUrl = existing.foto_url || '';
    if (newFotoUrl) finalFotoUrl = newFotoUrl;
    else if (hapusFoto) finalFotoUrl = '';

    const { rows } = await query(
      `UPDATE kepengurusan
       SET nama_lengkap = $1, jabatan = $2, divisi_komisi = $3, unit_id = $4,
           periode_id = $5, foto_url = $6
       WHERE id = $7
       RETURNING ${SELECT_COLUMNS}`,
      [
        values.nama_lengkap,
        values.jabatan,
        values.divisi_komisi,
        values.unit_id,
        values.periode_id,
        finalFotoUrl,
        id,
      ]
    );

    if (existing.foto_url && existing.foto_url !== finalFotoUrl) {
      await deleteLocalFile(existing.foto_url);
    }

    return res.status(200).json({
      status: 'ok',
      message: 'Perubahan data pengurus berhasil disimpan.',
      data: rows[0],
    });
  } catch (err) {
    if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
    return next(err);
  }
}

export async function deleteKepengurusan(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ status: 'error', message: 'ID tidak valid.' });
    }

    const { rows } = await query(
      'DELETE FROM kepengurusan WHERE id = $1 RETURNING foto_url',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Data pengurus tidak ditemukan.',
      });
    }

    await deleteLocalFile(rows[0].foto_url);

    return res.status(200).json({
      status: 'ok',
      message: 'Data pengurus berhasil dihapus.',
    });
  } catch (err) {
    return next(err);
  }
}

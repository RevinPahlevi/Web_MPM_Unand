import { query } from '../config/db.js';
import { deleteLocalFile } from '../middlewares/uploadMiddleware.js';

// FR-PUB-02 & FR-ADM-03 — Undang-Undang / Produk Hukum MPM KM UNAND (Anggota 2)

// kategori_* = bentuk peraturan (UUD, UU, TAP MPM, Keputusan MPM)
// lingkup_*  = KM UNAND atau fakultas/negara bagian
const BASE_SELECT = `
  SELECT u.id, u.judul, u.nomor_peraturan, u.tahun, u.deskripsi, u.file_url,
         u.created_at, u.dicabut,
         u.kategori_id, k.nama AS kategori_nama,
         u.lingkup_id, l.nama AS lingkup_nama, l.singkatan AS lingkup_singkatan,
         l.jenis AS lingkup_jenis
  FROM undang_undang u
  LEFT JOIN kategori_produk_hukum k ON k.id = u.kategori_id
  LEFT JOIN lingkup_produk_hukum l ON l.id = u.lingkup_id`;

const parseBool = (v) => v === true || v === 'true' || v === '1' || v === 'on';

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function validatePayload(body) {
  const { judul, nomor_peraturan, tahun, deskripsi, kategori_id, lingkup_id, dicabut } = body || {};
  const errors = [];

  const judulStr = String(judul ?? '').trim();
  const nomorStr = String(nomor_peraturan ?? '').trim();
  const deskripsiStr = String(deskripsi ?? '').trim();
  const tahunNum = Number(tahun);
  const kategoriId = parseId(kategori_id);
  const lingkupId = parseId(lingkup_id);

  if (!judulStr) errors.push('Judul wajib diisi.');
  else if (judulStr.length > 255) errors.push('Judul maksimal 255 karakter.');

  if (!nomorStr) errors.push('Nomor peraturan wajib diisi.');
  else if (nomorStr.length > 120) errors.push('Nomor peraturan maksimal 120 karakter.');

  if (!Number.isInteger(tahunNum) || tahunNum < 1950 || tahunNum > 2100) {
    errors.push('Tahun harus berupa angka antara 1950 dan 2100.');
  }

  if (!deskripsiStr) errors.push('Deskripsi wajib diisi.');

  if (!kategoriId) {
    errors.push('Bentuk peraturan wajib dipilih.');
  } else {
    const { rows } = await query('SELECT 1 FROM kategori_produk_hukum WHERE id = $1', [kategoriId]);
    if (rows.length === 0) errors.push('Bentuk peraturan tidak ditemukan. Muat ulang halaman.');
  }

  if (!lingkupId) {
    errors.push('Lingkup (KM UNAND/fakultas) wajib dipilih.');
  } else {
    const { rows } = await query('SELECT 1 FROM lingkup_produk_hukum WHERE id = $1', [lingkupId]);
    if (rows.length === 0) errors.push('Lingkup tidak ditemukan. Muat ulang halaman.');
  }

  return {
    errors,
    values: {
      judul: judulStr,
      nomor_peraturan: nomorStr,
      tahun: tahunNum,
      deskripsi: deskripsiStr,
      kategori_id: kategoriId,
      lingkup_id: lingkupId,
      dicabut: parseBool(dicabut),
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

    // Filter yang juga membatasi pilihan tahun
    const scope = [];
    const scopeParams = [];
    const addScope = (sql, value) => {
      params.push(value);
      conditions.push(sql.replace('?', `$${params.length}`));
      scopeParams.push(value);
      scope.push(sql.replace('?', `$${scopeParams.length}`));
    };

    // ?bentuk= (alias lama: ?kategori=)
    const bentukId = parseId(req.query.bentuk ?? req.query.kategori);
    if (bentukId) addScope('u.kategori_id = ?', bentukId);

    const lingkupId = parseId(req.query.lingkup);
    if (lingkupId) addScope('u.lingkup_id = ?', lingkupId);

    // ?lingkup_jenis=universitas|fakultas
    const jenis = String(req.query.lingkup_jenis ?? '');
    if (['universitas', 'fakultas'].includes(jenis)) addScope('l.jenis = ?', jenis);

    // ?status=berlaku|dicabut (default: semua)
    const status = String(req.query.status ?? '');
    if (status === 'berlaku') addScope('u.dicabut = ?', false);
    if (status === 'dicabut') addScope('u.dicabut = ?', true);

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const tahunWhere = scope.length ? `WHERE ${scope.join(' AND ')}` : '';

    const [{ rows }, { rows: tahunRows }] = await Promise.all([
      query(
        `${BASE_SELECT} ${where}
         ORDER BY u.dicabut ASC, u.tahun DESC, u.created_at DESC, u.id DESC`,
        params
      ),
      query(
        `SELECT DISTINCT u.tahun FROM undang_undang u
         LEFT JOIN lingkup_produk_hukum l ON l.id = u.lingkup_id
         ${tahunWhere} ORDER BY u.tahun DESC`,
        scopeParams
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
      `INSERT INTO undang_undang
         (judul, nomor_peraturan, tahun, deskripsi, file_url, kategori_id, lingkup_id, dicabut)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        values.judul,
        values.nomor_peraturan,
        values.tahun,
        values.deskripsi,
        req.file.publicUrl,
        values.kategori_id,
        values.lingkup_id,
        values.dicabut,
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
           file_url = $5, kategori_id = $6, lingkup_id = $7, dicabut = $8
       WHERE id = $9`,
      [
        values.judul,
        values.nomor_peraturan,
        values.tahun,
        values.deskripsi,
        newFileUrl || existing.file_url,
        values.kategori_id,
        values.lingkup_id,
        values.dicabut,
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

/**
 * GET ringkasan jumlah dokumen per lingkup × bentuk × status, untuk tampilan folder.
 */
export async function ringkasanProdukHukum(_req, res, next) {
  try {
    const { rows } = await query(
      `SELECT lingkup_id, kategori_id, dicabut, COUNT(*)::int AS jumlah
       FROM undang_undang
       GROUP BY lingkup_id, kategori_id, dicabut`
    );
    return res.status(200).json({ status: 'ok', data: rows });
  } catch (err) {
    return next(err);
  }
}

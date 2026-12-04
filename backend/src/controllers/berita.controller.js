import { query } from '../config/db.js';
import { deleteLocalFile } from '../middlewares/uploadMiddleware.js';

// FR-PUB-03 & FR-ADM-04 — Modul Berita MPM KM UNAND (Anggota 3)

const SELECT_COLUMNS = 'id, judul, gambar_url, isi_berita, tanggal_publikasi';

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function findById(id) {
  const { rows } = await query(
    `SELECT ${SELECT_COLUMNS} FROM berita WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

export function validateBeritaPayload(body) {
  const { judul, isi_berita, tanggal_publikasi } = body || {};
  const errors = [];
  const fieldErrors = {};

  const judulStr = String(judul ?? '').trim();
  const isiStr = String(isi_berita ?? '').trim();
  const tanggalRaw = String(tanggal_publikasi ?? '').trim();

  if (!judulStr) {
    const msg = 'Judul berita wajib diisi.';
    errors.push(msg);
    fieldErrors.judul = msg;
  } else if (judulStr.length > 255) {
    const msg = 'Judul berita maksimal 255 karakter.';
    errors.push(msg);
    fieldErrors.judul = msg;
  }

  if (!isiStr) {
    const msg = 'Isi berita wajib diisi.';
    errors.push(msg);
    fieldErrors.isi_berita = msg;
  } else if (isiStr.length < 10) {
    const msg = 'Isi berita minimal 10 karakter.';
    errors.push(msg);
    fieldErrors.isi_berita = msg;
  }

  let tanggalIso = new Date().toISOString();
  if (tanggalRaw) {
    const parsedDate = new Date(tanggalRaw);
    if (Number.isNaN(parsedDate.getTime())) {
      const msg = 'Format tanggal publikasi tidak valid.';
      errors.push(msg);
      fieldErrors.tanggal_publikasi = msg;
    } else {
      tanggalIso = parsedDate.toISOString();
    }
  }

  return {
    errors,
    fieldErrors,
    values: {
      judul: judulStr,
      isi_berita: isiStr,
      tanggal_publikasi: tanggalIso,
    },
  };
}

/**
 * GET /api/public/berita & GET /api/admin/berita
 * Mengambil daftar berita terbaru beserta dukungan pencarian kata kunci (q)
 * dan filter tahun publikasi (tahun).
 */
export async function listPublicBerita(req, res, next) {
  try {
    const conditions = [];
    const params = [];

    const q = String(req.query.q ?? '').trim();
    if (q) {
      params.push(`%${q}%`);
      const p = `$${params.length}`;
      conditions.push(`(judul ILIKE ${p} OR isi_berita ILIKE ${p})`);
    }

    const tahunRaw = req.query.tahun;
    const tahun = Number(tahunRaw);
    if (tahunRaw !== undefined && tahunRaw !== '' && Number.isInteger(tahun)) {
      params.push(tahun);
      conditions.push(`EXTRACT(YEAR FROM tanggal_publikasi)::int = $${params.length}`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const limitRaw = Number(req.query.limit);
    const hasLimit = Number.isInteger(limitRaw) && limitRaw > 0 && limitRaw <= 50;
    const limitClause = hasLimit ? `LIMIT ${limitRaw}` : '';

    const [{ rows }, { rows: tahunRows }] = await Promise.all([
      query(
        `SELECT ${SELECT_COLUMNS}
         FROM berita
         ${where}
         ORDER BY tanggal_publikasi DESC, id DESC
         ${limitClause}`,
        params
      ),
      query(
        `SELECT DISTINCT EXTRACT(YEAR FROM tanggal_publikasi)::int AS tahun
         FROM berita
         ORDER BY tahun DESC`
      ),
    ]);

    return res.status(200).json({
      status: 'ok',
      data: rows,
      meta: {
        total: rows.length,
        tahunTersedia: tahunRows.map((r) => r.tahun).filter(Boolean),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export const listAdminBerita = listPublicBerita;

/**
 * GET /api/public/berita/:id & GET /api/admin/berita/:id
 * Mengambil detail lengkap satu berita berdasarkan ID.
 */
export async function getPublicBeritaById(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({
        status: 'error',
        message: 'ID berita tidak valid.',
      });
    }

    const item = await findById(id);
    if (!item) {
      return res.status(404).json({
        status: 'error',
        message: 'Berita yang Anda cari tidak ditemukan atau telah dihapus.',
      });
    }

    return res.status(200).json({
      status: 'ok',
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

export const getAdminBeritaById = getPublicBeritaById;

/**
 * POST /api/admin/berita
 * Menambahkan berita baru beserta unggahan gambar utama opsional.
 */
export async function createBerita(req, res, next) {
  try {
    const { errors, fieldErrors, values } = validateBeritaPayload(req.body);
    if (errors.length > 0) {
      if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
      return res.status(400).json({
        status: 'error',
        message: errors[0],
        errors,
        fieldErrors,
      });
    }

    const { rows } = await query(
      `INSERT INTO berita (judul, gambar_url, isi_berita, tanggal_publikasi)
       VALUES ($1, $2, $3, $4)
       RETURNING ${SELECT_COLUMNS}`,
      [
        values.judul,
        req.file?.publicUrl || '',
        values.isi_berita,
        values.tanggal_publikasi,
      ]
    );

    return res.status(201).json({
      status: 'ok',
      message: 'Berita baru berhasil dipublikasikan.',
      data: rows[0],
    });
  } catch (err) {
    if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
    return next(err);
  }
}

/**
 * PUT /api/admin/berita/:id
 * Memperbarui berita yang sudah ada, termasuk mengganti atau menghapus gambar utama.
 */
export async function updateBerita(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
      return res.status(400).json({
        status: 'error',
        message: 'ID berita tidak valid.',
      });
    }

    const existing = await findById(id);
    if (!existing) {
      if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
      return res.status(404).json({
        status: 'error',
        message: 'Data berita tidak ditemukan.',
      });
    }

    const { errors, fieldErrors, values } = validateBeritaPayload(req.body);
    if (errors.length > 0) {
      if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
      return res.status(400).json({
        status: 'error',
        message: errors[0],
        errors,
        fieldErrors,
      });
    }

    const newGambarUrl = req.file?.publicUrl || null;
    const hapusGambar = String(req.body?.hapus_gambar ?? '') === 'true';

    let finalGambarUrl = existing.gambar_url || '';
    if (newGambarUrl) {
      finalGambarUrl = newGambarUrl;
    } else if (hapusGambar) {
      finalGambarUrl = '';
    }

    const { rows } = await query(
      `UPDATE berita
       SET judul = $1, gambar_url = $2, isi_berita = $3, tanggal_publikasi = $4
       WHERE id = $5
       RETURNING ${SELECT_COLUMNS}`,
      [
        values.judul,
        finalGambarUrl,
        values.isi_berita,
        values.tanggal_publikasi,
        id,
      ]
    );

    if (existing.gambar_url && existing.gambar_url !== finalGambarUrl) {
      await deleteLocalFile(existing.gambar_url);
    }

    return res.status(200).json({
      status: 'ok',
      message: 'Perubahan berita berhasil disimpan.',
      data: rows[0],
    });
  } catch (err) {
    if (req.file?.publicUrl) await deleteLocalFile(req.file.publicUrl);
    return next(err);
  }
}

/**
 * DELETE /api/admin/berita/:id
 * Menghapus berita beserta file gambar lokal terkait.
 */
export async function deleteBerita(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({
        status: 'error',
        message: 'ID berita tidak valid.',
      });
    }

    const { rows } = await query(
      'DELETE FROM berita WHERE id = $1 RETURNING gambar_url',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Data berita tidak ditemukan.',
      });
    }

    await deleteLocalFile(rows[0].gambar_url);

    return res.status(200).json({
      status: 'ok',
      message: 'Berita berhasil dihapus.',
    });
  } catch (err) {
    return next(err);
  }
}

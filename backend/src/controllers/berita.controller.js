import { query } from '../config/db.js';

// FR-PUB-03 — Halaman Berita & Detail Berita MPM KM UNAND (Anggota 3 - Sisi Publik)

const SELECT_COLUMNS = 'id, judul, gambar_url, isi_berita, tanggal_publikasi';

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * GET /api/public/berita
 * Mengambil daftar berita publik terbaru beserta dukungan pencarian kata kunci (q)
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

/**
 * GET /api/public/berita/:id
 * Mengambil detail lengkap satu berita berdasarkan ID untuk halaman baca publik.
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

    const { rows } = await query(
      `SELECT ${SELECT_COLUMNS} FROM berita WHERE id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Berita yang Anda cari tidak ditemukan atau telah dihapus.',
      });
    }

    return res.status(200).json({
      status: 'ok',
      data: rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

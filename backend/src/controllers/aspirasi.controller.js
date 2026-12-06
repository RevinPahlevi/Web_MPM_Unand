import { pool, query } from '../config/db.js';

// FR-PUB-05 & FR-ADM-06 — Modul Aspirasi & Masukan Mahasiswa (Anggota 3)
// NFR-04 — Identitas & kontak pengirim hanya dapat diakses melalui Web Admin terautentikasi.
// Pada halaman publik, hanya aspirasi yang dipilih Admin (tampil_publik = TRUE) yang ditampilkan,
// dan HANYA memuat kolom (id, subjek, isi_aspirasi, created_at) tanpa nama/kontak/fakultas pengirim.

const SELECT_ASPIRASI_ADMIN =
  'id, nama_pengirim, fakultas, kontak, subjek, isi_aspirasi, tampil_publik, urutan_publik, created_at';

const SELECT_ASPIRASI_PUBLIK = 'id, subjek, isi_aspirasi, created_at';

export const DAFTAR_FAKULTAS_UNAND = [
  'Fakultas Hukum',
  'Fakultas Pertanian',
  'Fakultas Kedokteran',
  'Fakultas Matematika dan Ilmu Pengetahuan Alam',
  'Fakultas Ekonomi dan Bisnis',
  'Fakultas Peternakan',
  'Fakultas Ilmu Budaya',
  'Fakultas Ilmu Sosial dan Ilmu Politik',
  'Fakultas Teknik',
  'Fakultas Farmasi',
  'Fakultas Teknologi Pertanian',
  'Fakultas Kesehatan Masyarakat',
  'Fakultas Keperawatan',
  'Fakultas Kedokteran Gigi',
  'Fakultas Teknologi Informasi',
];

const FAKULTAS_SET = new Set(DAFTAR_FAKULTAS_UNAND);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_REGEX = /^\+?[0-9][0-9\s().-]{7,24}$/;

// Pembatas laju pengiriman per IP di memori untuk mencegah banjir spam otomatis
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 menit
const MAX_SUBMISSIONS_PER_WINDOW = 10;
const submissionBuckets = new Map();

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function isRateLimited(ipKey) {
  const now = Date.now();

  if (submissionBuckets.size > 500) {
    for (const [key, timestamps] of submissionBuckets.entries()) {
      const active = timestamps.filter((t) => now - t < RATE_WINDOW_MS);
      if (active.length === 0) submissionBuckets.delete(key);
      else submissionBuckets.set(key, active);
    }
  }

  const history = (submissionBuckets.get(ipKey) || []).filter(
    (t) => now - t < RATE_WINDOW_MS
  );

  if (history.length >= MAX_SUBMISSIONS_PER_WINDOW) {
    submissionBuckets.set(ipKey, history);
    return true;
  }

  history.push(now);
  submissionBuckets.set(ipKey, history);
  return false;
}

export function isValidKontak(value) {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (EMAIL_REGEX.test(trimmed)) return true;

  if (PHONE_CHARS_REGEX.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, '');
    return digits.length >= 8 && digits.length <= 15;
  }

  return false;
}

export function validateAspirasiPayload(body) {
  const { nama_pengirim, fakultas, kontak, subjek, isi_aspirasi } = body || {};
  const errors = [];
  const fieldErrors = {};

  const nama = String(nama_pengirim ?? '').trim();
  const fakultasStr = String(fakultas ?? '').trim();
  const kontakStr = String(kontak ?? '').trim();
  const subjekStr = String(subjek ?? '').trim();
  const isiStr = String(isi_aspirasi ?? '').trim();

  if (!nama) {
    const msg = 'Nama atau identitas pengirim wajib diisi.';
    errors.push(msg);
    fieldErrors.nama_pengirim = msg;
  } else if (nama.length < 2) {
    const msg = 'Nama atau identitas pengirim minimal 2 karakter.';
    errors.push(msg);
    fieldErrors.nama_pengirim = msg;
  } else if (nama.length > 150) {
    const msg = 'Nama atau identitas pengirim maksimal 150 karakter.';
    errors.push(msg);
    fieldErrors.nama_pengirim = msg;
  }

  if (!fakultasStr) {
    const msg = 'Fakultas asal wajib dipilih.';
    errors.push(msg);
    fieldErrors.fakultas = msg;
  } else if (!FAKULTAS_SET.has(fakultasStr)) {
    const msg = 'Pilihan fakultas tidak valid.';
    errors.push(msg);
    fieldErrors.fakultas = msg;
  }

  // Kontak bersifat opsional; validasi hanya dijalankan apabila diisi
  if (kontakStr) {
    if (kontakStr.length > 150) {
      const msg = 'Kontak pengirim maksimal 150 karakter.';
      errors.push(msg);
      fieldErrors.kontak = msg;
    } else if (!isValidKontak(kontakStr)) {
      const msg =
        'Format kontak tidak valid. Gunakan alamat email aktif atau nomor telepon/WhatsApp (8–15 digit), atau kosongkan.';
      errors.push(msg);
      fieldErrors.kontak = msg;
    }
  }

  if (!subjekStr) {
    const msg = 'Subjek atau topik aspirasi wajib dipilih.';
    errors.push(msg);
    fieldErrors.subjek = msg;
  } else if (subjekStr.length < 4) {
    const msg = 'Subjek atau topik aspirasi minimal 4 karakter.';
    errors.push(msg);
    fieldErrors.subjek = msg;
  } else if (subjekStr.length > 255) {
    const msg = 'Subjek atau topik aspirasi maksimal 255 karakter.';
    errors.push(msg);
    fieldErrors.subjek = msg;
  }

  if (!isiStr) {
    const msg = 'Isi aspirasi atau masukan wajib diisi.';
    errors.push(msg);
    fieldErrors.isi_aspirasi = msg;
  } else if (isiStr.length < 15) {
    const msg = 'Isi aspirasi minimal 15 karakter agar dapat ditelaah dengan jelas.';
    errors.push(msg);
    fieldErrors.isi_aspirasi = msg;
  } else if (isiStr.length > 5000) {
    const msg = 'Isi aspirasi maksimal 5.000 karakter.';
    errors.push(msg);
    fieldErrors.isi_aspirasi = msg;
  }

  return {
    errors,
    fieldErrors,
    values: {
      nama_pengirim: nama,
      fakultas: fakultasStr,
      kontak: kontakStr,
      subjek: subjekStr,
      isi_aspirasi: isiStr,
    },
  };
}

/**
 * GET /api/public/aspirasi
 * Mengambil daftar aspirasi yang telah dipilih & diatur oleh Admin (tampil_publik = TRUE).
 * Sesuai NFR-04 & permintaan pengguna: HANYA mengembalikan subjek, isi_aspirasi, dan created_at
 * (tanpa nama_pengirim, kontak, maupun fakultas).
 */
export async function listPublicCuratedAspirasi(_req, res, next) {
  try {
    const { rows } = await query(
      `SELECT ${SELECT_ASPIRASI_PUBLIK}
       FROM aspirasi
       WHERE tampil_publik = TRUE
       ORDER BY urutan_publik ASC, created_at DESC, id DESC`
    );

    return res.status(200).json({
      status: 'ok',
      data: rows,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/public/aspirasi
 * Menyimpan aspirasi/masukan mahasiswa ke database (secara bawaan tampil_publik = FALSE).
 */
export async function createPublicAspirasi(req, res, next) {
  try {
    const ipKey = req.ip || req.socket?.remoteAddress || 'unknown';
    if (isRateLimited(ipKey)) {
      return res.status(429).json({
        status: 'error',
        message:
          'Terlalu banyak pengiriman aspirasi dalam waktu singkat. Silakan tunggu beberapa menit lalu coba kembali.',
      });
    }

    const { errors, fieldErrors, values } = validateAspirasiPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: errors[0],
        errors,
        fieldErrors,
      });
    }

    const { rows } = await query(
      `INSERT INTO aspirasi (nama_pengirim, fakultas, kontak, subjek, isi_aspirasi)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, fakultas, subjek, created_at`,
      [
        values.nama_pengirim,
        values.fakultas,
        values.kontak,
        values.subjek,
        values.isi_aspirasi,
      ]
    );

    return res.status(201).json({
      status: 'ok',
      message:
        'Aspirasi dan masukan Anda telah berhasil diterima serta tercatat secara rahasia oleh MPM KM Universitas Andalas.',
      data: {
        id: rows[0].id,
        fakultas: rows[0].fakultas,
        subjek: rows[0].subjek,
        created_at: rows[0].created_at,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/admin/aspirasi (Terproteksi authMiddleware — NFR-04)
 * Mengambil seluruh daftar aspirasi masuk beserta status tampil_publik & urutan_publik.
 */
export async function listAdminAspirasi(req, res, next) {
  try {
    const conditions = [];
    const params = [];

    const q = String(req.query.q ?? '').trim();
    if (q) {
      params.push(`%${q}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(nama_pengirim ILIKE ${p} OR fakultas ILIKE ${p} OR kontak ILIKE ${p} OR subjek ILIKE ${p} OR isi_aspirasi ILIKE ${p})`
      );
    }

    const fakultasFilter = String(req.query.fakultas ?? '').trim();
    if (fakultasFilter) {
      params.push(fakultasFilter);
      conditions.push(`fakultas = $${params.length}`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [{ rows }, { rows: countRows }] = await Promise.all([
      query(
        `SELECT ${SELECT_ASPIRASI_ADMIN}
         FROM aspirasi
         ${where}
         ORDER BY created_at DESC, id DESC`,
        params
      ),
      query(
        `SELECT
           COUNT(*)::int AS total_semua,
           COUNT(*) FILTER (WHERE tampil_publik = TRUE)::int AS total_publik
         FROM aspirasi`
      ),
    ]);

    return res.status(200).json({
      status: 'ok',
      data: rows,
      meta: {
        total: rows.length,
        totalSemua: countRows[0]?.total_semua ?? rows.length,
        totalPublik: countRows[0]?.total_publik ?? 0,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/admin/aspirasi/:id (Terproteksi authMiddleware — NFR-04)
 */
export async function getAdminAspirasiById(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({
        status: 'error',
        message: 'ID aspirasi tidak valid.',
      });
    }

    const { rows } = await query(
      `SELECT ${SELECT_ASPIRASI_ADMIN} FROM aspirasi WHERE id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Data aspirasi tidak ditemukan.',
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

/**
 * PATCH /api/admin/aspirasi/:id/publik (Terproteksi authMiddleware & CSRF)
 * Mengaktifkan atau menonaktifkan tampilan aspirasi terpilih pada halaman publik.
 */
export async function updatePublikStatusAspirasi(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({
        status: 'error',
        message: 'ID aspirasi tidak valid.',
      });
    }

    if (typeof req.body?.tampil_publik !== 'boolean') {
      return res.status(400).json({
        status: 'error',
        message: 'Status tampil_publik harus berupa nilai boolean (true/false).',
      });
    }

    const tampilPublik = req.body.tampil_publik;

    const { rows: existingRows } = await query(
      'SELECT id, tampil_publik, urutan_publik FROM aspirasi WHERE id = $1',
      [id]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Data aspirasi tidak ditemukan.',
      });
    }

    let nextUrutan = 0;
    if (tampilPublik) {
      if (
        Number.isInteger(Number(req.body?.urutan_publik)) &&
        Number(req.body.urutan_publik) > 0
      ) {
        nextUrutan = Number(req.body.urutan_publik);
      } else if (existingRows[0].tampil_publik && existingRows[0].urutan_publik > 0) {
        nextUrutan = existingRows[0].urutan_publik;
      } else {
        const { rows: maxRows } = await query(
          'SELECT COALESCE(MAX(urutan_publik), 0)::int AS max_urutan FROM aspirasi WHERE tampil_publik = TRUE'
        );
        nextUrutan = (maxRows[0]?.max_urutan || 0) + 1;
      }
    }

    const { rows } = await query(
      `UPDATE aspirasi
       SET tampil_publik = $1, urutan_publik = $2
       WHERE id = $3
       RETURNING ${SELECT_ASPIRASI_ADMIN}`,
      [tampilPublik, nextUrutan, id]
    );

    return res.status(200).json({
      status: 'ok',
      message: tampilPublik
        ? 'Aspirasi berhasil ditampilkan ke Web Publik (tanpa identitas pengirim).'
        : 'Aspirasi telah disembunyikan dari Web Publik.',
      data: rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/admin/aspirasi/urutan-publik (Terproteksi authMiddleware & CSRF)
 * Mengatur urutan tampil aspirasi yang sedang dipublikasikan di Web Publik.
 */
export async function reorderPublikAspirasi(req, res, next) {
  const orderedIds = req.body?.orderedIds;
  if (
    !Array.isArray(orderedIds) ||
    orderedIds.length === 0 ||
    !orderedIds.every((val) => parseId(val) !== null)
  ) {
    return res.status(400).json({
      status: 'error',
      message: 'Daftar urutan ID aspirasi tidak valid.',
    });
  }

  const cleanIds = orderedIds.map((val) => Number(val));
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    for (let idx = 0; idx < cleanIds.length; idx += 1) {
      await client.query(
        'UPDATE aspirasi SET urutan_publik = $1 WHERE id = $2 AND tampil_publik = TRUE',
        [idx + 1, cleanIds[idx]]
      );
    }
    await client.query('COMMIT');

    return res.status(200).json({
      status: 'ok',
      message: 'Urutan tampilan aspirasi di Web Publik berhasil diperbarui.',
    });
  } catch (err) {
    await client.query('ROLLBACK');
    return next(err);
  } finally {
    client.release();
  }
}

/**
 * DELETE /api/admin/aspirasi/:id (Terproteksi authMiddleware & CSRF — NFR-04)
 */
export async function deleteAdminAspirasi(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({
        status: 'error',
        message: 'ID aspirasi tidak valid.',
      });
    }

    const { rows } = await query(
      'DELETE FROM aspirasi WHERE id = $1 RETURNING id',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Data aspirasi tidak ditemukan.',
      });
    }

    return res.status(200).json({
      status: 'ok',
      message: 'Data aspirasi berhasil dihapus.',
    });
  } catch (err) {
    return next(err);
  }
}

import { query } from '../config/db.js';

// FR-PUB-05 — Form Aspirasi & Masukan Mahasiswa (Anggota 3 - Sisi Publik)
// NFR-04 — Seluruh data aspirasi & identitas pengirim bersifat privat (write-only dari publik)
// dan tidak pernah diekspos pada endpoint publik mana pun.

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_REGEX = /^\+?[0-9][0-9\s().-]{7,24}$/;

// Pembatas laju pengiriman per IP di memori untuk mencegah banjir spam otomatis
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 menit
const MAX_SUBMISSIONS_PER_WINDOW = 10;
const submissionBuckets = new Map();

function isRateLimited(ipKey) {
  const now = Date.now();

  // Bersihkan entri kedaluwarsa secara berkala agar memori tetap ringan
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
  const { nama_pengirim, kontak, subjek, isi_aspirasi } = body || {};
  const errors = [];
  const fieldErrors = {};

  const nama = String(nama_pengirim ?? '').trim();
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

  if (!kontakStr) {
    const msg = 'Kontak pengirim (email atau nomor WhatsApp/telepon) wajib diisi.';
    errors.push(msg);
    fieldErrors.kontak = msg;
  } else if (kontakStr.length > 150) {
    const msg = 'Kontak pengirim maksimal 150 karakter.';
    errors.push(msg);
    fieldErrors.kontak = msg;
  } else if (!isValidKontak(kontakStr)) {
    const msg =
      'Format kontak tidak valid. Gunakan alamat email aktif atau nomor telepon/WhatsApp (8–15 digit).';
    errors.push(msg);
    fieldErrors.kontak = msg;
  }

  if (!subjekStr) {
    const msg = 'Subjek atau topik aspirasi wajib diisi.';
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
      kontak: kontakStr,
      subjek: subjekStr,
      isi_aspirasi: isiStr,
    },
  };
}

/**
 * POST /api/public/aspirasi
 * Menyimpan aspirasi/masukan mahasiswa ke database secara aman.
 * Sesuai NFR-04, respons konfirmasi tidak mengekspos data pengirim lain
 * maupun memantulkan identitas/kontak sensitif secara terbuka.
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
      `INSERT INTO aspirasi (nama_pengirim, kontak, subjek, isi_aspirasi)
       VALUES ($1, $2, $3, $4)
       RETURNING id, subjek, created_at`,
      [
        values.nama_pengirim,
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
        subjek: rows[0].subjek,
        created_at: rows[0].created_at,
      },
    });
  } catch (err) {
    return next(err);
  }
}

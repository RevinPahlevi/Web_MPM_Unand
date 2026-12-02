import crypto from 'node:crypto';
import env from '../config/env.js';
import { getCsrfCookieOptions } from '../utils/jwt.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function ensureCsrfCookie(req, res) {
  const existing = req.cookies?.[env.cookies.csrfName];
  if (existing && typeof existing === 'string' && existing.length >= 32) {
    return existing;
  }

  const token = generateCsrfToken();
  res.cookie(env.cookies.csrfName, token, getCsrfCookieOptions());
  return token;
}

/**
 * Proteksi CSRF menggunakan pola Double-Submit Cookie.
 * Berlaku untuk metode perubahan data (POST, PUT, PATCH, DELETE)
 * pada endpoint terproteksi cookie autentikasi.
 */
export function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  // Jika request memakai Authorization Bearer token (mis. API client pengujian lokal),
  // serangan CSRF lintas browser tidak berlaku karena header tidak dikirim otomatis.
  if (req.headers.authorization?.startsWith('Bearer ')) {
    return next();
  }

  const cookieToken = req.cookies?.[env.cookies.csrfName];
  const headerToken = req.get('X-CSRF-Token');

  if (!cookieToken || !headerToken) {
    return res.status(403).json({
      status: 'error',
      message:
        'Token keamanan CSRF tidak valid atau tidak ditemukan. Muat ulang halaman lalu coba kembali.',
    });
  }

  const cookieBuf = Buffer.from(String(cookieToken));
  const headerBuf = Buffer.from(String(headerToken));

  if (
    cookieBuf.length !== headerBuf.length ||
    !crypto.timingSafeEqual(cookieBuf, headerBuf)
  ) {
    return res.status(403).json({
      status: 'error',
      message:
        'Validasi CSRF gagal. Silakan muat ulang halaman lalu ulangi permintaan Anda.',
    });
  }

  return next();
}

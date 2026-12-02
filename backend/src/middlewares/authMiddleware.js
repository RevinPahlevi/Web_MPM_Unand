import env from '../config/env.js';
import { query } from '../config/db.js';
import { verifyAuthToken } from '../utils/jwt.js';

/**
 * Middleware proteksi rute Admin (FR-ADM-01 & NFR-03).
 * Siap dipakai langsung oleh Anggota 2 dan Anggota 3 pada seluruh endpoint /api/admin/*.
 */
export async function authMiddleware(req, res, next) {
  try {
    const cookieToken = req.cookies?.[env.cookies.authName];
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : null;

    const token = cookieToken || bearerToken;

    if (!token) {
      return res.status(401).json({
        status: 'error',
        message: 'Akses ditolak. Silakan login terlebih dahulu sebagai admin.',
      });
    }

    const decoded = verifyAuthToken(token);

    const { rows } = await query(
      'SELECT id, username, nama FROM admin WHERE id = $1 LIMIT 1',
      [decoded.sub]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        status: 'error',
        message: 'Sesi tidak valid. Akun admin tidak ditemukan.',
      });
    }

    req.admin = rows[0];
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: 'error',
        message: 'Sesi login Anda telah berakhir. Silakan login kembali.',
      });
    }

    return res.status(401).json({
      status: 'error',
      message: 'Token autentikasi tidak valid. Silakan login kembali.',
    });
  }
}

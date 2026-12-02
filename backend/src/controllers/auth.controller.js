import env from '../config/env.js';
import { query } from '../config/db.js';
import { verifyPassword } from '../utils/password.js';
import { getAuthCookieOptions, signAuthToken } from '../utils/jwt.js';
import { ensureCsrfCookie } from '../middlewares/csrfMiddleware.js';

export function getCsrfToken(req, res) {
  const csrfToken = ensureCsrfCookie(req, res);
  return res.status(200).json({
    status: 'ok',
    data: { csrfToken },
  });
}

export async function login(req, res, next) {
  try {
    const username =
      typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';
    const rememberMe = Boolean(req.body?.rememberMe);

    if (!username || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Username/email dan kata sandi wajib diisi.',
      });
    }

    const { rows } = await query(
      `
      SELECT id, username, password_hash, nama
      FROM admin
      WHERE LOWER(username) = LOWER($1)
      LIMIT 1
      `,
      [username]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        status: 'error',
        message: 'Username/email atau kata sandi tidak sesuai.',
      });
    }

    const admin = rows[0];
    const isPasswordValid = await verifyPassword(password, admin.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        status: 'error',
        message: 'Username/email atau kata sandi tidak sesuai.',
      });
    }

    const token = signAuthToken(
      { sub: admin.id, username: admin.username },
      { rememberMe }
    );

    res.cookie(env.cookies.authName, token, getAuthCookieOptions({ rememberMe }));
    const csrfToken = ensureCsrfCookie(req, res);

    return res.status(200).json({
      status: 'ok',
      message: 'Login berhasil. Selamat datang di Web Admin MPM KM UNAND.',
      data: {
        admin: {
          id: admin.id,
          username: admin.username,
          nama: admin.nama,
        },
        csrfToken,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export function logout(req, res) {
  res.clearCookie(env.cookies.authName, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
  });

  return res.status(200).json({
    status: 'ok',
    message: 'Anda telah berhasil keluar dari Web Admin.',
  });
}

export function me(req, res) {
  const csrfToken = ensureCsrfCookie(req, res);

  return res.status(200).json({
    status: 'ok',
    data: {
      admin: req.admin,
      csrfToken,
    },
  });
}

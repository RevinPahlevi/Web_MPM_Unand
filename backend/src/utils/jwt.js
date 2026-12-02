import jwt from 'jsonwebtoken';
import env from '../config/env.js';

export function signAuthToken(payload, { rememberMe = false } = {}) {
  return jwt.sign(payload, env.jwt.secret, {
    expiresIn: rememberMe ? env.jwt.rememberExpiresIn : env.jwt.expiresIn,
  });
}

export function verifyAuthToken(token) {
  return jwt.verify(token, env.jwt.secret);
}

export function getAuthCookieOptions({ rememberMe = false } = {}) {
  const maxAgeMs = rememberMe
    ? 30 * 24 * 60 * 60 * 1000
    : 24 * 60 * 60 * 1000;

  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeMs,
  };
}

export function getCsrfCookieOptions() {
  return {
    httpOnly: false,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  };
}

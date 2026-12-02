import { sanitizeValue } from '../utils/sanitize.js';

/**
 * Middleware global anti-XSS untuk mensanitasi req.body dan req.query
 * pada seluruh endpoint (dapat langsung dimanfaatkan Anggota 1, 2, dan 3).
 */
export function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }

  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }

  next();
}

const SKIP_SANITIZE_KEYS = new Set([
  'password',
  'password_hash',
  'currentPassword',
  'newPassword',
  'confirmPassword',
]);

/**
 * Membersihkan potensi muatan XSS dari input teks sambil mempertahankan
 * karakter teks biasa, tanda baca, dan baris baru (newline).
 */
export function sanitizeString(value) {
  if (typeof value !== 'string') return value;

  return value
    // Hapus blok <script>...</script> dan <style>...</style>
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    // Hapus tag HTML lain (<iframe>, <img onerror=...>, <svg>, dll.)
    .replace(/<\/?[a-z][^>]*>/gi, '')
    // Hapus protokol berbahaya javascript: / vbscript:
    .replace(/\b(?:javascript|vbscript)\s*:/gi, '')
    // Hapus karakter null byte
    .replace(/\0/g, '')
    .trim();
}

export function sanitizeValue(value, key = '') {
  if (SKIP_SANITIZE_KEYS.has(key)) {
    return value;
  }

  if (typeof value === 'string') {
    return sanitizeString(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item));
  }

  if (value && typeof value === 'object') {
    const sanitized = {};
    for (const [k, v] of Object.entries(value)) {
      sanitized[k] = sanitizeValue(v, k);
    }
    return sanitized;
  }

  return value;
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    status: 'error',
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
}

export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || 500;

  if (statusCode >= 500) {
    console.error('[API Error]', err);
  }

  res.status(statusCode).json({
    status: 'error',
    message:
      statusCode >= 500
        ? 'Terjadi kesalahan internal pada server. Silakan coba beberapa saat lagi.'
        : err.message || 'Permintaan tidak valid.',
  });
}

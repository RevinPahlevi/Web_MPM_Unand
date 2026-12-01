import app from './app.js';
import env from './config/env.js';
import { checkDatabaseConnection, pool } from './config/db.js';

const server = app.listen(env.port, async () => {
  console.log(`[API] Server berjalan di http://localhost:${env.port}`);

  try {
    const db = await checkDatabaseConnection();
    console.log(`[PostgreSQL] Terhubung ke database "${db.database}"`);
  } catch (err) {
    console.warn(
      `[PostgreSQL] Belum terhubung (${err.message}). Periksa backend/.env dan pastikan database sudah dibuat.`
    );
  }
});

async function shutdown(signal) {
  console.log(`\n[API] Menerima ${signal}, menutup server...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

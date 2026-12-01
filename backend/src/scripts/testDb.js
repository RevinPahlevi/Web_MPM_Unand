import { checkDatabaseConnection, pool } from '../config/db.js';

try {
  const info = await checkDatabaseConnection();
  console.log('Koneksi PostgreSQL berhasil:', info);
} catch (err) {
  console.error('Koneksi PostgreSQL gagal:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}

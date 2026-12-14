import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  pg: {
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT) || 5432,
    database: process.env.PGDATABASE || 'web_mpm_unand',
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || '',
  },
  jwt: {
    secret:
      process.env.JWT_SECRET ||
      'dev_fallback_secret_mpm_unand_please_set_in_env_file',
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    rememberExpiresIn: process.env.JWT_REMEMBER_EXPIRES_IN || '30d',
  },
  cookies: {
    authName: process.env.COOKIE_NAME || 'mpm_admin_token',
    csrfName: process.env.CSRF_COOKIE_NAME || 'mpm_csrf_token',
  },
  upload: {
    maxImageMB: Number(process.env.UPLOAD_MAX_IMAGE_MB) || 5,
    maxPdfMB: Number(process.env.UPLOAD_MAX_PDF_MB) || 10,
    rootDir: path.resolve(__dirname, '../../uploads'),
  },
  seed: {
    adminUsername: process.env.SEED_ADMIN_USERNAME || 'admin@mpm.unand.ac.id',
    adminPassword: process.env.SEED_ADMIN_PASSWORD || 'AdminMPM2025!',
    adminNama: process.env.SEED_ADMIN_NAMA || 'Admin MPM KM UNAND',
  },
};

if (env.isProduction) {
  const secret = process.env.JWT_SECRET || '';
  if (secret.length < 32 || secret.startsWith('GANTI') || secret.startsWith('ganti_')) {
    throw new Error(
      'JWT_SECRET wajib diisi string acak minimal 32 karakter di backend/.env saat NODE_ENV=production.'
    );
  }
}

export default env;

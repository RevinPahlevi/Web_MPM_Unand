import pg from 'pg';
import env from './env.js';

const { Pool } = pg;

const poolConfig = env.databaseUrl
  ? { connectionString: env.databaseUrl }
  : {
      host: env.pg.host,
      port: env.pg.port,
      database: env.pg.database,
      user: env.pg.user,
      password: env.pg.password,
    };

export const pool = new Pool({
  ...poolConfig,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('[PostgreSQL] Unexpected idle client error:', err.message);
});

export function query(text, params) {
  return pool.query(text, params);
}

export async function checkDatabaseConnection() {
  const result = await pool.query(
    'SELECT current_database() AS database, NOW() AS server_time'
  );
  return result.rows[0];
}

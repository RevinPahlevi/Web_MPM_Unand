import { Router } from 'express';
import { checkDatabaseConnection } from '../config/db.js';

const router = Router();

router.get('/', async (_req, res) => {
  const payload = {
    status: 'ok',
    service: 'web-mpm-unand-api',
    timestamp: new Date().toISOString(),
    database: {
      status: 'disconnected',
    },
  };

  try {
    const dbInfo = await checkDatabaseConnection();
    payload.database = {
      status: 'connected',
      name: dbInfo.database,
      serverTime: dbInfo.server_time,
    };
    return res.status(200).json(payload);
  } catch (error) {
    payload.database = {
      status: 'disconnected',
      error: error.message,
    };
    return res.status(200).json(payload);
  }
});

export default router;

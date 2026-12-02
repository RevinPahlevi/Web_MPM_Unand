import { Router } from 'express';
import {
  getCsrfToken,
  login,
  logout,
  me,
} from '../controllers/auth.controller.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { csrfProtection } from '../middlewares/csrfMiddleware.js';

const router = Router();

router.get('/csrf-token', getCsrfToken);
router.post('/login', login);
router.post('/logout', csrfProtection, logout);
router.get('/me', authMiddleware, me);

export default router;

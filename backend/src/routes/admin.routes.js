import { Router } from 'express';
import {
  getAdminBeranda,
  updateAdminBeranda,
} from '../controllers/beranda.controller.js';
import adminAccountRoutes from './adminAccount.routes.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { csrfProtection } from '../middlewares/csrfMiddleware.js';
import { sanitizeRequest } from '../middlewares/sanitizeMiddleware.js';
import { uploadImage } from '../middlewares/uploadMiddleware.js';

const router = Router();

// Seluruh endpoint di bawah /api/admin/* otomatis terproteksi login & CSRF
router.use(authMiddleware);
router.use(csrfProtection);

// FR-ADM-02 — Kelola Beranda (Anggota 1)
router.get('/beranda', getAdminBeranda);
router.put(
  '/beranda',
  uploadImage('gambar_utama'),
  sanitizeRequest,
  updateAdminBeranda
);

// Pengelolaan Akun & Profil Admin
router.use('/akun', adminAccountRoutes);

// Slot rute admin untuk kolaborasi tim:
// - Anggota 2: /undang-undang (uploadPdf), /kepengurusan (uploadImage)
// - Anggota 3: /berita (uploadImage), /aspirasi

export default router;

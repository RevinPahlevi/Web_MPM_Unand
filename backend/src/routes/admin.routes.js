import { Router } from 'express';
import {
  getAdminBeranda,
  updateAdminBeranda,
} from '../controllers/beranda.controller.js';
import {
  createUndangUndang,
  deleteUndangUndang,
  getUndangUndangById,
  listUndangUndang,
  updateUndangUndang,
} from '../controllers/undangUndang.controller.js';
import {
  createKepengurusan,
  deleteKepengurusan,
  listKepengurusan,
  updateKepengurusan,
} from '../controllers/kepengurusan.controller.js';
import {
  createKategori,
  deleteKategori,
  listKategori,
  updateKategori,
} from '../controllers/kategoriProdukHukum.controller.js';
import {
  createUnit,
  deleteUnit,
  listUnits,
  updateUnit,
} from '../controllers/unitKepengurusan.controller.js';
import {
  createBerita,
  deleteBerita,
  getAdminBeritaById,
  listAdminBerita,
  updateBerita,
} from '../controllers/berita.controller.js';
import {
  deleteAdminAspirasi,
  getAdminAspirasiById,
  listAdminAspirasi,
} from '../controllers/aspirasi.controller.js';
import adminAccountRoutes from './adminAccount.routes.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { csrfProtection } from '../middlewares/csrfMiddleware.js';
import { sanitizeRequest } from '../middlewares/sanitizeMiddleware.js';
import { uploadImage, uploadPdf } from '../middlewares/uploadMiddleware.js';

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

// FR-ADM-03 — Kelola Undang-Undang (Anggota 2)
router.get('/undang-undang', listUndangUndang);
router.get('/undang-undang/:id', getUndangUndangById);
router.post('/undang-undang', uploadPdf('file'), sanitizeRequest, createUndangUndang);
router.put('/undang-undang/:id', uploadPdf('file'), sanitizeRequest, updateUndangUndang);
router.delete('/undang-undang/:id', deleteUndangUndang);

// Kategori produk hukum (Anggota 2)
router.get('/kategori-produk-hukum', listKategori);
router.post('/kategori-produk-hukum', createKategori);
router.put('/kategori-produk-hukum/:id', updateKategori);
router.delete('/kategori-produk-hukum/:id', deleteKategori);

// FR-ADM-05 — Kelola Kepengurusan (Anggota 2)
router.get('/kepengurusan', listKepengurusan);
router.post('/kepengurusan', uploadImage('foto'), sanitizeRequest, createKepengurusan);
router.put('/kepengurusan/:id', uploadImage('foto'), sanitizeRequest, updateKepengurusan);
router.delete('/kepengurusan/:id', deleteKepengurusan);

// FR-ADM-05 — Kelola Unit/Struktur Kepengurusan (Anggota 2)
router.get('/unit-kepengurusan', listUnits);
router.post('/unit-kepengurusan', createUnit);
router.put('/unit-kepengurusan/:id', updateUnit);
router.delete('/unit-kepengurusan/:id', deleteUnit);

// FR-ADM-04 — Kelola Berita (Anggota 3)
router.get('/berita', listAdminBerita);
router.get('/berita/:id', getAdminBeritaById);
router.post('/berita', uploadImage('gambar'), sanitizeRequest, createBerita);
router.put('/berita/:id', uploadImage('gambar'), sanitizeRequest, updateBerita);
router.delete('/berita/:id', deleteBerita);

// FR-ADM-06 — Kelola Aspirasi & Masukan (Anggota 3 — Terproteksi NFR-04)
router.get('/aspirasi', listAdminAspirasi);
router.get('/aspirasi/:id', getAdminAspirasiById);
router.delete('/aspirasi/:id', deleteAdminAspirasi);

export default router;

import { Router } from 'express';
import {
  getAdminBeranda,
  previewInstagramPost,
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
  bentukController,
  lingkupController,
} from '../controllers/kategoriProdukHukum.controller.js';
import {
  createPeriode,
  deletePeriode,
  listPeriode,
  updateLatarBagan,
  updatePeriode,
} from '../controllers/periodeKepengurusan.controller.js';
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
  reorderPublikAspirasi,
  updatePublikStatusAspirasi,
} from '../controllers/aspirasi.controller.js';
import adminAccountRoutes from './adminAccount.routes.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { csrfProtection } from '../middlewares/csrfMiddleware.js';
import { sanitizeRequest } from '../middlewares/sanitizeMiddleware.js';
import {
  uploadImage,
  uploadImageFields,
  uploadPdf,
} from '../middlewares/uploadMiddleware.js';

const router = Router();

// Seluruh endpoint di bawah /api/admin/* otomatis terproteksi login & CSRF
router.use(authMiddleware);
router.use(csrfProtection);

// FR-ADM-02 — Kelola Beranda (Anggota 1)
const BERANDA_IMAGE_FIELDS = [
  { name: 'gambar_utama', maxCount: 1 },
  { name: 'logo_mpm', maxCount: 1 },
  { name: 'logo_kabinet', maxCount: 1 },
  { name: 'ig_photo_0', maxCount: 1 },
  { name: 'ig_photo_1', maxCount: 1 },
  { name: 'ig_photo_2', maxCount: 1 },
  { name: 'ig_photo_3', maxCount: 1 },
];

router.get('/beranda', getAdminBeranda);
router.post('/beranda/instagram-preview', sanitizeRequest, previewInstagramPost);
router.put(
  '/beranda',
  uploadImageFields(BERANDA_IMAGE_FIELDS),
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

// Bentuk peraturan produk hukum: UUD, UU, TAP MPM, Keputusan MPM (Anggota 2)
router.get('/kategori-produk-hukum', bentukController.list);
router.post('/kategori-produk-hukum', bentukController.create);
router.put('/kategori-produk-hukum/:id', bentukController.update);
router.delete('/kategori-produk-hukum/:id', bentukController.remove);

// Lingkup produk hukum: KM UNAND & fakultas (Anggota 2)
router.get('/lingkup-produk-hukum', lingkupController.list);
router.post('/lingkup-produk-hukum', lingkupController.create);
router.put('/lingkup-produk-hukum/:id', lingkupController.update);
router.delete('/lingkup-produk-hukum/:id', lingkupController.remove);

// Periode kepengurusan (Anggota 2)
router.get('/periode-kepengurusan', listPeriode);
router.post('/periode-kepengurusan', createPeriode);
router.put('/periode-kepengurusan/:id', updatePeriode);
router.delete('/periode-kepengurusan/:id', deletePeriode);
router.put(
  '/periode-kepengurusan/:id/latar-bagan',
  uploadImage('foto'),
  sanitizeRequest,
  updateLatarBagan
);

// FR-ADM-05 — Kelola Kepengurusan (Anggota 2)
router.get('/kepengurusan', listKepengurusan);
router.post('/kepengurusan', uploadImage('foto'), sanitizeRequest, createKepengurusan);
router.put('/kepengurusan/:id', uploadImage('foto'), sanitizeRequest, updateKepengurusan);
router.delete('/kepengurusan/:id', deleteKepengurusan);

// FR-ADM-05 — Kelola Unit/Struktur Kepengurusan (Anggota 2)
router.get('/unit-kepengurusan', listUnits);
router.post('/unit-kepengurusan', uploadImage('foto'), sanitizeRequest, createUnit);
router.put('/unit-kepengurusan/:id', uploadImage('foto'), sanitizeRequest, updateUnit);
router.delete('/unit-kepengurusan/:id', deleteUnit);

// FR-ADM-04 — Kelola Berita (Anggota 3)
router.get('/berita', listAdminBerita);
router.get('/berita/:id', getAdminBeritaById);
router.post('/berita', uploadImage('gambar'), sanitizeRequest, createBerita);
router.put('/berita/:id', uploadImage('gambar'), sanitizeRequest, updateBerita);
router.delete('/berita/:id', deleteBerita);

// FR-ADM-06 — Kelola Aspirasi & Masukan (Anggota 3 — Terproteksi NFR-04)
router.get('/aspirasi', listAdminAspirasi);
router.put('/aspirasi/urutan-publik', reorderPublikAspirasi);
router.get('/aspirasi/:id', getAdminAspirasiById);
router.patch('/aspirasi/:id/publik', updatePublikStatusAspirasi);
router.delete('/aspirasi/:id', deleteAdminAspirasi);

export default router;

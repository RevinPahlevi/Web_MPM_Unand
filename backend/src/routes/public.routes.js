import { Router } from 'express';
import { getPublicBeranda } from '../controllers/beranda.controller.js';
import {
  getUndangUndangById,
  listUndangUndang,
  ringkasanProdukHukum,
} from '../controllers/undangUndang.controller.js';
import { listKepengurusan } from '../controllers/kepengurusan.controller.js';
import {
  bentukController,
  lingkupController,
} from '../controllers/kategoriProdukHukum.controller.js';
import { listPeriode } from '../controllers/periodeKepengurusan.controller.js';
import { listUnits } from '../controllers/unitKepengurusan.controller.js';
import {
  getPublicBeritaById,
  listPublicBerita,
} from '../controllers/berita.controller.js';
import {
  createPublicAspirasi,
  listPublicCuratedAspirasi,
} from '../controllers/aspirasi.controller.js';

const router = Router();

// FR-PUB-01 — Beranda (Anggota 1)
router.get('/beranda', getPublicBeranda);

// FR-PUB-02 — Undang-Undang (Anggota 2)
router.get('/undang-undang', listUndangUndang);
router.get('/undang-undang/:id', getUndangUndangById);
router.get('/kategori-produk-hukum', bentukController.list);
router.get('/lingkup-produk-hukum', lingkupController.list);
router.get('/produk-hukum/ringkasan', ringkasanProdukHukum);

// FR-PUB-03 — Berita & Detail Berita (Anggota 3)
router.get('/berita', listPublicBerita);
router.get('/berita/:id', getPublicBeritaById);

// FR-PUB-04 — Kepengurusan (Anggota 2)
router.get('/kepengurusan', listKepengurusan);
router.get('/unit-kepengurusan', listUnits);
router.get('/periode-kepengurusan', listPeriode);

// FR-PUB-05 — Form & Daftar Aspirasi Terpilih (Anggota 3)
// NFR-04: GET /aspirasi hanya mengembalikan aspirasi yang dipilih Admin (tampil_publik = TRUE)
// dan hanya berisi (id, subjek, isi_aspirasi, created_at) tanpa nama/kontak/fakultas pengirim.
router.get('/aspirasi', listPublicCuratedAspirasi);
router.post('/aspirasi', createPublicAspirasi);

export default router;

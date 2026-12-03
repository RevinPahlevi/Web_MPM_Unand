import { Router } from 'express';
import { getPublicBeranda } from '../controllers/beranda.controller.js';
import {
  getUndangUndangById,
  listUndangUndang,
} from '../controllers/undangUndang.controller.js';
import { listKepengurusan } from '../controllers/kepengurusan.controller.js';
import { listKategori } from '../controllers/kategoriProdukHukum.controller.js';
import { listUnits } from '../controllers/unitKepengurusan.controller.js';

const router = Router();

// FR-PUB-01 — Beranda (Anggota 1)
router.get('/beranda', getPublicBeranda);

// FR-PUB-02 — Undang-Undang (Anggota 2)
router.get('/undang-undang', listUndangUndang);
router.get('/undang-undang/:id', getUndangUndangById);
router.get('/kategori-produk-hukum', listKategori);

// FR-PUB-04 — Kepengurusan (Anggota 2)
router.get('/kepengurusan', listKepengurusan);
router.get('/unit-kepengurusan', listUnits);

// Slot rute publik untuk kolaborasi tim:
// - Anggota 3: /berita, /aspirasi

export default router;

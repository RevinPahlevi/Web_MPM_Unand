import { Router } from 'express';
import { getPublicBeranda } from '../controllers/beranda.controller.js';

const router = Router();

// FR-PUB-01 — Beranda (Anggota 1)
router.get('/beranda', getPublicBeranda);

// Slot rute publik untuk kolaborasi tim:
// - Anggota 2: /undang-undang, /kepengurusan
// - Anggota 3: /berita, /aspirasi

export default router;

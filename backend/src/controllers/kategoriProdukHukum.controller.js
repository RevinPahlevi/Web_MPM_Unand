import { createMasterController } from './masterData.factory.js';

// Data master produk hukum (Anggota 2):
// - Bentuk peraturan: UUD, UU, TAP MPM, Keputusan MPM (tabel kategori_produk_hukum)
// - Lingkup: KM UNAND dan tiap fakultas/negara bagian (tabel lingkup_produk_hukum)

export const bentukController = createMasterController({
  table: 'kategori_produk_hukum',
  refTable: 'undang_undang',
  refColumn: 'kategori_id',
  label: 'Bentuk peraturan',
  fields: { deskripsi: { max: 255 } },
});

export const lingkupController = createMasterController({
  table: 'lingkup_produk_hukum',
  refTable: 'undang_undang',
  refColumn: 'lingkup_id',
  label: 'Lingkup',
  fields: {
    singkatan: { max: 30 },
    jenis: { enum: ['universitas', 'fakultas'], default: 'fakultas' },
  },
});

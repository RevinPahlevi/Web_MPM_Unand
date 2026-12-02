import env from '../config/env.js';
import { pool } from '../config/db.js';
import { hashPassword } from '../utils/password.js';

const DEFAULT_BERANDA = {
  judul: 'Parlemen Berintegritas, Mengawal Aspirasi Mahasiswa Andalas',
  deskripsi_mpm: [
    'Majelis Permusyawaratan Mahasiswa Keluarga Mahasiswa Universitas Andalas (MPM KM UNAND) berkedudukan sebagai lembaga legislatif kemahasiswaan tertinggi di tingkat universitas. Mengemban amanah konstitusi kemahasiswaan, MPM KM UNAND beranggotakan utusan delegasi terpilih dari 15 fakultas se-lingkungan Universitas Andalas guna memastikan kedaulatan, hak aspirasi, dan keadilan substantif tegak secara berkesinambungan.',
    'Dalam menjalankan fungsinya, MPM KM UNAND bertindak secara independen, imparsial, serta mengedepankan musyawarah mufakat demi mewujudkan tata kelola organisasi kemahasiswaan yang demokratis, bersih, dan berorientasi pada kemajuan bersama sivitas akademika Universitas Andalas.',
  ].join('\n\n'),
  visi: 'Terwujudnya MPM KM Universitas Andalas sebagai lembaga legislatif kemahasiswaan yang berintegritas, responsif, transparan, dan berkeadilan demi kemaslahatan Keluarga Mahasiswa Universitas Andalas.',
  misi: [
    'Penguatan Legislasi: Perumusan regulasi yang adaptif, aplikatif, dan berpihak nyata kepada kesejahteraan seluruh mahasiswa.',
    'Pengawasan Konstruktif: Melakukan pengawasan independen dan solutif terhadap eksekutif kemahasiswaan demi akuntabilitas program.',
    'Kanalisasi Aspirasi: Penyerapan suara mahasiswa secara komprehensif, inklusif, dan dapat dipertanggungjawabkan ke pihak kampus.',
    'Tata Kelola Transparan: Peningkatan sistem administrasi yang tertib, modern, terbuka, dan dapat diakses bebas oleh mahasiswa.',
  ].join('\n'),
  gambar_utama: '',
  kontak: [
    'Alamat: Gedung Pusat Kegiatan Mahasiswa Lt. 2, Kampus Limau Manis, Padang, Sumatera Barat 25163',
    'Jam Layanan: Senin - Jumat, Pukul 09.00 - 17.00 WIB (Sesuai kalender akademik aktif universitas)',
    'Email: mpm@km.unand.ac.id',
    'Telepon: +62 812-6789-0123',
  ].join('\n'),
};

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Seeder akun Admin default (idempotent)
    const passwordHash = await hashPassword(env.seed.adminPassword);
    const adminResult = await client.query(
      `
      INSERT INTO admin (username, password_hash, nama)
      VALUES ($1, $2, $3)
      ON CONFLICT (username) DO NOTHING
      RETURNING id, username, nama
      `,
      [env.seed.adminUsername.toLowerCase(), passwordHash, env.seed.adminNama]
    );

    if (adminResult.rowCount > 0) {
      console.log(
        `[Seeder] Akun admin default dibuat: ${adminResult.rows[0].username}`
      );
    } else {
      console.log(
        `[Seeder] Akun admin "${env.seed.adminUsername}" sudah ada, dilewati.`
      );
    }

    // 2. Seeder data awal Beranda (idempotent: hanya insert jika tabel kosong)
    const { rows: existingBeranda } = await client.query(
      'SELECT id FROM beranda LIMIT 1'
    );

    if (existingBeranda.length === 0) {
      await client.query(
        `
        INSERT INTO beranda (judul, deskripsi_mpm, visi, misi, gambar_utama, kontak)
        VALUES ($1, $2, $3, $4, $5, $6)
        `,
        [
          DEFAULT_BERANDA.judul,
          DEFAULT_BERANDA.deskripsi_mpm,
          DEFAULT_BERANDA.visi,
          DEFAULT_BERANDA.misi,
          DEFAULT_BERANDA.gambar_utama,
          DEFAULT_BERANDA.kontak,
        ]
      );
      console.log('[Seeder] Data awal Beranda MPM KM UNAND berhasil dibuat.');
    } else {
      console.log('[Seeder] Data Beranda sudah ada, dilewati.');
    }

    await client.query('COMMIT');
    console.log('[Seeder] Proses seeding lokal selesai.');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('[Seeder] Gagal menjalankan seeder:', err.message);
  process.exit(1);
});

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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

// Data awal Undang-Undang KM UNAND (dokumen asli, Anggota 2).
// File PDF disimpan di src/db/seed-files/undang-undang dan disalin ke folder uploads saat seeding.
const SEED_FILES_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'seed-files',
  'undang-undang'
);

const SEED_BERITA_FILES_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'seed-files',
  'berita'
);

const DEFAULT_UNDANG_UNDANG = [
  {
    judul: 'Undang-Undang Dasar Keluarga Mahasiswa Universitas Andalas',
    nomor_peraturan: 'UUD KM UNAND',
    tahun: 1998,
    deskripsi:
      'Konstitusi tertinggi Keluarga Mahasiswa Universitas Andalas (beserta perubahan pertama hingga kedelapan) yang mengatur bentuk dan kedaulatan, wilayah, kedudukan MPM, BEM, DPM, DPF, negara bagian, warga negara, Pemilihan Umum Raya, keuangan, serta tata cara perubahan UUD.',
    file: 'uud-km-unand.pdf',
  },
  {
    judul: 'Undang-Undang tentang Perubahan Kedua atas UU Nomor 2 Tahun 2017 tentang MPM, DPM, dan DPF',
    nomor_peraturan: 'UU No. 02 Tahun 2019',
    tahun: 2019,
    deskripsi:
      'Mengatur susunan, kedudukan, wewenang, tugas, hak dan kewajiban anggota, alat kelengkapan, persidangan, serta mekanisme aspirasi Majelis Permusyawaratan Mahasiswa, Dewan Perwakilan Mahasiswa, dan Dewan Perwakilan Fakultas KM UNAND.',
    file: 'uu-02-2019-mpm-dpm-dpf.pdf',
  },
  {
    judul: 'Undang-Undang tentang Kewarganegaraan KM UNAND',
    nomor_peraturan: 'UU No. 03 Tahun 2019',
    tahun: 2019,
    deskripsi:
      'Mengatur siapa yang menjadi warga negara KM UNAND, syarat memperoleh kewarganegaraan, hak dan kewajiban warga negara, serta ketentuan kehilangan kewarganegaraan KM UNAND.',
    file: 'uu-03-2019-kewarganegaraan.pdf',
  },
  {
    judul: 'Undang-Undang tentang Perubahan Pertama atas UU Nomor 03 Tahun 2016 tentang Kementerian Negara dan Biro',
    nomor_peraturan: 'UU No. 04 Tahun 2019',
    tahun: 2019,
    deskripsi:
      'Mengatur kedudukan, urusan pemerintahan, tugas, fungsi, susunan organisasi, pembentukan, pengubahan, dan pembubaran kementerian serta biro, termasuk pengangkatan dan pemberhentian menteri BEM KM UNAND.',
    file: 'uu-04-2019-kementerian-negara-dan-biro.pdf',
  },
  {
    judul: 'Undang-Undang tentang Perubahan Pertama atas UU Nomor 01 Tahun 2017 tentang Kepresidenan',
    nomor_peraturan: 'UU No. 05 Tahun 2019',
    tahun: 2019,
    deskripsi:
      'Mengatur kedudukan, syarat, tugas dan wewenang Presiden Mahasiswa, Wakil Presiden Mahasiswa, Sekretaris Negara, dan Sekretaris Kabinet KM UNAND, hubungan kerja dengan lembaga lain, serta hak, kewajiban, larangan, dan mekanisme peringatan.',
    file: 'uu-05-2019-kepresidenan.pdf',
  },
  {
    judul: 'Undang-Undang tentang Perubahan Ketiga atas UU Nomor 01 Tahun 2019 tentang Pemilihan Umum Raya KM UNAND',
    nomor_peraturan: 'UU No. 01 Tahun 2020',
    tahun: 2020,
    deskripsi:
      'Mengatur asas, peserta, hak memilih, penyelenggara (BPU, PPU, Bawaslu), daerah pemilihan, kampanye, pemungutan dan penghitungan suara, penetapan hasil, keuangan, serta penyelesaian sengketa Pemilihan Umum Raya (PEMIRA) KM UNAND.',
    file: 'uu-01-2020-pemira.pdf',
  },
  {
    judul: 'Undang-Undang tentang Negara Bagian Keluarga Mahasiswa Universitas Andalas',
    nomor_peraturan: 'UU No. 1 Tahun 2021',
    tahun: 2021,
    deskripsi:
      'Mengatur pembagian wilayah, penyelenggaraan pemerintahan negara bagian (fakultas), DPM Fakultas, Gubernur/Ketua BEM Negara Bagian, otonomi khusus, serta alur aspirasi dari negara bagian.',
    file: 'uu-01-2021-negara-bagian.pdf',
  },
  {
    judul: 'Undang-Undang tentang Pembentukan Peraturan Perundang-undangan',
    nomor_peraturan: 'UU No. 1 Tahun 2023',
    tahun: 2023,
    deskripsi:
      'Mengatur asas, jenis dan hierarki, perencanaan (Prolegnand), penyusunan, pembahasan, pengesahan, pengundangan, penyebarluasan peraturan perundang-undangan KM UNAND, serta partisipasi mahasiswa. Mencabut UU Nomor 1 Tahun 2016.',
    file: 'uu-01-2023-pembentukan-peraturan.pdf',
  },
];

// Data contoh kepengurusan mengikuti struktur resmi MPM KM UNAND
// (nama masih placeholder; ganti dengan data pengurus periode aktif melalui Web Admin)
const DEFAULT_KEPENGURUSAN = [
  { nama_lengkap: 'Nama Ketua MPM', jabatan: 'Ketua', divisi_komisi: 'MPM KM UNAND' },
  { nama_lengkap: 'Nama Wakil Ketua I MPM', jabatan: 'Wakil Ketua', divisi_komisi: 'MPM KM UNAND' },
  { nama_lengkap: 'Nama Wakil Ketua II MPM', jabatan: 'Wakil Ketua', divisi_komisi: 'MPM KM UNAND' },
  { nama_lengkap: 'Nama Ketua DPM', jabatan: 'Ketua', divisi_komisi: 'DPM KM UNAND' },
  { nama_lengkap: 'Nama Wakil Ketua DPM', jabatan: 'Wakil Ketua', divisi_komisi: 'DPM KM UNAND' },
  { nama_lengkap: 'Nama Ketua Komisi 1 DPM', jabatan: 'Ketua Komisi', divisi_komisi: 'Komisi 1 DPM KM UNAND' },
  { nama_lengkap: 'Nama Ketua Komisi 2 DPM', jabatan: 'Ketua Komisi', divisi_komisi: 'Komisi 2 DPM KM UNAND' },
  { nama_lengkap: 'Nama Ketua Komisi 3 DPM', jabatan: 'Ketua Komisi', divisi_komisi: 'Komisi 3 DPM KM UNAND' },
  { nama_lengkap: 'Nama Ketua DPF', jabatan: 'Ketua', divisi_komisi: 'DPF KM UNAND' },
  { nama_lengkap: 'Nama Ketua Komisi 1 DPF', jabatan: 'Ketua Komisi', divisi_komisi: 'Komisi 1 DPF KM UNAND' },
  { nama_lengkap: 'Nama Ketua Komisi 2 DPF', jabatan: 'Ketua Komisi', divisi_komisi: 'Komisi 2 DPF KM UNAND' },
  { nama_lengkap: 'Nama Kepala Biro URT', jabatan: 'Kepala Biro', divisi_komisi: 'Biro URT' },
  { nama_lengkap: 'Nama Kepala Biro Infokom', jabatan: 'Kepala Biro', divisi_komisi: 'Biro Infokom' },
];

// Data contoh Berita & Warta Parlemen MPM KM UNAND (Anggota 3)
const DEFAULT_BERITA = [
  {
    judul:
      'Sidang Paripurna MPM KM UNAND Tetapkan Program Legislasi Mahasiswa Periode Aktif',
    gambar_file: 'berita-sidang-paripurna.jpg',
    tanggal_publikasi: '2026-02-18T09:30:00+07:00',
    isi_berita: [
      'Majelis Permusyawaratan Mahasiswa Keluarga Mahasiswa Universitas Andalas (MPM KM UNAND) resmi menyelenggarakan Sidang Paripurna Pembukaan Masa Sidang di Ruang Sidang PKM Kampus Limau Manis, Padang. Sidang dihadiri oleh delegasi utusan dari 15 fakultas se-lingkungan Universitas Andalas beserta jajaran pimpinan alat kelengkapan dewan.',
      'Agenda utama persidangan berfokus pada penetapan daftar prioritas Program Legislasi Mahasiswa (Prolegnand) serta penguatan mekanisme pengawasan anggaran dan program kerja lembaga eksekutif kemahasiswaan tingkat universitas.',
      'Pimpinan MPM KM UNAND menegaskan bahwa seluruh rancangan produk hukum yang masuk dalam daftar prioritas tahun ini akan melalui tahapan uji publik yang terbuka. Setiap mahasiswa berhak memberikan masukan tertulis maupun hadir dalam forum dengar pendapat umum sebelum rancangan disahkan menjadi undang-undang.',
      'Melalui ketetapan ini, MPM KM UNAND berkomitmen menghadirkan regulasi kemahasiswaan yang adaptif, transparan, dan menjawab kebutuhan riil sivitas akademika Universitas Andalas.',
    ].join('\n\n'),
  },
  {
    judul:
      'Komisi Aspirasi Gelar Jaring Suara Mahasiswa Lintas 15 Fakultas Terkait Layanan Akademik dan Fasilitas Kampus',
    gambar_file: '',
    tanggal_publikasi: '2026-01-29T14:00:00+07:00',
    isi_berita: [
      'Dalam rangka menjalankan fungsi representasi dan penyaluran aspirasi, Komisi Aspirasi MPM KM Universitas Andalas melaksanakan rangkaian penjaringan suara mahasiswa secara serentak bersama Dewan Perwakilan Mahasiswa (DPM) tingkat fakultas.',
      'Fokus penjaringan meliputi evaluasi sarana ruang perkuliahan, ketersediaan transportasi dalam kampus, akses literatur perpustakaan digital, hingga transparansi layanan administrasi akademik dan kemahasiswaan.',
      'Selain melalui forum tatap muka di tiap fakultas, MPM KM UNAND juga membuka kanal Formulir Aspirasi Daring melalui situs web resmi parlemen agar mahasiswa dapat menyampaikan keluhan maupun gagasan solutif kapan saja dengan jaminan kerahasiaan identitas pengirim.',
      'Seluruh data temuan dan masukan yang terhimpun tengah disusun menjadi naskah kajian advokasi resmi yang akan disampaikan dalam audiensi terjadwal bersama pimpinan Rektorat Universitas Andalas.',
    ].join('\n\n'),
  },
  {
    judul:
      'Rapat Kerja Pengawasan Triwulan: Evaluasi Kinerja dan Serapan Program Eksekutif BEM KM UNAND',
    gambar_file: '',
    tanggal_publikasi: '2025-11-21T13:15:00+07:00',
    isi_berita: [
      'Komisi Pengawasan MPM KM Universitas Andalas menggelar Rapat Kerja Evaluasi Triwulan bersama jajaran kementerian Badan Eksekutif Mahasiswa (BEM) KM UNAND guna meninjau capaian indikator kinerja utama dan akuntabilitas pelaksanaan program kerja.',
      'Dalam forum evaluasi tersebut, setiap kementerian memaparkan realisasi kegiatan, dampak langsung bagi mahasiswa, serta kendala teknis di lapangan. Anggota komisi memberikan catatan konstruktif agar program yang bersentuhan langsung dengan kesejahteraan mahasiswa mendapat prioritas tindak lanjut.',
      'Hasil rapat pengawasan dirangkum dalam rekomendasi resmi parlemen sebagai wujud keterbukaan informasi publik dan pengawalan amanah konstitusi Keluarga Mahasiswa Universitas Andalas.',
    ].join('\n\n'),
  },
  {
    judul:
      'Sosialisasi Konstitusi dan Keterbukaan Produk Hukum bagi Pengurus Lembaga Kemahasiswaan Baru',
    gambar_file: '',
    tanggal_publikasi: '2025-10-10T10:00:00+07:00',
    isi_berita: [
      'MPM KM Universitas Andalas menyelenggarakan kegiatan Sosialisasi Konstitusi UUD KM UNAND dan Tata Urutan Peraturan Perundang-undangan bagi pengurus organisasi kemahasiswaan tingkat universitas dan fakultas.',
      'Kegiatan ini bertujuan menyamakan persepsi terkait alur koordinasi kelembagaan, batas kewenangan antarlembaga, serta tata cara pengajuan peninjauan produk hukum mahasiswa sesuai Undang-Undang Pembentukan Peraturan Perundang-undangan KM UNAND.',
      'Seluruh naskah produk hukum resmi kini telah terarsip secara digital dan dapat diakses maupun diunduh secara bebas oleh seluruh mahasiswa melalui menu Produk Hukum pada portal resmi MPM KM UNAND.',
    ].join('\n\n'),
  },
];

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

    // 3. Seeder data awal Undang-Undang KM UNAND (hanya jika tabel kosong)
    const { rows: existingUu } = await client.query(
      'SELECT id FROM undang_undang LIMIT 1'
    );

    if (existingUu.length === 0) {
      const docsDir = path.join(env.upload.rootDir, 'documents');
      await fs.mkdir(docsDir, { recursive: true });

      for (const uu of DEFAULT_UNDANG_UNDANG) {
        const filename = uu.file;
        await fs.copyFile(
          path.join(SEED_FILES_DIR, filename),
          path.join(docsDir, filename)
        );
        await client.query(
          `
          INSERT INTO undang_undang
            (judul, nomor_peraturan, tahun, deskripsi, file_url, kategori_id, lingkup_id)
          VALUES ($1, $2, $3, $4, $5,
            (SELECT id FROM kategori_produk_hukum WHERE nama = $6),
            (SELECT id FROM lingkup_produk_hukum WHERE nama = 'KM UNAND'))
          `,
          [
            uu.judul,
            uu.nomor_peraturan,
            uu.tahun,
            uu.deskripsi,
            `/uploads/documents/${filename}`,
            uu.nomor_peraturan.startsWith('UUD') ? 'UUD' : 'UU',
          ]
        );
      }
      console.log(`[Seeder] Data awal Undang-Undang KM UNAND berhasil dibuat (${DEFAULT_UNDANG_UNDANG.length} dokumen).`);
    } else {
      console.log('[Seeder] Data Undang-Undang sudah ada, dilewati.');
    }

    // 4. Seeder data contoh Kepengurusan (hanya jika tabel kosong)
    const { rows: existingPengurus } = await client.query(
      'SELECT id FROM kepengurusan LIMIT 1'
    );

    if (existingPengurus.length === 0) {
      for (const p of DEFAULT_KEPENGURUSAN) {
        await client.query(
          `
          INSERT INTO kepengurusan (nama_lengkap, jabatan, divisi_komisi, unit_id, periode_id, foto_url)
          SELECT $1, $2, u.nama, u.id,
                 (SELECT id FROM periode_kepengurusan ORDER BY aktif DESC, tahun_mulai DESC LIMIT 1),
                 ''
          FROM unit_kepengurusan u
          WHERE LOWER(u.nama) = LOWER($3)
          `,
          [p.nama_lengkap, p.jabatan, p.divisi_komisi]
        );
      }
      console.log('[Seeder] Data contoh Kepengurusan berhasil dibuat.');
    } else {
      console.log('[Seeder] Data Kepengurusan sudah ada, dilewati.');
    }

    // 5. Seeder data contoh Berita & Warta Parlemen (Anggota 3 — hanya jika tabel kosong)
    const { rows: existingBerita } = await client.query(
      'SELECT id FROM berita LIMIT 1'
    );

    if (existingBerita.length === 0) {
      const imagesDir = path.join(env.upload.rootDir, 'images');
      await fs.mkdir(imagesDir, { recursive: true });

      for (const item of DEFAULT_BERITA) {
        let gambarUrl = '';
        if (item.gambar_file) {
          const srcImg = path.join(SEED_BERITA_FILES_DIR, item.gambar_file);
          const destImg = path.join(imagesDir, item.gambar_file);
          try {
            await fs.copyFile(srcImg, destImg);
            gambarUrl = `/uploads/images/${item.gambar_file}`;
          } catch {
            gambarUrl = '';
          }
        }

        await client.query(
          `
          INSERT INTO berita (judul, gambar_url, isi_berita, tanggal_publikasi)
          VALUES ($1, $2, $3, $4)
          `,
          [item.judul, gambarUrl, item.isi_berita, item.tanggal_publikasi]
        );
      }
      console.log(
        `[Seeder] Data contoh Berita berhasil dibuat (${DEFAULT_BERITA.length} berita).`
      );
    } else {
      console.log('[Seeder] Data Berita sudah ada, dilewati.');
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

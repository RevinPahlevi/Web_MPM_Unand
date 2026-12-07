import { query } from '../config/db.js';
import { deleteLocalFile } from '../middlewares/uploadMiddleware.js';
import { sanitizeString } from '../utils/sanitize.js';

const DEFAULT_PROKER_UNGGULAN = [
  {
    id: 'proker-1',
    nomor: '01',
    komisi: 'Badan Musyawarah & Legislasi',
    judul: 'Sidang Umum KM UNAND',
    deskripsi:
      'Forum permusyawaratan tertinggi mahasiswa Universitas Andalas untuk membahas ketetapan konstitusi, GBHK, serta laporan pertanggungjawaban lembaga eksekutif dan legislatif.',
    keterangan: 'Cakupan: 15 Fakultas & Seluruh UKM',
  },
  {
    id: 'proker-2',
    nomor: '02',
    komisi: 'Komisi I — Legislasi & Hukum',
    judul: 'Sekolah Legislatif Mahasiswa',
    deskripsi:
      'Program kaderisasi dan pelatihan perancangan peraturan mahasiswa (legal drafting), teknik persidangan, serta penguatan etika parlemen bagi delegasi fakultas.',
    keterangan: 'Cakupan: Delegasi DPMF & Mahasiswa Aktif',
  },
  {
    id: 'proker-3',
    nomor: '03',
    komisi: 'Komisi III — Aspirasi & Advokasi',
    judul: 'Serap Aspirasi & Dialog Publik',
    deskripsi:
      'Kanal tatap muka terbuka dan audiensi berkala bersama perwakilan fakultas untuk menghimpun keluhan akademik, fasilitas kampus, hingga advokasi ke pimpinan Rektorat.',
    keterangan: 'Cakupan: Sivitas Akademika UNAND',
  },
];

const DEFAULT_PILAR_UTAMA = [
  {
    title: 'Legislasi',
    description:
      'Merancang, membahas, dan mengesahkan ketetapan serta produk hukum kemahasiswaan KM UNAND.',
  },
  {
    title: 'Pengawasan',
    description:
      'Melakukan evaluasi objektif dan pengawasan konstruktif atas kinerja lembaga eksekutif kampus.',
  },
  {
    title: 'Penyaluran Aspirasi',
    description:
      'Menghimpun, mengkaji, dan mengadvokasi suara mahasiswa dari 15 fakultas secara konstitusional.',
  },
  {
    title: 'Komisi & Biro Aktif',
    description:
      'Didukung alat kelengkapan dewan, komisi bidang strategis, dan biro pendukung yang profesional.',
  },
];

const DEFAULT_PIMPINAN_BERANDA = [
  {
    id: 'pimpinan-1',
    nama_lengkap: 'Muhammad Farhan Al-Rasyid',
    jabatan: 'Wakil Ketua I',
    divisi_komisi: 'Bidang Legislasi & Pengawasan Internal',
    foto_url: '',
  },
  {
    id: 'pimpinan-2',
    nama_lengkap: 'Ahmad Zaki Ramadhan',
    jabatan: 'Ketua Umum',
    divisi_komisi: 'Pimpinan Majelis Permusyawaratan Mahasiswa',
    foto_url: '',
  },
  {
    id: 'pimpinan-3',
    nama_lengkap: 'Aisyah Putri Maharani',
    jabatan: 'Wakil Ketua II',
    divisi_komisi: 'Bidang Aspirasi, Humas & Kesekretariatan',
    foto_url: '',
  },
];

const DEFAULT_INSTAGRAM_HIGHLIGHTS = [
  {
    id: 'ig-1',
    tag: 'Sidang Paripurna',
    caption: 'Pengesahan Ketetapan & Agenda Legislasi KM UNAND',
    foto_url: '',
  },
  {
    id: 'ig-2',
    tag: 'Serap Aspirasi',
    caption: 'Dialog Terbuka Bersama Perwakilan 15 Fakultas',
    foto_url: '',
  },
  {
    id: 'ig-3',
    tag: 'Sekolah Legislatif',
    caption: 'Pelatihan Legal Drafting & Teknik Persidangan',
    foto_url: '',
  },
  {
    id: 'ig-4',
    tag: 'Kajian Publik',
    caption: 'Rilis Sikap & Pengawasan Kebijakan Kampus',
    foto_url: '',
  },
];

const SELECT_COLUMNS = `
  id,
  judul,
  deskripsi_mpm,
  visi,
  misi,
  gambar_utama,
  kontak,
  periode_aktif,
  teks_marquee,
  nama_kabinet,
  logo_kabinet,
  pilar_utama,
  pimpinan_beranda,
  proker_unggulan,
  instagram_handle,
  instagram_url,
  instagram_deskripsi,
  instagram_highlights,
  aspirasi_judul,
  aspirasi_deskripsi,
  youtube_url,
  updated_at
`;

function parseJsonArray(rawValue) {
  if (rawValue === undefined) return undefined;
  let parsed = rawValue;
  if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    if (!trimmed) return [];
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
  return Array.isArray(parsed) ? parsed : null;
}

function getUploadedUrl(filesObj, fieldName) {
  return filesObj?.[fieldName]?.[0]?.publicUrl || null;
}

function getAllUploadedUrls(filesObj) {
  if (!filesObj || typeof filesObj !== 'object') return [];
  return Object.values(filesObj)
    .flat()
    .map((f) => f?.publicUrl)
    .filter(Boolean);
}

async function cleanupUploadedFiles(filesObj) {
  const urls = getAllUploadedUrls(filesObj);
  await Promise.all(urls.map((u) => deleteLocalFile(u)));
}

async function fetchLatestBeranda() {
  const { rows } = await query(
    `
    SELECT ${SELECT_COLUMNS}
    FROM beranda
    ORDER BY id ASC
    LIMIT 1
    `
  );
  return rows[0] || null;
}

export async function getPublicBeranda(_req, res, next) {
  try {
    const beranda = await fetchLatestBeranda();

    if (!beranda) {
      return res.status(404).json({
        status: 'error',
        message:
          'Data Beranda belum tersedia. Jalankan seeder atau isi melalui Web Admin.',
      });
    }

    return res.status(200).json({
      status: 'ok',
      data: beranda,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getAdminBeranda(_req, res, next) {
  try {
    const beranda = await fetchLatestBeranda();

    if (!beranda) {
      return res.status(200).json({
        status: 'ok',
        data: {
          id: null,
          judul: '',
          deskripsi_mpm: '',
          visi: '',
          misi: '',
          gambar_utama: '',
          kontak: '',
          periode_aktif: 'Periode 2025/2026',
          teks_marquee: 'PARLEMEN ARUNIKA MANDALA',
          nama_kabinet: 'Arunika Mandala',
          logo_kabinet: '',
          pilar_utama: DEFAULT_PILAR_UTAMA,
          pimpinan_beranda: DEFAULT_PIMPINAN_BERANDA,
          proker_unggulan: DEFAULT_PROKER_UNGGULAN,
          instagram_handle: '@mpmkmunand',
          instagram_url: 'https://www.instagram.com/mpmkmunand',
          instagram_deskripsi: '',
          instagram_highlights: DEFAULT_INSTAGRAM_HIGHLIGHTS,
          aspirasi_judul: 'Punya Aspirasi atau Masukan untuk KM UNAND?',
          aspirasi_deskripsi: '',
          youtube_url: 'https://www.youtube.com',
          updated_at: null,
        },
      });
    }

    return res.status(200).json({
      status: 'ok',
      data: beranda,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateAdminBeranda(req, res, next) {
  try {
    const {
      judul,
      deskripsi_mpm,
      visi,
      misi,
      kontak,
      periode_aktif,
      teks_marquee,
      nama_kabinet,
      pilar_utama,
      pimpinan_beranda,
      proker_unggulan,
      instagram_handle,
      instagram_url,
      instagram_deskripsi,
      instagram_highlights,
      aspirasi_judul,
      aspirasi_deskripsi,
      youtube_url,
    } = req.body || {};

    const errors = [];
    if (!judul || !String(judul).trim()) {
      errors.push('Judul beranda wajib diisi.');
    } else if (String(judul).trim().length > 255) {
      errors.push('Judul beranda maksimal 255 karakter.');
    }
    if (!deskripsi_mpm || !String(deskripsi_mpm).trim()) {
      errors.push('Deskripsi MPM wajib diisi.');
    }
    if (!visi || !String(visi).trim()) {
      errors.push('Visi wajib diisi.');
    }
    if (!misi || !String(misi).trim()) {
      errors.push('Misi wajib diisi.');
    }
    if (!kontak || !String(kontak).trim()) {
      errors.push('Informasi kontak wajib diisi.');
    }

    // Tanpa batas jumlah untuk program kerja unggulan!
    const rawProker = parseJsonArray(proker_unggulan);
    if (rawProker === null) {
      errors.push('Format data program kerja unggulan tidak valid.');
    }

    const rawPilar = parseJsonArray(pilar_utama);
    if (rawPilar === null) {
      errors.push('Format data 4 pilar utama tidak valid.');
    }

    const rawPimpinan = parseJsonArray(pimpinan_beranda);
    if (rawPimpinan === null) {
      errors.push('Format data pimpinan beranda tidak valid.');
    }

    const rawIgHighlights = parseJsonArray(instagram_highlights);
    if (rawIgHighlights === null) {
      errors.push('Format data sorotan Instagram tidak valid.');
    }

    const cleanInstagramUrl = String(instagram_url || '').trim();
    if (cleanInstagramUrl && !/^https?:\/\/.+/i.test(cleanInstagramUrl)) {
      errors.push('URL Instagram harus diawali dengan https:// atau http://.');
    }

    const cleanYoutubeUrl = String(youtube_url || '').trim();
    if (cleanYoutubeUrl && !/^https?:\/\/.+/i.test(cleanYoutubeUrl)) {
      errors.push('URL YouTube harus diawali dengan https:// atau http://.');
    }

    if (errors.length > 0) {
      await cleanupUploadedFiles(req.files);
      return res.status(400).json({
        status: 'error',
        message: errors[0],
        errors,
      });
    }

    const existing = await fetchLatestBeranda();
    const oldFilesToDelete = [];

    // 1. Gambar utama Hero
    const uploadedHero = getUploadedUrl(req.files, 'gambar_utama');
    const finalHeroImage = uploadedHero || existing?.gambar_utama || '';
    if (uploadedHero && existing?.gambar_utama && existing.gambar_utama !== uploadedHero) {
      oldFilesToDelete.push(existing.gambar_utama);
    }

    // 2. Logo / Foto Kabinet
    const uploadedLogo = getUploadedUrl(req.files, 'logo_kabinet');
    const finalLogoKabinet = uploadedLogo || existing?.logo_kabinet || '';
    if (uploadedLogo && existing?.logo_kabinet && existing.logo_kabinet !== uploadedLogo) {
      oldFilesToDelete.push(existing.logo_kabinet);
    }

    // 3. Program Kerja Unggulan (tanpa batas jumlah)
    const finalProker =
      rawProker !== undefined
        ? rawProker
            .map((item, idx) => ({
              id: sanitizeString(String(item?.id || `proker-${idx + 1}`)),
              nomor: String(idx + 1).padStart(2, '0'),
              komisi: sanitizeString(String(item?.komisi || '')),
              judul: sanitizeString(String(item?.judul || '')),
              deskripsi: sanitizeString(String(item?.deskripsi || '')),
              keterangan: sanitizeString(String(item?.keterangan || '')),
            }))
            .filter((item) => item.judul || item.deskripsi)
        : existing?.proker_unggulan || DEFAULT_PROKER_UNGGULAN;

    // 4. 4 Pilar Utama
    const finalPilar =
      rawPilar !== undefined
        ? rawPilar.slice(0, 4).map((item, idx) => ({
            title: sanitizeString(
              String(item?.title || DEFAULT_PILAR_UTAMA[idx]?.title || `Pilar ${idx + 1}`)
            ),
            description: sanitizeString(String(item?.description || '')),
          }))
        : existing?.pilar_utama || DEFAULT_PILAR_UTAMA;

    // 5. 3 Pimpinan Beranda (dengan upload foto per pimpinan)
    const existingPimpinan = Array.isArray(existing?.pimpinan_beranda)
      ? existing.pimpinan_beranda
      : DEFAULT_PIMPINAN_BERANDA;
    const basePimpinan = rawPimpinan !== undefined ? rawPimpinan : existingPimpinan;
    const finalPimpinan = basePimpinan.slice(0, 3).map((item, idx) => {
      const uploadedPhoto = getUploadedUrl(req.files, `pimpinan_foto_${idx}`);
      const prevPhoto = existingPimpinan[idx]?.foto_url || item?.foto_url || '';
      if (uploadedPhoto && prevPhoto && prevPhoto !== uploadedPhoto) {
        oldFilesToDelete.push(prevPhoto);
      }
      return {
        id: sanitizeString(String(item?.id || `pimpinan-${idx + 1}`)),
        nama_lengkap: sanitizeString(String(item?.nama_lengkap || '')),
        jabatan: sanitizeString(String(item?.jabatan || '')),
        divisi_komisi: sanitizeString(String(item?.divisi_komisi || '')),
        foto_url: uploadedPhoto || String(item?.foto_url || prevPhoto || ''),
      };
    });

    // 6. 4 Sorotan Instagram (dengan upload foto per kartu)
    const existingIg = Array.isArray(existing?.instagram_highlights)
      ? existing.instagram_highlights
      : DEFAULT_INSTAGRAM_HIGHLIGHTS;
    const baseIg = rawIgHighlights !== undefined ? rawIgHighlights : existingIg;
    const finalIgHighlights = baseIg.slice(0, 4).map((item, idx) => {
      const uploadedIgPhoto = getUploadedUrl(req.files, `ig_foto_${idx}`);
      const prevPhoto = existingIg[idx]?.foto_url || item?.foto_url || '';
      if (uploadedIgPhoto && prevPhoto && prevPhoto !== uploadedIgPhoto) {
        oldFilesToDelete.push(prevPhoto);
      }
      return {
        id: sanitizeString(String(item?.id || `ig-${idx + 1}`)),
        tag: sanitizeString(String(item?.tag || '')),
        caption: sanitizeString(String(item?.caption || '')),
        foto_url: uploadedIgPhoto || String(item?.foto_url || prevPhoto || ''),
      };
    });

    const finalPeriode =
      String(periode_aktif || '').trim() ||
      existing?.periode_aktif ||
      'Periode 2025/2026';
    const finalMarquee =
      String(teks_marquee || '').trim() ||
      existing?.teks_marquee ||
      'PARLEMEN ARUNIKA MANDALA';
    const finalKabinet =
      String(nama_kabinet || '').trim() ||
      existing?.nama_kabinet ||
      'Arunika Mandala';
    const finalIgHandle =
      String(instagram_handle || '').trim() ||
      existing?.instagram_handle ||
      '@mpmkmunand';
    const finalIgUrl =
      cleanInstagramUrl ||
      existing?.instagram_url ||
      'https://www.instagram.com/mpmkmunand';
    const finalIgDesc =
      String(instagram_deskripsi || '').trim() ||
      existing?.instagram_deskripsi ||
      '';
    const finalAspirasiJudul =
      String(aspirasi_judul || '').trim() ||
      existing?.aspirasi_judul ||
      'Punya Aspirasi atau Masukan untuk KM UNAND?';
    const finalAspirasiDeskripsi =
      String(aspirasi_deskripsi || '').trim() ||
      existing?.aspirasi_deskripsi ||
      '';
    const finalYoutubeUrl =
      cleanYoutubeUrl || existing?.youtube_url || 'https://www.youtube.com';

    let savedRow;

    if (!existing) {
      const { rows } = await query(
        `
        INSERT INTO beranda (
          judul, deskripsi_mpm, visi, misi, gambar_utama, kontak,
          periode_aktif, teks_marquee, nama_kabinet, logo_kabinet,
          pilar_utama, pimpinan_beranda, proker_unggulan,
          instagram_handle, instagram_url, instagram_deskripsi, instagram_highlights,
          aspirasi_judul, aspirasi_deskripsi, youtube_url, updated_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10,
          $11::jsonb, $12::jsonb, $13::jsonb,
          $14, $15, $16, $17::jsonb,
          $18, $19, $20, NOW()
        )
        RETURNING ${SELECT_COLUMNS}
        `,
        [
          String(judul).trim(),
          String(deskripsi_mpm).trim(),
          String(visi).trim(),
          String(misi).trim(),
          finalHeroImage,
          String(kontak).trim(),
          finalPeriode,
          finalMarquee,
          finalKabinet,
          finalLogoKabinet,
          JSON.stringify(finalPilar),
          JSON.stringify(finalPimpinan),
          JSON.stringify(finalProker),
          finalIgHandle,
          finalIgUrl,
          finalIgDesc,
          JSON.stringify(finalIgHighlights),
          finalAspirasiJudul,
          finalAspirasiDeskripsi,
          finalYoutubeUrl,
        ]
      );
      savedRow = rows[0];
    } else {
      const { rows } = await query(
        `
        UPDATE beranda
        SET judul = $1,
            deskripsi_mpm = $2,
            visi = $3,
            misi = $4,
            gambar_utama = $5,
            kontak = $6,
            periode_aktif = $7,
            teks_marquee = $8,
            nama_kabinet = $9,
            logo_kabinet = $10,
            pilar_utama = $11::jsonb,
            pimpinan_beranda = $12::jsonb,
            proker_unggulan = $13::jsonb,
            instagram_handle = $14,
            instagram_url = $15,
            instagram_deskripsi = $16,
            instagram_highlights = $17::jsonb,
            aspirasi_judul = $18,
            aspirasi_deskripsi = $19,
            youtube_url = $20,
            updated_at = NOW()
        WHERE id = $21
        RETURNING ${SELECT_COLUMNS}
        `,
        [
          String(judul).trim(),
          String(deskripsi_mpm).trim(),
          String(visi).trim(),
          String(misi).trim(),
          finalHeroImage,
          String(kontak).trim(),
          finalPeriode,
          finalMarquee,
          finalKabinet,
          finalLogoKabinet,
          JSON.stringify(finalPilar),
          JSON.stringify(finalPimpinan),
          JSON.stringify(finalProker),
          finalIgHandle,
          finalIgUrl,
          finalIgDesc,
          JSON.stringify(finalIgHighlights),
          finalAspirasiJudul,
          finalAspirasiDeskripsi,
          finalYoutubeUrl,
          existing.id,
        ]
      );
      savedRow = rows[0];
    }

    if (oldFilesToDelete.length > 0) {
      await Promise.all(oldFilesToDelete.map((u) => deleteLocalFile(u)));
    }

    return res.status(200).json({
      status: 'ok',
      message: 'Perubahan konten Beranda berhasil disimpan.',
      data: savedRow,
    });
  } catch (err) {
    await cleanupUploadedFiles(req.files);
    return next(err);
  }
}

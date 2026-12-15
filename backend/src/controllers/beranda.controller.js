import { query } from '../config/db.js';
import { deleteLocalFile } from '../middlewares/uploadMiddleware.js';
import {
  fetchInstagramPostPreview,
  parseInstagramPostUrl,
} from '../utils/instagramPreview.js';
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

const DEFAULT_INSTAGRAM_HIGHLIGHTS = [
  {
    id: 'ig-1',
    post_url: '',
    tag: 'Sidang Paripurna',
    caption: 'Pengesahan Ketetapan & Agenda Legislasi KM UNAND',
    foto_url: '',
  },
  {
    id: 'ig-2',
    post_url: '',
    tag: 'Serap Aspirasi',
    caption: 'Dialog Terbuka Bersama Perwakilan 15 Fakultas',
    foto_url: '',
  },
  {
    id: 'ig-3',
    post_url: '',
    tag: 'Sekolah Legislatif',
    caption: 'Pelatihan Legal Drafting & Teknik Persidangan',
    foto_url: '',
  },
  {
    id: 'ig-4',
    post_url: '',
    tag: 'Kajian Publik',
    caption: 'Rilis Sikap & Pengawasan Kebijakan Kampus',
    foto_url: '',
  },
];

const DEFAULT_DESKRIPSI_KABINET = [
  'Parlemen Arunika Mandala hadir sebagai simbol cahaya fajar yang membawa semangat pembaruan, transparansi, dan kolaborasi aktif dalam mengawal aspirasi Keluarga Mahasiswa Universitas Andalas.',
  'Berlandaskan integritas dan musyawarah mufakat, Parlemen Arunika Mandala berkomitmen memperkuat fungsi legislasi, pengawasan konstruktif, serta menjembatani suara mahasiswa dari seluruh fakultas menuju tata kelola kampus yang inklusif dan progresif.',
].join('\n\n');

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
  logo_mpm,
  logo_kabinet,
  deskripsi_kabinet,
  pilar_utama,
  proker_unggulan,
  instagram_handle,
  instagram_url,
  instagram_deskripsi,
  instagram_highlights,
  aspirasi_judul,
  aspirasi_deskripsi,
  youtube_url,
  tiktok_url,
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
          logo_mpm: '',
          logo_kabinet: '',
          deskripsi_kabinet: DEFAULT_DESKRIPSI_KABINET,
          pilar_utama: DEFAULT_PILAR_UTAMA,
          proker_unggulan: DEFAULT_PROKER_UNGGULAN,
          instagram_handle: '@mpmkmunand',
          instagram_url: 'https://www.instagram.com/mpmkmunand',
          instagram_deskripsi: '',
          instagram_highlights: DEFAULT_INSTAGRAM_HIGHLIGHTS,
          aspirasi_judul: 'Punya Aspirasi atau Masukan untuk KM UNAND?',
          aspirasi_deskripsi: '',
          youtube_url: 'https://www.youtube.com',
          tiktok_url: 'https://www.tiktok.com',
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

export async function previewInstagramPost(req, res, next) {
  try {
    const rawUrl = String(req.body?.url || '').trim();
    if (!rawUrl) {
      return res.status(400).json({
        status: 'error',
        message: 'Masukkan link postingan Instagram terlebih dahulu.',
      });
    }

    const result = await fetchInstagramPostPreview(rawUrl);
    if (!result.ok) {
      return res.status(400).json({
        status: 'error',
        message: result.error,
      });
    }

    return res.status(200).json({
      status: 'ok',
      message: result.fetched
        ? 'Data postingan Instagram berhasil diambil.'
        : 'Link valid, namun Instagram membatasi pengambilan otomatis. Silakan unggah foto dan isi caption secara manual.',
      data: {
        post_url: result.post_url,
        foto_url: result.foto_url,
        caption: result.caption,
        fetched: result.fetched,
      },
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
      deskripsi_kabinet,
      pilar_utama,
      proker_unggulan,
      instagram_handle,
      instagram_url,
      instagram_deskripsi,
      instagram_highlights,
      aspirasi_judul,
      aspirasi_deskripsi,
      youtube_url,
      tiktok_url,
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

    // Tanpa batas jumlah untuk program kerja unggulan
    const rawProker = parseJsonArray(proker_unggulan);
    if (rawProker === null) {
      errors.push('Format data program kerja unggulan tidak valid.');
    }

    const rawPilar = parseJsonArray(pilar_utama);
    if (rawPilar === null) {
      errors.push('Format data pilar utama tidak valid.');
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

    const cleanTiktokUrl = String(tiktok_url || '').trim();
    if (cleanTiktokUrl && !/^https?:\/\/.+/i.test(cleanTiktokUrl)) {
      errors.push('URL TikTok harus diawali dengan https:// atau http://.');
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

    // 2. Logo MPM KM UNAND (Slide 1 Tentang Kami)
    const uploadedLogoMpm = getUploadedUrl(req.files, 'logo_mpm');
    const finalLogoMpm = uploadedLogoMpm || existing?.logo_mpm || '';
    if (uploadedLogoMpm && existing?.logo_mpm && existing.logo_mpm !== uploadedLogoMpm) {
      oldFilesToDelete.push(existing.logo_mpm);
    }

    // 3. Logo Parlemen / Kabinet (Slide 2 Tentang Kami)
    const uploadedLogoKabinet = getUploadedUrl(req.files, 'logo_kabinet');
    const finalLogoKabinet = uploadedLogoKabinet || existing?.logo_kabinet || '';
    if (
      uploadedLogoKabinet &&
      existing?.logo_kabinet &&
      existing.logo_kabinet !== uploadedLogoKabinet
    ) {
      oldFilesToDelete.push(existing.logo_kabinet);
    }

    // 4. Program Kerja Unggulan (tanpa batas jumlah)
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

    // 5. Pilar Utama (tanpa batas jumlah)
    const finalPilar =
      rawPilar !== undefined
        ? rawPilar
            .map((item) => ({
              title: sanitizeString(String(item?.title || '')),
              description: sanitizeString(String(item?.description || '')),
            }))
            .filter((item) => item.title || item.description)
        : existing?.pilar_utama || DEFAULT_PILAR_UTAMA;

    // 6. 4 Sorotan Instagram (diambil dari link postingan atau unggah foto manual)
    const existingIg = Array.isArray(existing?.instagram_highlights)
      ? existing.instagram_highlights
      : DEFAULT_INSTAGRAM_HIGHLIGHTS;
    const baseIg = rawIgHighlights !== undefined ? rawIgHighlights : existingIg;

    const finalIgHighlights = await Promise.all(
      baseIg.slice(0, 4).map(async (item, idx) => {
        const prevItem = existingIg[idx] || {};
        const rawPostUrl = String(item?.post_url || '').trim();
        const parsedPost = parseInstagramPostUrl(rawPostUrl);
        const normalizedPostUrl = parsedPost ? parsedPost.canonicalUrl : rawPostUrl;

        const uploadedIgPhoto = getUploadedUrl(req.files, `ig_photo_${idx}`);
        let fotoUrl = uploadedIgPhoto || String(item?.foto_url || '').trim();
        let caption = sanitizeString(String(item?.caption || ''));
        const tag = sanitizeString(String(item?.tag || ''));

        const postUrlChanged =
          Boolean(normalizedPostUrl) && normalizedPostUrl !== String(prevItem.post_url || '').trim();

        if (uploadedIgPhoto) {
          if (prevItem.foto_url && prevItem.foto_url !== uploadedIgPhoto) {
            oldFilesToDelete.push(prevItem.foto_url);
          }
        } else if (parsedPost && (postUrlChanged || !fotoUrl)) {
          // Jika tidak ada foto manual baru & link postingan valid, coba ambil otomatis
          const preview = await fetchInstagramPostPreview(normalizedPostUrl);
          if (preview.ok) {
            if (preview.foto_url) {
              if (prevItem.foto_url && prevItem.foto_url !== preview.foto_url) {
                oldFilesToDelete.push(prevItem.foto_url);
              }
              fotoUrl = preview.foto_url;
            }
            if (!caption && preview.caption) {
              caption = sanitizeString(preview.caption);
            }
          }
        } else if (prevItem.foto_url && prevItem.foto_url !== fotoUrl) {
          oldFilesToDelete.push(prevItem.foto_url);
        }

        return {
          id: sanitizeString(String(item?.id || `ig-${idx + 1}`)),
          post_url: normalizedPostUrl,
          tag,
          caption,
          foto_url: fotoUrl,
        };
      })
    );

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
    const finalDeskripsiKabinet =
      deskripsi_kabinet !== undefined
        ? String(deskripsi_kabinet).trim()
        : existing?.deskripsi_kabinet || DEFAULT_DESKRIPSI_KABINET;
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
    const finalTiktokUrl =
      cleanTiktokUrl || existing?.tiktok_url || 'https://www.tiktok.com';

    let savedRow;

    if (!existing) {
      const { rows } = await query(
        `
        INSERT INTO beranda (
          judul, deskripsi_mpm, visi, misi, gambar_utama, kontak,
          periode_aktif, teks_marquee, nama_kabinet, logo_mpm, logo_kabinet, deskripsi_kabinet,
          pilar_utama, proker_unggulan,
          instagram_handle, instagram_url, instagram_deskripsi, instagram_highlights,
          aspirasi_judul, aspirasi_deskripsi, youtube_url, tiktok_url, updated_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10, $11, $12,
          $13::jsonb, $14::jsonb,
          $15, $16, $17, $18::jsonb,
          $19, $20, $21, $22, NOW()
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
          finalLogoMpm,
          finalLogoKabinet,
          finalDeskripsiKabinet,
          JSON.stringify(finalPilar),
          JSON.stringify(finalProker),
          finalIgHandle,
          finalIgUrl,
          finalIgDesc,
          JSON.stringify(finalIgHighlights),
          finalAspirasiJudul,
          finalAspirasiDeskripsi,
          finalYoutubeUrl,
          finalTiktokUrl,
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
            logo_mpm = $10,
            logo_kabinet = $11,
            deskripsi_kabinet = $12,
            pilar_utama = $13::jsonb,
            proker_unggulan = $14::jsonb,
            instagram_handle = $15,
            instagram_url = $16,
            instagram_deskripsi = $17,
            instagram_highlights = $18::jsonb,
            aspirasi_judul = $19,
            aspirasi_deskripsi = $20,
            youtube_url = $21,
            tiktok_url = $22,
            updated_at = NOW()
        WHERE id = $23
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
          finalLogoMpm,
          finalLogoKabinet,
          finalDeskripsiKabinet,
          JSON.stringify(finalPilar),
          JSON.stringify(finalProker),
          finalIgHandle,
          finalIgUrl,
          finalIgDesc,
          JSON.stringify(finalIgHighlights),
          finalAspirasiJudul,
          finalAspirasiDeskripsi,
          finalYoutubeUrl,
          finalTiktokUrl,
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

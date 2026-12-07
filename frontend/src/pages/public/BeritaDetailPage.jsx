import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import NotificationBanner from '../../components/common/NotificationBanner';
import { getErrorMessage } from '../../services/api';
import {
  getPublicBerita,
  getPublicBeritaById,
} from '../../services/beritaService';
import { parseParagraphs, resolveMediaUrl } from '../../utils/berandaParser';
import {
  estimateReadMinutes,
  formatTanggalBerita,
  pickBeritaVisualTheme,
} from '../../utils/beritaHelper';
import { BeritaCard } from './BeritaPage';

// FR-PUB-03 — Halaman Detail Berita Lengkap MPM KM UNAND (Anggota 3)

export default function BeritaDetailPage() {
  const { id } = useParams();

  const [berita, setBerita] = useState(null);
  const [relatedBerita, setRelatedBerita] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setNotFound(false);
    setImgError(false);
    setCopied(false);

    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      setNotFound(true);
      setLoading(false);
      return undefined;
    }

    Promise.all([
      getPublicBeritaById(numericId),
      getPublicBerita({ limit: 4 }).catch(() => ({ items: [] })),
    ])
      .then(([detail, listResult]) => {
        if (cancelled) return;
        if (!detail) {
          setNotFound(true);
          return;
        }
        setBerita(detail);
        const others = (listResult?.items || [])
          .filter((item) => item.id !== detail.id)
          .slice(0, 3);
        setRelatedBerita(others);
      })
      .catch((err) => {
        if (cancelled) return;
        const status = err?.response?.status;
        if (status === 404 || status === 400) {
          setNotFound(true);
        } else {
          setError(getErrorMessage(err, 'Gagal memuat isi berita.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-[#071A12] min-h-[75vh] pt-28 pb-12 sm:pt-32 sm:pb-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6 animate-pulse">
          <div className="h-5 w-40 bg-white/10 rounded-lg" />
          <div className="bg-[#0E2B1E] rounded-2xl border border-[#1E4D37] p-6 sm:p-10 space-y-5">
            <div className="h-5 w-48 bg-white/10 rounded-full" />
            <div className="h-9 w-11/12 bg-white/10 rounded-xl" />
            <div className="h-9 w-2/3 bg-white/10 rounded-xl" />
            <div className="aspect-[16/9] bg-white/5 rounded-2xl" />
            <div className="space-y-3 pt-2">
              <div className="h-4 bg-white/10 rounded w-full" />
              <div className="h-4 bg-white/10 rounded w-full" />
              <div className="h-4 bg-white/10 rounded w-4/5" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="bg-[#071A12] min-h-[75vh] pt-32 pb-16 sm:pt-36 sm:pb-24 px-4 sm:px-6">
        <div className="max-w-xl mx-auto bg-[#0E2B1E]/90 rounded-2xl border border-[#1E4D37] p-8 sm:p-12 text-center shadow-2xl shadow-black/35">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#F5A623]/15 border border-[#F5A623]/30 text-[#F5A623] flex items-center justify-center">
            <span className="material-symbols-outlined text-[34px]">
              find_in_page
            </span>
          </div>
          <h1 className="mt-4 font-display text-xl sm:text-2xl font-extrabold text-white">
            Berita Tidak Ditemukan
          </h1>
          <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
            Artikel berita yang Anda tuju tidak tersedia atau tautan tidak valid.
            Silakan kembali ke halaman daftar berita untuk melihat warta terbaru.
          </p>
          <div className="mt-6">
            <Link
              to="/berita"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F5A623] hover:bg-[#FFB400] text-[#061A11] text-sm font-bold shadow-lg shadow-[#F5A623]/20 hover:-translate-y-0.5 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">
                arrow_back
              </span>
              Kembali ke Daftar Berita
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (error || !berita) {
    return (
      <div className="bg-[#071A12] min-h-[75vh] pt-28 pb-12 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto space-y-4">
          <NotificationBanner
            dark
            type="error"
            title="Gagal Memuat Berita"
            message={error || 'Terjadi kendala saat mengambil detail berita.'}
          />
          <Link
            to="/berita"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#F5A623] hover:text-[#FFB400] hover:underline"
          >
            <span className="material-symbols-outlined text-[18px]">
              arrow_back
            </span>
            Kembali ke Daftar Berita
          </Link>
        </div>
      </div>
    );
  }

  const imageUrl = resolveMediaUrl(berita.gambar_url);
  const paragraphs = parseParagraphs(berita.isi_berita);
  const readMinutes = estimateReadMinutes(berita.isi_berita);
  const theme = pickBeritaVisualTheme(berita.judul);

  return (
    <div className="bg-[#071A12] text-white min-h-[75vh]">
      {/* HEADER ARTIKEL */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#0E3A26] via-[#0B2419] to-[#071A12] border-b border-[#1E4D37]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-dot-grid-dark opacity-45 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-[#F5A623]/12 blur-3xl pointer-events-none"
        />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 pt-28 pb-10 sm:pt-32 sm:pb-14">
          {/* Breadcrumb Navigasi */}
          <nav
            aria-label="Lokasi halaman"
            className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[#D1FAE5]/80 mb-5"
          >
            <Link to="/" className="hover:text-[#F5A623] transition-colors">
              Beranda
            </Link>
            <span className="material-symbols-outlined text-[16px] opacity-60">
              chevron_right
            </span>
            <Link
              to="/berita"
              className="hover:text-[#F5A623] font-semibold transition-colors"
            >
              Berita
            </Link>
            <span className="material-symbols-outlined text-[16px] opacity-60">
              chevron_right
            </span>
            <span className="text-[#F5A623] font-semibold truncate max-w-[200px] sm:max-w-xs">
              Detail Warta
            </span>
          </nav>

          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-400/10 border border-emerald-400/25 text-[#34D399]">
            <span className="material-symbols-outlined text-[14px] text-[#F5A623]">
              {theme.icon}
            </span>
            {theme.badge}
          </span>

          <h1 className="mt-4 font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight tracking-tight break-words">
            {berita.judul}
          </h1>

          <div className="mt-6 pt-5 border-t border-[#1E4D37] flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-[#D1FAE5]/90">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[17px] text-[#F5A623]">
                  event
                </span>
                {formatTanggalBerita(berita.tanggal_publikasi, true)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[17px] text-[#34D399]">
                  schedule
                </span>
                {readMinutes} menit waktu baca
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0E2B1E] hover:bg-[#145335] border border-[#1E4D37] hover:border-[#F5A623]/60 text-xs font-semibold text-[#D1FAE5] hover:text-[#F5A623] transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">
                {copied ? 'check' : 'share'}
              </span>
              {copied ? 'Tautan Disalin' : 'Bagikan Tautan'}
            </button>
          </div>
        </div>
      </section>

      {/* KONTEN UTAMA ARTIKEL */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        <article className="bg-[#0E2B1E]/85 backdrop-blur-md rounded-2xl border border-[#1E4D37] shadow-2xl shadow-black/35 overflow-hidden">
          {imageUrl && !imgError && (
            <figure className="w-full aspect-[16/9] max-h-[480px] overflow-hidden bg-[#071A12] border-b border-[#1E4D37]">
              <img
                src={imageUrl}
                alt={berita.judul}
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            </figure>
          )}

          <div className="p-6 sm:p-10 lg:p-12">
            <div className="space-y-5 text-[#D1FAE5]/95 text-base sm:text-[17px] leading-[1.85] break-words">
              {paragraphs.length > 0 ? (
                paragraphs.map((paragraph, index) => (
                  <p key={index} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))
              ) : (
                <p className="whitespace-pre-line">{berita.isi_berita}</p>
              )}
            </div>

            {/* Kotak Aksi Dua Arah ke Modul Aspirasi */}
            <div className="mt-10 pt-8 border-t border-[#1E4D37] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <Link
                to="/berita"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#34D399] hover:text-[#F5A623] transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">
                  arrow_back
                </span>
                Kembali ke Daftar Berita
              </Link>

              <Link
                to="/aspirasi"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#F5A623] hover:bg-[#FFB400] text-[#061A11] text-xs sm:text-sm font-bold shadow-md shadow-[#F5A623]/20 transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">
                  campaign
                </span>
                Sampaikan Masukan Terkait Warta Ini
              </Link>
            </div>
          </div>
        </article>

        {/* BERITA LAINNYA */}
        {relatedBerita.length > 0 && (
          <section className="space-y-5 pt-2">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="w-1.5 h-6 rounded-full bg-[#F5A623]" />
                <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                  Berita &amp; <span className="text-[#F5A623]">Warta Lainnya</span>
                </h2>
              </div>
              <Link
                to="/berita"
                className="text-xs sm:text-sm font-bold text-[#34D399] hover:text-[#F5A623] inline-flex items-center gap-1 transition-colors"
              >
                Lihat semua
                <span className="material-symbols-outlined text-[16px]">
                  arrow_forward
                </span>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedBerita.map((item) => (
                <BeritaCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

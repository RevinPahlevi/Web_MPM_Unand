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
      <div className="bg-slate-50/60 min-h-[70vh] py-10 sm:py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6 animate-pulse">
          <div className="h-5 w-40 bg-slate-200 rounded-lg" />
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-10 space-y-5">
            <div className="h-5 w-48 bg-slate-100 rounded-full" />
            <div className="h-9 w-11/12 bg-slate-100 rounded-xl" />
            <div className="h-9 w-2/3 bg-slate-100 rounded-xl" />
            <div className="aspect-[16/9] bg-slate-100 rounded-2xl" />
            <div className="space-y-3 pt-2">
              <div className="h-4 bg-slate-100 rounded w-full" />
              <div className="h-4 bg-slate-100 rounded w-full" />
              <div className="h-4 bg-slate-100 rounded w-4/5" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="bg-slate-50/60 min-h-[70vh] py-16 sm:py-24 px-4 sm:px-6">
        <div className="max-w-xl mx-auto bg-white rounded-3xl border border-slate-200/85 p-8 sm:p-12 text-center shadow-[0_8px_30px_-12px_rgba(0,53,39,0.08)]">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-700 flex items-center justify-center">
            <span className="material-symbols-outlined text-[34px]">
              find_in_page
            </span>
          </div>
          <h1 className="mt-4 font-display text-xl sm:text-2xl font-extrabold text-slate-900">
            Berita Tidak Ditemukan
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Artikel berita yang Anda tuju tidak tersedia atau tautan tidak valid.
            Silakan kembali ke halaman daftar berita untuk melihat warta terbaru.
          </p>
          <div className="mt-6">
            <Link
              to="/berita"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#003527] to-emerald-700 text-white text-sm font-semibold shadow-md shadow-emerald-900/20 hover:-translate-y-0.5 transition-all"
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
      <div className="bg-slate-50/60 min-h-[70vh] py-12 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto space-y-4">
          <NotificationBanner
            type="error"
            title="Gagal Memuat Berita"
            message={error || 'Terjadi kendala saat mengambil detail berita.'}
          />
          <Link
            to="/berita"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 hover:underline"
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
    <div className="bg-slate-50/60 min-h-[70vh]">
      {/* HEADER ARTIKEL */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#003527] via-[#064e3b] to-emerald-800 text-white">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none"
        />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          {/* Breadcrumb Navigasi */}
          <nav
            aria-label="Lokasi halaman"
            className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-emerald-100/85 mb-5"
          >
            <Link to="/" className="hover:text-white transition-colors">
              Beranda
            </Link>
            <span className="material-symbols-outlined text-[16px] opacity-70">
              chevron_right
            </span>
            <Link
              to="/berita"
              className="hover:text-white font-semibold transition-colors"
            >
              Berita
            </Link>
            <span className="material-symbols-outlined text-[16px] opacity-70">
              chevron_right
            </span>
            <span className="text-white/95 truncate max-w-[200px] sm:max-w-xs">
              Detail Warta
            </span>
          </nav>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/12 border border-white/20">
            <span className="material-symbols-outlined text-[14px] text-secondary-fixed">
              {theme.icon}
            </span>
            {theme.badge}
          </span>

          <h1 className="mt-3.5 font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight tracking-tight break-words">
            {berita.judul}
          </h1>

          <div className="mt-5 pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-emerald-50/90">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[17px] text-secondary-fixed">
                  event
                </span>
                {formatTanggalBerita(berita.tanggal_publikasi, true)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[17px] text-secondary-fixed">
                  schedule
                </span>
                {readMinutes} menit waktu baca
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white transition-colors"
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
        <article className="bg-white rounded-3xl border border-slate-200/85 shadow-[0_10px_36px_-14px_rgba(0,53,39,0.1)] overflow-hidden">
          {imageUrl && !imgError && (
            <figure className="w-full aspect-[16/9] max-h-[480px] overflow-hidden bg-slate-100 border-b border-slate-100">
              <img
                src={imageUrl}
                alt={berita.judul}
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            </figure>
          )}

          <div className="p-6 sm:p-10 lg:p-12">
            <div className="space-y-5 text-slate-700 text-base sm:text-[17px] leading-[1.85] break-words">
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
            <div className="mt-10 pt-8 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <Link
                to="/berita"
                className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:text-emerald-700 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">
                  arrow_back
                </span>
                Kembali ke Daftar Berita
              </Link>

              <Link
                to="/aspirasi"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 text-emerald-900 text-xs sm:text-sm font-semibold transition-colors"
              >
                <span className="material-symbols-outlined text-[18px] text-emerald-700">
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
                <span className="w-1.5 h-6 rounded-full bg-emerald-600" />
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                  Berita &amp; Warta Lainnya
                </h2>
              </div>
              <Link
                to="/berita"
                className="text-xs sm:text-sm font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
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

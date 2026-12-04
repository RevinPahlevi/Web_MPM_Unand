import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import NotificationBanner from '../../components/common/NotificationBanner';
import { getErrorMessage } from '../../services/api';
import { getPublicBerita } from '../../services/beritaService';
import { resolveMediaUrl } from '../../utils/berandaParser';
import {
  estimateReadMinutes,
  formatTanggalBerita,
  pickBeritaVisualTheme,
} from '../../utils/beritaHelper';

// FR-PUB-03 — Halaman Daftar Berita MPM KM UNAND (Anggota 3)

export function BeritaThumbnail({
  item,
  aspectClass = 'aspect-[16/10]',
  iconSize = 'text-[38px]',
}) {
  const [imgError, setImgError] = useState(false);
  const imageUrl = resolveMediaUrl(item?.gambar_url);
  const theme = pickBeritaVisualTheme(item?.judul);

  if (imageUrl && !imgError) {
    return (
      <div className={`relative w-full ${aspectClass} overflow-hidden bg-emerald-950`}>
        <img
          src={imageUrl}
          alt={item.judul}
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
        <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#003527]/85 text-emerald-50 backdrop-blur-md border border-white/15">
          <span className="material-symbols-outlined text-[13px] text-secondary-fixed">
            {theme.icon}
          </span>
          {theme.badge}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${aspectClass} overflow-hidden bg-gradient-to-br ${theme.gradient} flex flex-col items-center justify-center p-6 text-center`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-grid-pattern-dark opacity-30 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -right-10 -bottom-10 w-36 h-36 rounded-full bg-emerald-300/15 blur-2xl pointer-events-none"
      />
      <div className="relative z-10 w-16 h-16 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-sm flex items-center justify-center text-secondary-fixed shadow-lg transition-transform duration-300 group-hover:scale-110">
        <span className={`material-symbols-outlined ${iconSize}`}>{theme.icon}</span>
      </div>
      <span className="relative z-10 mt-3 text-[11px] font-bold uppercase tracking-widest text-emerald-100/90">
        {theme.badge}
      </span>
      <span className="relative z-10 mt-0.5 text-[10px] text-emerald-200/70">
        MPM KM Universitas Andalas
      </span>
    </div>
  );
}

function FeaturedBeritaCard({ item }) {
  const readMinutes = estimateReadMinutes(item.isi_berita);

  return (
    <Link
      to={`/berita/${item.id}`}
      className="group block bg-white rounded-3xl border border-slate-200/85 overflow-hidden shadow-[0_10px_34px_-14px_rgba(0,53,39,0.12)] hover:border-emerald-300 hover:shadow-[0_18px_44px_-14px_rgba(0,53,39,0.22)] transition-all duration-300"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <BeritaThumbnail
            item={item}
            aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full min-h-[240px]"
            iconSize="text-[44px]"
          />
        </div>

        <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-5">
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/80">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                Sorotan Terbaru
              </span>
              <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                <span className="material-symbols-outlined text-[15px] text-emerald-700">
                  calendar_today
                </span>
                {formatTanggalBerita(item.tanggal_publikasi)}
              </span>
              <span className="text-slate-300" aria-hidden="true">
                •
              </span>
              <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                <span className="material-symbols-outlined text-[15px] text-emerald-700">
                  schedule
                </span>
                {readMinutes} menit baca
              </span>
            </div>

            <h2 className="font-display text-xl sm:text-2xl lg:text-[26px] font-extrabold text-slate-900 leading-snug group-hover:text-primary transition-colors break-words">
              {item.judul}
            </h2>

            <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed line-clamp-3 sm:line-clamp-4 break-words">
              {item.isi_berita}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-slate-500">
              Publikasi Resmi MPM KM UNAND
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-primary group-hover:text-emerald-700">
              Baca Selengkapnya
              <span className="material-symbols-outlined text-[18px] transition-transform duration-200 group-hover:translate-x-1">
                arrow_forward
              </span>
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function BeritaCard({ item }) {
  const readMinutes = estimateReadMinutes(item.isi_berita);

  return (
    <Link
      to={`/berita/${item.id}`}
      className="group bg-white rounded-3xl border border-slate-200/85 overflow-hidden shadow-[0_6px_24px_-12px_rgba(0,53,39,0.09)] hover:-translate-y-1 hover:border-emerald-300 hover:shadow-[0_16px_36px_-12px_rgba(0,53,39,0.2)] transition-all duration-300 flex flex-col"
    >
      <BeritaThumbnail item={item} aspectClass="aspect-[16/10]" />

      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
            <span className="inline-flex items-center gap-1">
              <span className="material-symbols-outlined text-[15px] text-emerald-700">
                calendar_today
              </span>
              {formatTanggalBerita(item.tanggal_publikasi)}
            </span>
            <span className="text-slate-300" aria-hidden="true">
              •
            </span>
            <span>{readMinutes} mnt baca</span>
          </div>

          <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-primary transition-colors break-words">
            {item.judul}
          </h3>

          <p className="text-sm text-slate-600 leading-relaxed line-clamp-3 break-words">
            {item.isi_berita}
          </p>
        </div>

        <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold text-emerald-800 group-hover:text-primary inline-flex items-center gap-1">
            Baca Berita Lengkap
            <span className="material-symbols-outlined text-[16px] transition-transform duration-200 group-hover:translate-x-1">
              arrow_forward
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function BeritaPage() {
  const [items, setItems] = useState([]);
  const [tahunList, setTahunList] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [tahun, setTahun] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 320);
    return () => clearTimeout(timer);
  }, [search]);

  const loadBerita = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (debouncedSearch) params.q = debouncedSearch;
      if (tahun) params.tahun = tahun;

      const { items: list, meta } = await getPublicBerita(params);
      setItems(list);
      if (Array.isArray(meta?.tahunTersedia)) {
        setTahunList(meta.tahunTersedia);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat daftar berita MPM KM UNAND.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, tahun]);

  useEffect(() => {
    loadBerita();
  }, [loadBerita]);

  const hasFilter = Boolean(debouncedSearch || tahun);
  const resetFilter = () => {
    setSearch('');
    setDebouncedSearch('');
    setTahun('');
  };

  const showFeatured = !hasFilter && items.length > 0;
  const featuredItem = showFeatured ? items[0] : null;
  const gridItems = showFeatured ? items.slice(1) : items;

  return (
    <div className="bg-slate-50/60 min-h-[70vh]">
      {/* HERO HEADER */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#003527] via-[#064e3b] to-emerald-800 text-white">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -left-20 -bottom-24 w-72 h-72 rounded-full bg-secondary-fixed/10 blur-3xl pointer-events-none"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/10 border border-white/20">
            <span className="material-symbols-outlined text-[14px]">newspaper</span>
            Publikasi &amp; Warta Parlemen
          </span>
          <h1 className="mt-3 font-display text-display-mobile sm:text-display">
            Berita &amp; Kegiatan
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-emerald-50/85 leading-relaxed">
            Kabar resmi persidangan, pengawasan kelembagaan, penjaringan aspirasi,
            serta aktivitas Majelis Permusyawaratan Mahasiswa KM Universitas Andalas.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        {/* PENCARIAN & FILTER TAHUN */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <label htmlFor="cari-berita" className="sr-only">
              Cari berita
            </label>
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-slate-400 pointer-events-none">
              search
            </span>
            <input
              id="cari-berita"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau topik warta parlemen..."
              className="w-full pl-11 pr-4 py-3 rounded-2xl border-slate-200 bg-white text-sm focus:border-emerald-500 focus:ring-emerald-500 shadow-sm"
            />
          </div>

          <div className="sm:w-48">
            <label htmlFor="filter-tahun-berita" className="sr-only">
              Filter tahun publikasi
            </label>
            <select
              id="filter-tahun-berita"
              value={tahun}
              onChange={(e) => setTahun(e.target.value)}
              className="w-full py-3 rounded-2xl border-slate-200 bg-white text-sm focus:border-emerald-500 focus:ring-emerald-500 shadow-sm"
            >
              <option value="">Semua Tahun</option>
              {tahunList.map((t) => (
                <option key={t} value={t}>
                  Tahun {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="space-y-2">
            <NotificationBanner
              type="error"
              title="Gagal Memuat Berita"
              message={error}
            />
            <button
              type="button"
              onClick={loadBerita}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline"
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span>
              Coba muat ulang
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-8 animate-pulse">
            <div className="h-72 bg-white rounded-3xl border border-slate-200/80" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden"
                >
                  <div className="aspect-[16/10] bg-slate-100" />
                  <div className="p-6 space-y-3">
                    <div className="h-4 w-1/3 bg-slate-100 rounded" />
                    <div className="h-6 w-5/6 bg-slate-100 rounded" />
                    <div className="h-14 bg-slate-100 rounded-xl" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : !error && items.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 sm:p-14 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center">
              <span className="material-symbols-outlined text-[34px]">
                newspaper
              </span>
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-slate-800">
              {hasFilter
                ? 'Berita Tidak Ditemukan'
                : 'Belum Ada Berita yang Dipublikasikan'}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              {hasFilter
                ? 'Tidak ada berita yang cocok dengan kata kunci atau tahun publikasi yang Anda pilih.'
                : 'Saat ini belum terdapat warta atau rilis kegiatan terbaru dari MPM KM Universitas Andalas.'}
            </p>
            {hasFilter && (
              <button
                type="button"
                onClick={resetFilter}
                className="mt-5 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-sm font-semibold transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">
                  restart_alt
                </span>
                Tampilkan Semua Berita
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            {hasFilter && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs sm:text-sm font-semibold text-slate-600">
                  Menampilkan <span className="text-primary font-bold">{items.length}</span> berita
                  {debouncedSearch ? ` untuk "${debouncedSearch}"` : ''}
                  {tahun ? ` pada tahun ${tahun}` : ''}
                </p>
                <button
                  type="button"
                  onClick={resetFilter}
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Reset filter
                </button>
              </div>
            )}

            {featuredItem && <FeaturedBeritaCard item={featuredItem} />}

            {gridItems.length > 0 && (
              <div className="space-y-4">
                {showFeatured && (
                  <div className="flex items-center gap-3 pt-2">
                    <span className="w-1.5 h-6 rounded-full bg-emerald-600" />
                    <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                      Arsip Warta &amp; Kegiatan Lainnya
                    </h2>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {gridItems.map((item) => (
                    <BeritaCard key={item.id} item={item} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import NotificationBanner from '../../components/common/NotificationBanner';
import { getErrorMessage } from '../../services/api';
import { getPublicUndangUndang } from '../../services/undangUndangService';
import { resolveMediaUrl } from '../../utils/berandaParser';

// FR-PUB-02 — Halaman Undang-Undang (Anggota 2)

function buildDownloadName(item) {
  const base = `${item.nomor_peraturan} ${item.judul}`
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
  return `${base || 'undang-undang'}.pdf`;
}

function UndangUndangCard({ item }) {
  const [expanded, setExpanded] = useState(false);
  const fileUrl = resolveMediaUrl(item.file_url);
  const isLong = item.deskripsi.length > 180;

  return (
    <article className="group bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.08)] hover:border-emerald-200 hover:shadow-[0_12px_32px_-12px_rgba(0,53,39,0.16)] transition-all flex flex-col">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[24px]">picture_as_pdf</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/80">
              {item.nomor_peraturan}
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
              Tahun {item.tahun}
            </span>
          </div>
          <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 leading-snug break-words">
            {item.judul}
          </h2>
        </div>
      </div>

      <p
        className={`mt-3 text-sm text-slate-600 leading-relaxed whitespace-pre-line break-words ${
          expanded ? '' : 'line-clamp-3'
        }`}
      >
        {item.deskripsi}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 self-start text-xs font-semibold text-emerald-700 hover:text-emerald-900"
          aria-expanded={expanded}
        >
          {expanded ? 'Sembunyikan detail' : 'Lihat detail'}
        </button>
      )}

      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-2.5">
        <a
          href={fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 text-sm font-semibold transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">visibility</span>
          Lihat
        </a>
        <a
          href={fileUrl}
          download={buildDownloadName(item)}
          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#003527] to-emerald-700 text-white text-sm font-semibold hover:shadow-lg hover:shadow-emerald-900/20 transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">download</span>
          Unduh PDF
        </a>
      </div>
    </article>
  );
}

export default function UndangUndangPage() {
  const [items, setItems] = useState([]);
  const [tahunList, setTahunList] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [tahun, setTahun] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    const params = {};
    if (debouncedSearch) params.q = debouncedSearch;
    if (tahun) params.tahun = tahun;

    getPublicUndangUndang(params)
      .then(({ items: list, meta }) => {
        if (cancelled) return;
        setItems(list);
        if (Array.isArray(meta.tahunTersedia)) setTahunList(meta.tahunTersedia);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Gagal memuat daftar undang-undang.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, tahun]);

  const hasFilter = Boolean(debouncedSearch || tahun);

  return (
    <div className="bg-slate-50/60 min-h-[70vh]">
      {/* HEADER */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#003527] via-[#064e3b] to-emerald-800 text-white">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/10 border border-white/20">
            <span className="material-symbols-outlined text-[14px]">gavel</span>
            Produk Hukum
          </span>
          <h1 className="mt-3 font-display text-display-mobile sm:text-display">
            Undang-Undang
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-emerald-50/85 leading-relaxed">
            Arsip resmi Undang-Undang dan produk hukum MPM KM Universitas Andalas.
            Cari berdasarkan judul, nomor peraturan, atau tahun, lalu lihat atau
            unduh dokumennya dalam format PDF.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {/* FILTER */}
        <div className="flex flex-col sm:flex-row gap-3">
          <label className="relative flex-1">
            <span className="sr-only">Cari undang-undang</span>
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-slate-400 pointer-events-none">
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul, nomor, atau isi deskripsi..."
              className="w-full pl-11 pr-4 py-3 rounded-2xl border-slate-200 bg-white text-sm focus:border-emerald-500 focus:ring-emerald-500"
            />
          </label>
          <label className="sm:w-48">
            <span className="sr-only">Filter tahun</span>
            <select
              value={tahun}
              onChange={(e) => setTahun(e.target.value)}
              className="w-full py-3 rounded-2xl border-slate-200 bg-white text-sm focus:border-emerald-500 focus:ring-emerald-500"
            >
              <option value="">Semua Tahun</option>
              {tahunList.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && <NotificationBanner type="error" message={error} />}

        {!error && !loading && (
          <p className="text-xs font-semibold text-slate-500">
            Menampilkan {items.length} dokumen{hasFilter ? ' sesuai pencarian' : ''}
          </p>
        )}

        {/* DAFTAR */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-3 animate-pulse"
              >
                <div className="h-5 w-1/3 bg-slate-100 rounded" />
                <div className="h-6 w-4/5 bg-slate-100 rounded" />
                <div className="h-16 bg-slate-100 rounded-xl" />
              </div>
            ))}
          </div>
        ) : !error && items.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center">
            <span className="material-symbols-outlined text-[40px] text-slate-300">
              folder_off
            </span>
            <p className="mt-2 font-semibold text-slate-700">
              {hasFilter
                ? 'Tidak ada undang-undang yang cocok dengan pencarian.'
                : 'Belum ada undang-undang yang dipublikasikan.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {items.map((item) => (
              <UndangUndangCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

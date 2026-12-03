import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import NotificationBanner from '../../components/common/NotificationBanner';
import PdfViewerModal from '../../components/common/PdfViewerModal';
import { getErrorMessage } from '../../services/api';
import {
  getPublicKategori,
  getPublicUndangUndang,
} from '../../services/undangUndangService';
import { resolveMediaUrl } from '../../utils/berandaParser';

// FR-PUB-02 — Halaman Undang-Undang (Anggota 2)

function buildDownloadName(item) {
  const base = `${item.nomor_peraturan} ${item.judul}`
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
  return `${base || 'undang-undang'}.pdf`;
}

function UndangUndangCard({ item, onView, showKategori = false }) {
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
            {showKategori && item.kategori_nama && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/80">
                <span className="material-symbols-outlined text-[13px]">folder</span>
                {item.kategori_nama}
              </span>
            )}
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
        <button
          type="button"
          onClick={() => onView(item)}
          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 text-sm font-semibold transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">visibility</span>
          Lihat
        </button>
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

const FOLDER_ICON = [
  { match: /dicabut/i, icon: 'folder_off', tone: 'bg-slate-100 text-slate-600 border-slate-200' },
  { match: /keputusan/i, icon: 'assignment', tone: 'bg-sky-50 text-sky-700 border-sky-200' },
  { match: /\btap\b|ketetapan/i, icon: 'verified', tone: 'bg-amber-50 text-amber-700 border-amber-200' },
  { match: /.*/, icon: 'gavel', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
];

function FolderCard({ kategori }) {
  const style = FOLDER_ICON.find((f) => f.match.test(kategori.nama));
  return (
    <Link
      to={`/undang-undang?kategori=${kategori.id}`}
      className="group flex items-start gap-4 bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.08)] hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-[0_14px_34px_-12px_rgba(0,53,39,0.2)] transition-all"
    >
      <span
        className={`relative w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 ${style.tone}`}
      >
        <span className="material-symbols-outlined text-[30px]">folder</span>
        <span className="material-symbols-outlined absolute -bottom-1 -right-1 text-[18px] bg-white rounded-full p-0.5 shadow">
          {style.icon}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-base sm:text-lg font-bold text-slate-900 leading-snug group-hover:text-primary">
          {kategori.nama}
        </span>
        {kategori.deskripsi && (
          <span className="mt-1 block text-sm text-slate-500 leading-relaxed">
            {kategori.deskripsi}
          </span>
        )}
        <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
          {kategori.jumlah} dokumen
          <span className="material-symbols-outlined text-[16px] group-hover:translate-x-0.5 transition-transform">
            arrow_forward
          </span>
        </span>
      </span>
    </Link>
  );
}

export default function UndangUndangPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const kategoriId = Number(searchParams.get('kategori')) || null;

  const [kategoriList, setKategoriList] = useState([]);
  const [kategoriLoading, setKategoriLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [tahunList, setTahunList] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [tahun, setTahun] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [viewing, setViewing] = useState(null);

  const kategoriAktif = useMemo(
    () => kategoriList.find((k) => k.id === kategoriId) || null,
    [kategoriList, kategoriId]
  );

  // Tampilan folder: halaman utama tanpa kategori & tanpa pencarian/filter
  const folderView = !kategoriId && !debouncedSearch && !tahun;

  useEffect(() => {
    getPublicKategori()
      .then(setKategoriList)
      .catch((err) => setError(getErrorMessage(err, 'Gagal memuat kategori produk hukum.')))
      .finally(() => setKategoriLoading(false));
  }, []);

  // Reset filter tahun saat berpindah kategori
  useEffect(() => {
    setTahun('');
  }, [kategoriId]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (folderView) {
      // Daftar tahun untuk filter di tampilan folder
      getPublicUndangUndang({})
        .then(({ meta }) => setTahunList(meta.tahunTersedia || []))
        .catch(() => {});
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    const params = {};
    if (debouncedSearch) params.q = debouncedSearch;
    if (tahun) params.tahun = tahun;
    if (kategoriId) params.kategori = kategoriId;

    getPublicUndangUndang(params)
      .then(({ items: list, meta }) => {
        if (cancelled) return;
        setItems(list);
        if (Array.isArray(meta.tahunTersedia)) setTahunList(meta.tahunTersedia);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Gagal memuat daftar produk hukum.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [folderView, debouncedSearch, tahun, kategoriId]);

  const hasFilter = Boolean(debouncedSearch || tahun);

  const kembaliKeFolder = () => {
    setSearch('');
    setDebouncedSearch('');
    setTahun('');
    setSearchParams({});
  };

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
            Produk Legislasi KM UNAND
          </span>
          <h1 className="mt-3 font-display text-display-mobile sm:text-display">
            Produk Hukum
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-emerald-50/85 leading-relaxed">
            Arsip resmi UUD, Undang-Undang, Ketetapan, dan Keputusan MPM KM
            Universitas Andalas. Pilih kategori atau cari dokumen, lalu lihat atau
            unduh dalam format PDF.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {/* BREADCRUMB */}
        <nav aria-label="Lokasi" className="flex flex-wrap items-center gap-1.5 text-sm">
          <button
            type="button"
            onClick={kembaliKeFolder}
            className={`inline-flex items-center gap-1.5 font-semibold ${
              folderView ? 'text-slate-900' : 'text-emerald-700 hover:underline'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">folder_open</span>
            Produk Legislasi KM UNAND
          </button>
          {kategoriAktif && (
            <>
              <span className="material-symbols-outlined text-[18px] text-slate-400">chevron_right</span>
              <span className="font-semibold text-slate-900">{kategoriAktif.nama}</span>
            </>
          )}
          {!kategoriId && hasFilter && (
            <>
              <span className="material-symbols-outlined text-[18px] text-slate-400">chevron_right</span>
              <span className="font-semibold text-slate-900">Hasil pencarian</span>
            </>
          )}
        </nav>

        {/* FILTER */}
        <div className="flex flex-col sm:flex-row gap-3">
          <label className="relative flex-1">
            <span className="sr-only">Cari produk hukum</span>
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-slate-400 pointer-events-none">
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                kategoriAktif
                  ? `Cari di ${kategoriAktif.nama}...`
                  : 'Cari judul, nomor, atau isi di semua kategori...'
              }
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

        {folderView ? (
          /* TAMPILAN FOLDER KATEGORI */
          kategoriLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-pulse">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-32 bg-white rounded-3xl border border-slate-200/80" />
              ))}
            </div>
          ) : kategoriList.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center">
              <span className="material-symbols-outlined text-[40px] text-slate-300">folder_off</span>
              <p className="mt-2 font-semibold text-slate-700">Belum ada kategori produk hukum.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {kategoriList.map((k) => (
                <FolderCard key={k.id} kategori={k} />
              ))}
            </div>
          )
        ) : (
          /* DAFTAR DOKUMEN */
          <>
            {!error && !loading && (
              <p className="text-xs font-semibold text-slate-500">
                Menampilkan {items.length} dokumen{hasFilter ? ' sesuai pencarian' : ''}
              </p>
            )}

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
                    ? 'Tidak ada dokumen yang cocok dengan pencarian.'
                    : 'Belum ada dokumen pada kategori ini.'}
                </p>
                <button
                  type="button"
                  onClick={kembaliKeFolder}
                  className="mt-3 text-sm font-semibold text-emerald-700 hover:underline"
                >
                  Kembali ke daftar kategori
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {items.map((item) => (
                  <UndangUndangCard
                    key={item.id}
                    item={item}
                    onView={setViewing}
                    showKategori={!kategoriId}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <PdfViewerModal
        isOpen={Boolean(viewing)}
        url={viewing ? resolveMediaUrl(viewing.file_url) : ''}
        title={viewing?.judul}
        subtitle={viewing?.nomor_peraturan}
        downloadName={viewing ? buildDownloadName(viewing) : undefined}
        onClose={() => setViewing(null)}
      />
    </div>
  );
}

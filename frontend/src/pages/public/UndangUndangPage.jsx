import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import NotificationBanner from '../../components/common/NotificationBanner';
import PdfViewerModal from '../../components/common/PdfViewerModal';
import { getErrorMessage } from '../../services/api';
import {
  getPublicKategori,
  getPublicLingkup,
  getPublicUndangUndang,
  getRingkasanProdukHukum,
} from '../../services/undangUndangService';
import { resolveMediaUrl } from '../../utils/berandaParser';

// FR-PUB-02 — Halaman Produk Hukum (Anggota 2)
// Dipilah per bentuk peraturan (UUD, UU, TAP MPM, Keputusan MPM), lingkup
// (KM UNAND / fakultas), dan status (berlaku / dicabut).

function buildDownloadName(item) {
  const base = `${item.nomor_peraturan} ${item.judul}`
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
  return `${base || 'produk-hukum'}.pdf`;
}

const BENTUK_STYLE = [
  { match: /^uud\b|dasar/i, icon: 'account_balance', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { match: /^uu\b|undang/i, icon: 'gavel', tone: 'bg-teal-50 text-teal-700 border-teal-200' },
  { match: /\btap\b|ketetapan/i, icon: 'verified', tone: 'bg-amber-50 text-amber-700 border-amber-200' },
  { match: /keputusan/i, icon: 'assignment', tone: 'bg-sky-50 text-sky-700 border-sky-200' },
  { match: /.*/, icon: 'description', tone: 'bg-slate-50 text-slate-700 border-slate-200' },
];
const bentukStyle = (nama) => BENTUK_STYLE.find((b) => b.match.test(nama));

/* ---------------- KARTU DOKUMEN ---------------- */

function DokumenCard({ item, onView, showLingkup }) {
  const [expanded, setExpanded] = useState(false);
  const fileUrl = resolveMediaUrl(item.file_url);
  const isLong = item.deskripsi.length > 180;

  return (
    <article
      className={`group bg-white rounded-3xl border p-5 sm:p-6 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.08)] hover:shadow-[0_12px_32px_-12px_rgba(0,53,39,0.16)] transition-all flex flex-col ${
        item.dicabut ? 'border-rose-200/80' : 'border-slate-200/80 hover:border-emerald-200'
      }`}
    >
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[24px]">picture_as_pdf</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
            {item.dicabut && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-600 text-white">
                <span className="material-symbols-outlined text-[13px]">block</span>
                Dicabut
              </span>
            )}
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/80">
              {item.nomor_peraturan}
            </span>
            {item.kategori_nama && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                {item.kategori_nama}
              </span>
            )}
            {showLingkup && item.lingkup_nama && (
              <span
                title={item.lingkup_nama}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/80"
              >
                <span className="material-symbols-outlined text-[13px]">
                  {item.lingkup_jenis === 'fakultas' ? 'school' : 'account_balance'}
                </span>
                {item.lingkup_singkatan || item.lingkup_nama}
              </span>
            )}
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500">
              {item.tahun}
            </span>
          </div>
          <h2
            className={`font-display text-base sm:text-lg font-bold leading-snug break-words ${
              item.dicabut ? 'text-slate-500' : 'text-slate-900'
            }`}
          >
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

/* ---------------- KARTU FOLDER ---------------- */

function FolderLink({ to, icon, tone, title, subtitle, count, muted = false }) {
  return (
    <Link
      to={to}
      className={`group flex items-center gap-4 bg-white rounded-3xl border p-4 sm:p-5 transition-all ${
        muted
          ? 'border-slate-200/70 opacity-70 hover:opacity-100'
          : 'border-slate-200/80 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.08)] hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-[0_14px_34px_-12px_rgba(0,53,39,0.2)]'
      }`}
    >
      <span className={`relative w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${tone}`}>
        <span className="material-symbols-outlined text-[26px]">folder</span>
        <span className="material-symbols-outlined absolute -bottom-1 -right-1 text-[16px] bg-white rounded-full p-0.5 shadow">
          {icon}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-sm sm:text-base font-bold text-slate-900 leading-snug group-hover:text-primary break-words">
          {title}
        </span>
        {subtitle && (
          <span className="mt-0.5 block text-xs text-slate-500 leading-relaxed">{subtitle}</span>
        )}
      </span>
      <span className="shrink-0 text-right">
        <span className="block font-display text-lg font-extrabold text-primary leading-none">{count}</span>
        <span className="block text-[10px] font-semibold text-slate-400">dokumen</span>
      </span>
    </Link>
  );
}

/* ---------------- HALAMAN ---------------- */

export default function UndangUndangPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const lingkupId = Number(searchParams.get('lingkup')) || null;
  const bentukId = Number(searchParams.get('bentuk') ?? searchParams.get('kategori')) || null;
  const status = ['berlaku', 'dicabut'].includes(searchParams.get('status'))
    ? searchParams.get('status')
    : '';
  const tahun = searchParams.get('tahun') || '';
  const qParam = searchParams.get('q') || '';

  const [bentukList, setBentukList] = useState([]);
  const [lingkupList, setLingkupList] = useState([]);
  const [ringkasan, setRingkasan] = useState([]);
  const [metaLoading, setMetaLoading] = useState(true);

  const [items, setItems] = useState([]);
  const [tahunList, setTahunList] = useState([]);
  const [search, setSearch] = useState(qParam);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [viewing, setViewing] = useState(null);

  const folderView = !lingkupId && !bentukId && !status && !tahun && !qParam;

  const setParam = (changes) => {
    const next = new URLSearchParams(searchParams);
    next.delete('kategori'); // alias lama
    for (const [key, value] of Object.entries(changes)) {
      if (value === '' || value === null || value === undefined) next.delete(key);
      else next.set(key, String(value));
    }
    setSearchParams(next);
  };

  // Data master & ringkasan jumlah
  useEffect(() => {
    Promise.all([getPublicKategori(), getPublicLingkup(), getRingkasanProdukHukum()])
      .then(([b, l, r]) => {
        setBentukList(b);
        setLingkupList(l);
        setRingkasan(r);
      })
      .catch((err) => setError(getErrorMessage(err, 'Gagal memuat data produk hukum.')))
      .finally(() => setMetaLoading(false));
  }, []);

  // Pencarian ditunda agar tidak memanggil API setiap ketikan
  useEffect(() => {
    setSearch(qParam);
  }, [qParam]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (search.trim() !== qParam) setParam({ q: search.trim() });
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // Daftar dokumen
  useEffect(() => {
    if (folderView) return undefined;
    let cancelled = false;
    setLoading(true);
    setError('');

    const params = {};
    if (qParam) params.q = qParam;
    if (tahun) params.tahun = tahun;
    if (bentukId) params.bentuk = bentukId;
    if (lingkupId) params.lingkup = lingkupId;
    if (status) params.status = status;

    getPublicUndangUndang(params)
      .then(({ items: list, meta }) => {
        if (cancelled) return;
        setItems(list);
        setTahunList(meta.tahunTersedia || []);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Gagal memuat daftar produk hukum.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [folderView, qParam, tahun, bentukId, lingkupId, status]);

  const kmUnand = lingkupList.find((l) => l.jenis === 'universitas');
  const fakultasList = lingkupList.filter((l) => l.jenis === 'fakultas');
  const lingkupAktif = lingkupList.find((l) => l.id === lingkupId);
  const bentukAktif = bentukList.find((b) => b.id === bentukId);

  const hitung = useMemo(
    () =>
      ({ lingkup, bentuk, dicabut } = {}) =>
        ringkasan
          .filter(
            (r) =>
              (lingkup === undefined || r.lingkup_id === lingkup) &&
              (bentuk === undefined || r.kategori_id === bentuk) &&
              (dicabut === undefined || r.dicabut === dicabut)
          )
          .reduce((n, r) => n + r.jumlah, 0),
    [ringkasan]
  );

  const statusFilter = status === 'berlaku' ? false : status === 'dicabut' ? true : undefined;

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
          <h1 className="mt-3 font-display text-display-mobile sm:text-display">Produk Hukum</h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-emerald-50/85 leading-relaxed">
            Arsip resmi UUD, Undang-Undang, Ketetapan (TAP) MPM, dan Keputusan MPM
            KM Universitas Andalas, termasuk produk hukum tiap fakultas. Lihat atau
            unduh dokumennya dalam format PDF.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {/* BREADCRUMB */}
        <nav aria-label="Lokasi" className="flex flex-wrap items-center gap-1.5 text-sm">
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className={`inline-flex items-center gap-1.5 font-semibold ${
              folderView ? 'text-slate-900' : 'text-emerald-700 hover:underline'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">folder_open</span>
            Produk Hukum
          </button>
          {!folderView && (
            <>
              <span className="material-symbols-outlined text-[18px] text-slate-400">chevron_right</span>
              <span className="font-semibold text-slate-900">
                {[
                  lingkupAktif?.nama,
                  bentukAktif?.nama,
                  status === 'dicabut' ? 'Dicabut' : status === 'berlaku' ? 'Berlaku' : '',
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Hasil pencarian'}
              </span>
            </>
          )}
        </nav>

        {/* PENCARIAN */}
        <label className="relative block">
          <span className="sr-only">Cari produk hukum</span>
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-slate-400 pointer-events-none">
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, nomor, atau isi produk hukum..."
            className="w-full pl-11 pr-4 py-3 rounded-2xl border-slate-200 bg-white text-sm focus:border-emerald-500 focus:ring-emerald-500"
          />
        </label>

        {error && <NotificationBanner type="error" message={error} />}

        {folderView ? (
          metaLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-24 bg-white rounded-3xl border border-slate-200/80" />
              ))}
            </div>
          ) : (
            <div className="space-y-10">
              {/* KM UNAND per bentuk */}
              {kmUnand && (
                <section>
                  <div className="flex items-end justify-between gap-3 mb-4">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                        Tingkat Universitas
                      </p>
                      <h2 className="font-display text-headline-sm sm:text-headline-md text-primary">
                        Produk Hukum {kmUnand.nama}
                      </h2>
                    </div>
                    <Link
                      to={`/undang-undang?lingkup=${kmUnand.id}`}
                      className="text-xs font-semibold text-emerald-700 hover:underline shrink-0"
                    >
                      Lihat semua
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {bentukList.map((b) => {
                      const style = bentukStyle(b.nama);
                      return (
                        <FolderLink
                          key={b.id}
                          to={`/undang-undang?lingkup=${kmUnand.id}&bentuk=${b.id}`}
                          icon={style.icon}
                          tone={style.tone}
                          title={`${b.nama} ${kmUnand.nama}`}
                          subtitle={b.deskripsi}
                          count={hitung({ lingkup: kmUnand.id, bentuk: b.id, dicabut: false })}
                        />
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Per fakultas */}
              {fakultasList.length > 0 && (
                <section>
                  <div className="mb-4">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                      Tingkat Fakultas (Negara Bagian)
                    </p>
                    <h2 className="font-display text-headline-sm sm:text-headline-md text-primary">
                      Produk Hukum Fakultas
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {fakultasList.map((f) => {
                      const n = hitung({ lingkup: f.id, dicabut: false });
                      return (
                        <FolderLink
                          key={f.id}
                          to={`/undang-undang?lingkup=${f.id}`}
                          icon="school"
                          tone="bg-amber-50 text-amber-700 border-amber-200"
                          title={f.singkatan ? `${f.singkatan}` : f.nama}
                          subtitle={f.singkatan ? f.nama : ''}
                          count={n}
                          muted={n === 0}
                        />
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Arsip dicabut */}
              <section>
                <div className="mb-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-rose-700">Arsip</p>
                  <h2 className="font-display text-headline-sm sm:text-headline-md text-primary">
                    Produk Hukum yang Dicabut
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FolderLink
                    to="/undang-undang?status=dicabut"
                    icon="block"
                    tone="bg-rose-50 text-rose-700 border-rose-200"
                    title="Produk hukum yang sudah dicabut / tidak berlaku"
                    subtitle="Semua bentuk dan lingkup"
                    count={hitung({ dicabut: true })}
                  />
                </div>
              </section>
            </div>
          )
        ) : (
          <>
            {/* FILTER */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap gap-2">
                {[{ id: null, nama: 'Semua bentuk' }, ...bentukList].map((b) => {
                  const active = (bentukId || null) === b.id;
                  const n = hitung({
                    lingkup: lingkupId || undefined,
                    bentuk: b.id ?? undefined,
                    dicabut: statusFilter,
                  });
                  return (
                    <button
                      key={b.id ?? 'semua'}
                      type="button"
                      onClick={() => setParam({ bentuk: b.id ?? '' })}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                      }`}
                    >
                      {b.nama}
                      <span className={active ? 'text-emerald-100' : 'text-slate-400'}>{n}</span>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Lingkup
                  </span>
                  <select
                    value={lingkupId || ''}
                    onChange={(e) => setParam({ lingkup: e.target.value })}
                    className="w-full py-2.5 rounded-xl border-slate-200 bg-white text-sm focus:border-emerald-500 focus:ring-emerald-500"
                  >
                    <option value="">Semua lingkup</option>
                    {kmUnand && <option value={kmUnand.id}>{kmUnand.nama}</option>}
                    <optgroup label="Fakultas">
                      {fakultasList.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.singkatan ? `${f.singkatan} — ${f.nama}` : f.nama}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </label>
                <label>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Status
                  </span>
                  <select
                    value={status}
                    onChange={(e) => setParam({ status: e.target.value })}
                    className="w-full py-2.5 rounded-xl border-slate-200 bg-white text-sm focus:border-emerald-500 focus:ring-emerald-500"
                  >
                    <option value="">Semua status</option>
                    <option value="berlaku">Berlaku</option>
                    <option value="dicabut">Dicabut</option>
                  </select>
                </label>
                <label>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Tahun
                  </span>
                  <select
                    value={tahun}
                    onChange={(e) => setParam({ tahun: e.target.value })}
                    className="w-full py-2.5 rounded-xl border-slate-200 bg-white text-sm focus:border-emerald-500 focus:ring-emerald-500"
                  >
                    <option value="">Semua tahun</option>
                    {tahunList.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {!error && !loading && (
              <p className="text-xs font-semibold text-slate-500">Menampilkan {items.length} dokumen</p>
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
                <span className="material-symbols-outlined text-[40px] text-slate-300">folder_off</span>
                <p className="mt-2 font-semibold text-slate-700">
                  Belum ada dokumen untuk pilihan ini.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchParams({})}
                  className="mt-3 text-sm font-semibold text-emerald-700 hover:underline"
                >
                  Kembali ke daftar folder
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {items.map((item) => (
                  <DokumenCard
                    key={item.id}
                    item={item}
                    onView={setViewing}
                    showLingkup={!lingkupId}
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

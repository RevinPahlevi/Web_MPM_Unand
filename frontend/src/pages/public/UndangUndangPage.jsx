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
  { match: /^uud\b|dasar/i, icon: 'account_balance', tone: 'bg-[#F5A623]/15 text-[#F5A623] border-[#F5A623]/30' },
  { match: /^uu\b|undang/i, icon: 'gavel', tone: 'bg-emerald-500/15 text-[#34D399] border-emerald-400/30' },
  { match: /\btap\b|ketetapan/i, icon: 'verified', tone: 'bg-[#F5A623]/15 text-[#F5A623] border-[#F5A623]/30' },
  { match: /keputusan/i, icon: 'assignment', tone: 'bg-emerald-500/15 text-[#34D399] border-emerald-400/30' },
  { match: /.*/, icon: 'description', tone: 'bg-emerald-500/15 text-[#D1FAE5] border-[#1E4D37]' },
];
const bentukStyle = (nama) => BENTUK_STYLE.find((b) => b.match.test(nama));

/* ---------------- KARTU DOKUMEN ---------------- */

function DokumenCard({ item, onView, showLingkup }) {
  const [expanded, setExpanded] = useState(false);
  const fileUrl = resolveMediaUrl(item.file_url);
  const isLong = item.deskripsi.length > 180;

  return (
    <article
      className={`group bg-[#0E2B1E]/85 backdrop-blur-md rounded-2xl border p-5 sm:p-6 shadow-xl shadow-black/25 hover:-translate-y-1 transition-all duration-300 flex flex-col ${
        item.dicabut
          ? 'border-rose-400/40 hover:border-rose-400/70'
          : 'border-[#1E4D37] hover:border-[#F5A623]/60'
      }`}
    >
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-[#F5A623]/12 border border-[#F5A623]/30 text-[#F5A623] flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[24px]">picture_as_pdf</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 mb-2">
            {item.dicabut && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-400/40">
                <span className="material-symbols-outlined text-[13px]">block</span>
                Dicabut
              </span>
            )}
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-[#34D399] border border-emerald-400/30">
              {item.nomor_peraturan}
            </span>
            {item.kategori_nama && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/5 text-[#D1FAE5] border border-[#1E4D37]">
                {item.kategori_nama}
              </span>
            )}
            {showLingkup && item.lingkup_nama && (
              <span
                title={item.lingkup_nama}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F5A623]/15 text-[#F5A623] border border-[#F5A623]/30"
              >
                <span className="material-symbols-outlined text-[13px]">
                  {item.lingkup_jenis === 'fakultas' ? 'school' : 'account_balance'}
                </span>
                {item.lingkup_singkatan || item.lingkup_nama}
              </span>
            )}
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#071A12] text-[#CBD5E1] border border-[#1E4D37]">
              {item.tahun}
            </span>
          </div>
          <h2
            className={`font-display text-base sm:text-lg font-bold leading-snug break-words transition-colors ${
              item.dicabut ? 'text-[#CBD5E1]/70' : 'text-white group-hover:text-[#F5A623]'
            }`}
          >
            {item.judul}
          </h2>
        </div>
      </div>

      <p
        className={`mt-3 text-sm text-[#CBD5E1] leading-relaxed whitespace-pre-line break-words ${
          expanded ? '' : 'line-clamp-3'
        }`}
      >
        {item.deskripsi}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1.5 self-start text-xs font-semibold text-[#34D399] hover:text-[#F5A623] transition-colors"
          aria-expanded={expanded}
        >
          {expanded ? 'Sembunyikan detail' : 'Lihat detail'}
        </button>
      )}

      <div className="mt-5 pt-4 border-t border-[#1E4D37] flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => onView(item)}
          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#1E4D37] bg-[#071A12]/80 hover:bg-[#145335] hover:border-[#F5A623]/60 text-[#D1FAE5] hover:text-[#F5A623] text-sm font-semibold transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">visibility</span>
          Lihat
        </button>
        <a
          href={fileUrl}
          download={buildDownloadName(item)}
          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5A623] hover:bg-[#FFB400] text-[#061A11] text-sm font-bold shadow-md shadow-[#F5A623]/20 transition-all"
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
      className={`group flex items-center gap-4 bg-[#0E2B1E]/85 backdrop-blur-md rounded-2xl border p-4 sm:p-5 transition-all duration-300 ${
        muted
          ? 'border-[#1E4D37]/60 opacity-65 hover:opacity-100 hover:border-[#F5A623]/40'
          : 'border-[#1E4D37] shadow-lg shadow-black/20 hover:-translate-y-1 hover:border-[#F5A623]/60 hover:shadow-xl hover:shadow-black/35'
      }`}
    >
      <span className={`relative w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${tone}`}>
        <span className="material-symbols-outlined text-[26px]">folder</span>
        <span className="material-symbols-outlined absolute -bottom-1 -right-1 text-[15px] bg-[#071A12] border border-[#1E4D37] rounded-full p-0.5 shadow">
          {icon}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-sm sm:text-base font-bold text-white leading-snug group-hover:text-[#F5A623] transition-colors break-words">
          {title}
        </span>
        {subtitle && (
          <span className="mt-0.5 block text-xs text-[#CBD5E1] leading-relaxed">{subtitle}</span>
        )}
      </span>
      <span className="shrink-0 text-right">
        <span className="block font-display text-xl font-extrabold text-[#F5A623] leading-none">{count}</span>
        <span className="block text-[10px] font-semibold text-[#D1FAE5]/70 mt-0.5">dokumen</span>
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

  // Hanya tampilkan fakultas yang sudah memiliki dokumen produk hukum
  const fakultasBerisi = useMemo(
    () =>
      fakultasList.filter((f) => hitung({ lingkup: f.id, dicabut: false }) > 0),
    [fakultasList, hitung]
  );

  const fakultasDropdown = useMemo(
    () =>
      fakultasList.filter(
        (f) => hitung({ lingkup: f.id }) > 0 || f.id === lingkupId
      ),
    [fakultasList, hitung, lingkupId]
  );

  return (
    <div className="bg-[#071A12] text-white min-h-[75vh]">
      {/* HEADER EDITORIAL */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#0E3A26] via-[#0B2419] to-[#071A12] border-b border-[#1E4D37]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-dot-grid-dark opacity-50 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-[#F5A623]/12 blur-3xl pointer-events-none"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-12 sm:pt-36 sm:pb-16">
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Produk <span className="text-[#F5A623]">Hukum</span>
          </h1>
          <div className="mt-4 h-[3px] w-12 rounded-full bg-gradient-to-r from-[#F5A623] to-[#34D399]" />
          <p className="mt-4 max-w-2xl text-sm sm:text-base text-[#D1FAE5]/90 leading-relaxed">
            Arsip resmi UUD, Undang-Undang, Ketetapan (TAP) MPM, dan Keputusan MPM
            KM Universitas Andalas, termasuk produk hukum tiap fakultas. Lihat atau
            unduh dokumennya dalam format PDF.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
        {/* BREADCRUMB */}
        <nav aria-label="Lokasi" className="flex flex-wrap items-center gap-1.5 text-sm">
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className={`inline-flex items-center gap-1.5 font-semibold transition-colors ${
              folderView ? 'text-[#F5A623]' : 'text-[#34D399] hover:text-[#F5A623]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">folder_open</span>
            Produk Hukum
          </button>
          {!folderView && (
            <>
              <span className="material-symbols-outlined text-[18px] text-[#CBD5E1]/50">chevron_right</span>
              <span className="font-semibold text-white">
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
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-[#34D399] pointer-events-none">
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, nomor, atau isi produk hukum..."
            className="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-[#1E4D37] bg-[#0E2B1E]/90 text-white placeholder:text-[#CBD5E1]/50 text-sm focus:border-[#F5A623] focus:ring-[#F5A623]/25 transition-colors"
          />
        </label>

        {error && <NotificationBanner dark type="error" message={error} />}

        {folderView ? (
          metaLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-24 bg-[#0E2B1E] rounded-2xl border border-[#1E4D37]" />
              ))}
            </div>
          ) : (
            <div className="space-y-12">
              {/* KM UNAND per bentuk */}
              {kmUnand && (
                <section>
                  <div className="flex items-end justify-between gap-3 mb-5">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#34D399]">
                        Tingkat Universitas
                      </p>
                      <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-white">
                        Produk Hukum <span className="text-[#F5A623]">{kmUnand.nama}</span>
                      </h2>
                    </div>
                    <Link
                      to={`/undang-undang?lingkup=${kmUnand.id}`}
                      className="text-xs font-bold text-[#F5A623] hover:text-[#FFB400] hover:underline shrink-0"
                    >
                      Lihat semua →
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

              {/* Per fakultas — hanya tampil jika ada dokumen yang sudah dimasukkan */}
              {fakultasBerisi.length > 0 && (
                <section>
                  <div className="mb-5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#34D399]">
                      Tingkat Fakultas (Negara Bagian)
                    </p>
                    <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-white">
                      Produk Hukum <span className="text-[#F5A623]">Fakultas</span>
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {fakultasBerisi.map((f) => {
                      const n = hitung({ lingkup: f.id, dicabut: false });
                      return (
                        <FolderLink
                          key={f.id}
                          to={`/undang-undang?lingkup=${f.id}`}
                          icon="school"
                          tone="bg-[#F5A623]/15 text-[#F5A623] border-[#F5A623]/30"
                          title={f.singkatan ? `${f.singkatan}` : f.nama}
                          subtitle={f.singkatan ? f.nama : ''}
                          count={n}
                        />
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Arsip dicabut */}
              <section>
                <div className="mb-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-rose-400">
                    Arsip
                  </p>
                  <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-white">
                    Produk Hukum yang <span className="text-[#F5A623]">Dicabut</span>
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FolderLink
                    to="/undang-undang?status=dicabut"
                    icon="block"
                    tone="bg-rose-500/15 text-rose-300 border-rose-400/35"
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
            <div className="bg-[#0E2B1E]/85 backdrop-blur-md rounded-2xl border border-[#1E4D37] p-4 sm:p-5 space-y-4">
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
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                        active
                          ? 'bg-[#F5A623] text-[#061A11] border-[#F5A623]'
                          : 'bg-[#071A12]/80 text-[#D1FAE5] border-[#1E4D37] hover:border-[#F5A623]/60 hover:text-[#F5A623]'
                      }`}
                    >
                      {b.nama}
                      <span className={active ? 'text-[#061A11]/75' : 'text-[#CBD5E1]/60'}>{n}</span>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#34D399] mb-1.5">
                    Lingkup
                  </span>
                  <select
                    value={lingkupId || ''}
                    onChange={(e) => setParam({ lingkup: e.target.value })}
                    className="w-full py-2.5 rounded-xl border border-[#1E4D37] bg-[#071A12] text-white text-sm focus:border-[#F5A623] focus:ring-[#F5A623]/25"
                  >
                    <option value="" className="bg-[#0B2419]">Semua lingkup</option>
                    {kmUnand && (
                      <option value={kmUnand.id} className="bg-[#0B2419]">
                        {kmUnand.nama}
                      </option>
                    )}
                    {fakultasDropdown.length > 0 && (
                      <optgroup label="Fakultas" className="bg-[#0B2419]">
                        {fakultasDropdown.map((f) => (
                          <option key={f.id} value={f.id} className="bg-[#0B2419]">
                            {f.singkatan ? `${f.singkatan} — ${f.nama}` : f.nama}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </label>
                <label>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#34D399] mb-1.5">
                    Status
                  </span>
                  <select
                    value={status}
                    onChange={(e) => setParam({ status: e.target.value })}
                    className="w-full py-2.5 rounded-xl border border-[#1E4D37] bg-[#071A12] text-white text-sm focus:border-[#F5A623] focus:ring-[#F5A623]/25"
                  >
                    <option value="" className="bg-[#0B2419]">Semua status</option>
                    <option value="berlaku" className="bg-[#0B2419]">Berlaku</option>
                    <option value="dicabut" className="bg-[#0B2419]">Dicabut</option>
                  </select>
                </label>
                <label>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#34D399] mb-1.5">
                    Tahun
                  </span>
                  <select
                    value={tahun}
                    onChange={(e) => setParam({ tahun: e.target.value })}
                    className="w-full py-2.5 rounded-xl border border-[#1E4D37] bg-[#071A12] text-white text-sm focus:border-[#F5A623] focus:ring-[#F5A623]/25"
                  >
                    <option value="" className="bg-[#0B2419]">Semua tahun</option>
                    {tahunList.map((t) => (
                      <option key={t} value={t} className="bg-[#0B2419]">
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {!error && !loading && (
              <p className="text-xs font-semibold text-[#D1FAE5]/80">
                Menampilkan <span className="text-[#F5A623] font-bold">{items.length}</span> dokumen
              </p>
            )}

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-[#0E2B1E] rounded-2xl border border-[#1E4D37] p-6 space-y-3 animate-pulse"
                  >
                    <div className="h-5 w-1/3 bg-white/10 rounded" />
                    <div className="h-6 w-4/5 bg-white/10 rounded" />
                    <div className="h-16 bg-white/10 rounded-xl" />
                  </div>
                ))}
              </div>
            ) : !error && items.length === 0 ? (
              <div className="bg-[#0E2B1E]/60 rounded-2xl border border-dashed border-[#1E4D37] p-10 text-center">
                <span className="material-symbols-outlined text-[40px] text-[#34D399]/60">folder_off</span>
                <p className="mt-2 font-semibold text-white">
                  Belum ada dokumen untuk pilihan ini.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchParams({})}
                  className="mt-3 text-sm font-bold text-[#F5A623] hover:text-[#FFB400] hover:underline"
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

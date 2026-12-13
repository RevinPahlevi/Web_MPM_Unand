import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import ConfirmDeleteModal from '../../components/common/ConfirmDeleteModal';
import NotificationBanner from '../../components/common/NotificationBanner';
import { getErrorMessage } from '../../services/api';
import {
  deleteAdminAspirasi,
  getAdminAspirasi,
  reorderAdminAspirasiPublik,
  setAdminAspirasiPublik,
} from '../../services/aspirasiService';
import {
  DAFTAR_FAKULTAS_UNAND,
  DAFTAR_TOPIK_ASPIRASI,
} from '../../utils/aspirasiConstants';
import { parseParagraphs } from '../../utils/berandaParser';
import { formatTanggalBerita } from '../../utils/beritaHelper';

// FR-ADM-06 — Kelola Aspirasi & Masukan (Web Admin - Anggota 3)
// Termasuk kurasi pemilihan & pengaturan urutan aspirasi yang ditampilkan di Web Publik
// tanpa mengekspos nama/kontak/fakultas pengirim (NFR-04).

const EMAIL_CHECK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function getInitials(name = '') {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'M'
  );
}

function buildContactAction(kontak = '', subjek = '') {
  const trimmed = String(kontak || '').trim();
  if (!trimmed) return null;

  if (EMAIL_CHECK.test(trimmed)) {
    const mailSubject = encodeURIComponent(
      `Tindak Lanjut Aspirasi MPM KM UNAND: ${subjek}`
    );
    return {
      href: `mailto:${trimmed}?subject=${mailSubject}`,
      label: 'Balas via Email',
      icon: 'mail',
    };
  }

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length >= 8) {
    const waNumber = digits.startsWith('0')
      ? `62${digits.slice(1)}`
      : digits;
    return {
      href: `https://wa.me/${waNumber}`,
      label: 'Hubungi WhatsApp',
      icon: 'chat',
    };
  }

  return null;
}

function AspirasiDetailModal({
  item,
  togglingId,
  onTogglePublik,
  onClose,
  onRequestDelete,
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!item) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [item, onClose]);

  if (!item) return null;

  const hasKontak = Boolean(String(item.kontak || '').trim());
  const paragraphs = parseParagraphs(item.isi_aspirasi);
  const contactAction = hasKontak
    ? buildContactAction(item.kontak, item.subjek)
    : null;
  const isUpdatingPublik = togglingId === item.id;

  const handleCopyKontak = async () => {
    if (!hasKontak) return;
    try {
      await navigator.clipboard.writeText(item.kontak);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-aspirasi-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[92vh] max-h-[92dvh] pb-safe sm:pb-0 flex flex-col bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200/80 login-card-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-start gap-3.5 p-5 sm:p-6 border-b border-slate-100">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200/70 text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">forum</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/80">
                #ASP-{String(item.id).padStart(4, '0')}
              </span>
              {item.tampil_publik ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-600 text-white">
                  <span className="material-symbols-outlined text-[13px]">
                    public
                  </span>
                  Tampil di Publik
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                  <span className="material-symbols-outlined text-[13px]">
                    lock
                  </span>
                  Privat (Internal Admin)
                </span>
              )}
              <span className="text-xs text-slate-500">
                {formatTanggalBerita(item.created_at, true)}
              </span>
            </div>
            <h3
              id="detail-aspirasi-title"
              className="font-display text-base sm:text-lg font-extrabold text-slate-900 leading-snug break-words"
            >
              {item.subjek}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail aspirasi"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Isi Modal */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Pengaturan Tampil Publik */}
          <div
            className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 transition-colors ${item.tampil_publik
                ? 'bg-emerald-50/70 border-emerald-200'
                : 'bg-slate-50/80 border-slate-200/80'
              }`}
          >
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <span
                  className={`material-symbols-outlined text-[17px] ${item.tampil_publik ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                >
                  {item.tampil_publik ? 'public' : 'visibility_off'}
                </span>
                {item.tampil_publik
                  ? 'Sedang Ditampilkan di Halaman Publik'
                  : 'Belum Ditampilkan di Halaman Publik'}
              </p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Jika diaktifkan, publik hanya melihat{' '}
                <strong className="text-slate-700">
                  subjek, isi aspirasi, dan tanggal kirim
                </strong>{' '}
                (nama, fakultas, &amp; kontak tetap rahasia).
              </p>
            </div>

            <button
              type="button"
              disabled={isUpdatingPublik}
              onClick={() => onTogglePublik(item)}
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 disabled:opacity-60 ${item.tampil_publik
                  ? 'bg-white border border-slate-300 hover:bg-slate-100 text-slate-700'
                  : 'bg-gradient-to-r from-[#003527] to-emerald-700 text-white shadow-sm'
                }`}
            >
              <span className="material-symbols-outlined text-[16px]">
                {item.tampil_publik ? 'visibility_off' : 'public'}
              </span>
              {isUpdatingPublik
                ? 'Memproses...'
                : item.tampil_publik
                  ? 'Sembunyikan dari Publik'
                  : 'Tampilkan di Publik'}
            </button>
          </div>

          {/* Kartu Identitas Pengirim (Khusus Admin) */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#003527] to-emerald-700 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                {getInitials(item.nama_pengirim)}
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Identitas Pengirim (Rahasia Admin)
                </p>
                <p className="text-sm font-bold text-slate-900 break-words">
                  {item.nama_pengirim}
                </p>
                {item.fakultas && (
                  <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 rounded-lg">
                    <span className="material-symbols-outlined text-[14px]">
                      school
                    </span>
                    {item.fakultas}
                  </p>
                )}
                <p className="text-xs break-all pt-0.5">
                  {hasKontak ? (
                    <span className="font-medium text-slate-700">
                      Kontak: {item.kontak}
                    </span>
                  ) : (
                    <span className="italic text-slate-400">
                      Tidak mencantumkan kontak
                    </span>
                  )}
                </p>
              </div>
            </div>

            {hasKontak && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyKontak}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]">
                    {copied ? 'check' : 'content_copy'}
                  </span>
                  {copied ? 'Disalin' : 'Salin Kontak'}
                </button>
                {contactAction && (
                  <a
                    href={contactAction.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 text-emerald-800 text-xs font-semibold transition-colors"
                  >
                    <span className="material-symbols-outlined text-[15px]">
                      {contactAction.icon}
                    </span>
                    {contactAction.label}
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Isi Aspirasi Penuh */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Isi Aspirasi &amp; Masukan Lengkap
            </p>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 space-y-3.5 text-sm sm:text-[15px] text-slate-700 leading-relaxed break-words">
              {paragraphs.length > 0 ? (
                paragraphs.map((para, idx) => (
                  <p key={idx} className="whitespace-pre-line">
                    {para}
                  </p>
                ))
              ) : (
                <p className="whitespace-pre-line">{item.isi_aspirasi}</p>
              )}
            </div>
          </div>
        </div>

        {/* Footer Modal */}
        <div className="p-4 sm:p-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => onRequestDelete(item)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200/70 text-rose-700 text-sm font-semibold transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">delete</span>
            Hapus Masukan
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#003527] to-emerald-700 text-white text-sm font-semibold shadow-md shadow-emerald-900/20 active:scale-95 transition-all"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function KelolaAspirasiPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewTab, setViewTab] = useState('semua'); // 'semua' | 'publik' | 'privat'
  const [search, setSearch] = useState('');
  const [fakultasFilter, setFakultasFilter] = useState('');
  const [topikFilter, setTopikFilter] = useState('');
  const [notification, setNotification] = useState(null);

  const [togglingId, setTogglingId] = useState(null);
  const [reordering, setReordering] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAspirasi = useCallback(async () => {
    setLoading(true);
    try {
      const { items: list } = await getAdminAspirasi();
      setItems(list);
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Memuat Aspirasi',
        message: getErrorMessage(
          err,
          'Tidak dapat memuat daftar aspirasi masuk dari server.'
        ),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAspirasi();
  }, [loadAspirasi]);

  const publikSortedItems = useMemo(() => {
    return items
      .filter((item) => item.tampil_publik)
      .slice()
      .sort((a, b) => {
        const ordA = a.urutan_publik || 0;
        const ordB = b.urutan_publik || 0;
        if (ordA !== ordB) return ordA - ordB;
        return new Date(b.created_at) - new Date(a.created_at) || b.id - a.id;
      });
  }, [items]);

  const privatCount = items.length - publikSortedItems.length;

  const fakultasTerwakiliCount = useMemo(() => {
    const set = new Set(
      items.map((item) => String(item.fakultas || '').trim()).filter(Boolean)
    );
    return set.size;
  }, [items]);

  const filteredItems = useMemo(() => {
    const baseList =
      viewTab === 'publik'
        ? publikSortedItems
        : viewTab === 'privat'
          ? items.filter((item) => !item.tampil_publik)
          : items;

    const q = search.trim().toLowerCase();
    return baseList.filter((item) => {
      if (fakultasFilter && item.fakultas !== fakultasFilter) {
        return false;
      }
      if (topikFilter && item.subjek !== topikFilter) {
        return false;
      }
      if (!q) return true;
      return [
        item.nama_pengirim,
        item.fakultas,
        item.kontak,
        item.subjek,
        item.isi_aspirasi,
        `#asp-${String(item.id).padStart(4, '0')}`,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [items, publikSortedItems, viewTab, search, fakultasFilter, topikFilter]);

  const canReorder =
    viewTab === 'publik' && !search.trim() && !fakultasFilter && !topikFilter;

  const handleTogglePublik = async (item) => {
    setTogglingId(item.id);
    try {
      const nextStatus = !item.tampil_publik;
      const response = await setAdminAspirasiPublik(item.id, nextStatus);
      const updated = response?.data;

      if (updated) {
        setItems((prev) =>
          prev.map((row) => (row.id === updated.id ? updated : row))
        );
        setSelectedItem((prev) =>
          prev && prev.id === updated.id ? updated : prev
        );
      } else {
        await loadAspirasi();
      }

      setNotification({
        type: 'success',
        title: nextStatus ? 'Ditampilkan ke Publik' : 'Disembunyikan dari Publik',
        message:
          response?.message ||
          (nextStatus
            ? 'Aspirasi kini ditampilkan di halaman publik tanpa nama pengirim.'
            : 'Aspirasi disembunyikan dari halaman publik.'),
      });
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Mengubah Status Publikasi',
        message: getErrorMessage(
          err,
          'Tidak dapat memperbarui status tampilan publik aspirasi.'
        ),
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleMoveOrder = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= publikSortedItems.length) return;

    const reordered = publikSortedItems.slice();
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);

    const orderedIds = reordered.map((x) => x.id);
    const rankMap = new Map(orderedIds.map((id, idx) => [id, idx + 1]));

    // Perbarui tampilan secara optimis lalu simpan ke server
    setItems((prev) =>
      prev.map((row) =>
        rankMap.has(row.id) ? { ...row, urutan_publik: rankMap.get(row.id) } : row
      )
    );

    setReordering(true);
    try {
      await reorderAdminAspirasiPublik(orderedIds);
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Menyimpan Urutan',
        message: getErrorMessage(err, 'Gagal memperbarui urutan tampilan publik.'),
      });
      await loadAspirasi();
    } finally {
      setReordering(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await deleteAdminAspirasi(deleteTarget.id);
      if (selectedItem?.id === deleteTarget.id) {
        setSelectedItem(null);
      }
      setDeleteTarget(null);
      setNotification({
        type: 'success',
        title: 'Berhasil',
        message: response?.message || 'Data aspirasi berhasil dihapus.',
      });
      await loadAspirasi();
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Menghapus Aspirasi',
        message: getErrorMessage(err, 'Gagal menghapus data aspirasi.'),
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="relative overflow-hidden bg-white rounded-3xl border border-emerald-900/10 p-6 sm:p-7 shadow-[0_8px_30px_-12px_rgba(0,53,39,0.08)]">
        <div
          aria-hidden="true"
          className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-gradient-to-br from-emerald-100/70 via-emerald-50/40 to-transparent blur-2xl pointer-events-none"
        />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200/80">
              <span className="material-symbols-outlined text-[14px]">
                shield_lock
              </span>
              Kotak Suara &amp; Kurasi Publik
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight pt-1">
              Kelola Aspirasi &amp; Masukan
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              Telaah aspirasi masuk, pilih dan atur urutan aspirasi yang layak
              ditampilkan di halaman publik (tanpa nama pengirim), serta bersihkan
              kiriman yang tidak relevan.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <Link
              to="/aspirasi"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
            >
              <span className="material-symbols-outlined text-[19px] text-emerald-700">
                public
              </span>
              Halaman Publik
            </Link>
            <button
              type="button"
              onClick={loadAspirasi}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 text-sm font-semibold transition-colors disabled:opacity-60"
            >
              <span
                className={`material-symbols-outlined text-[20px] ${loading ? 'animate-spin' : ''
                  }`}
              >
                refresh
              </span>
              Muat Ulang
            </button>
          </div>
        </div>
      </div>

      {/* RINGKASAN METRIK */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setViewTab('semua')}
          className="text-left bg-white rounded-2xl border border-slate-200/80 hover:border-emerald-300 p-4 sm:p-5 flex items-center gap-3.5 shadow-sm transition-colors"
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/70 text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">inbox</span>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">
              Total Aspirasi Masuk
            </p>
            <p className="font-display text-xl font-extrabold text-slate-900">
              {loading ? '...' : items.length}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setViewTab('publik')}
          className="text-left bg-white rounded-2xl border border-slate-200/80 hover:border-emerald-300 p-4 sm:p-5 flex items-center gap-3.5 shadow-sm transition-colors"
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-[22px]">public</span>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">
              Ditampilkan di Publik
            </p>
            <p className="font-display text-xl font-extrabold text-emerald-800">
              {loading ? '...' : publikSortedItems.length}
            </p>
          </div>
        </button>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex items-center gap-3.5 shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-700 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">school</span>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">
              Fakultas Pengirim
            </p>
            <p className="font-display text-xl font-extrabold text-slate-900">
              {loading ? '...' : `${fakultasTerwakiliCount} / 15`}
            </p>
          </div>
        </div>
      </div>

      {notification && (
        <NotificationBanner
          type={notification.type}
          title={notification.title}
          message={notification.message}
          onClose={() => setNotification(null)}
        />
      )}

      {/* TAB KURASI & STATUS TAMPILAN */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          {
            id: 'semua',
            label: 'Semua Aspirasi',
            count: items.length,
            icon: 'apps',
          },
          {
            id: 'publik',
            label: 'Atur Tampilan Publik',
            count: publikSortedItems.length,
            icon: 'public',
          },
          {
            id: 'privat',
            label: 'Belum Ditampilkan',
            count: privatCount,
            icon: 'lock',
          },
        ].map((tab) => {
          const active = viewTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold border transition-all ${active
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                }`}
            >
              <span className="material-symbols-outlined text-[16px]">
                {tab.icon}
              </span>
              {tab.label}
              <span
                className={`ml-0.5 px-1.5 py-0.5 rounded-md text-[11px] ${active
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-500'
                  }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {viewTab === 'publik' && (
        <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200/80 p-4 flex items-start gap-3 text-xs sm:text-sm text-emerald-950">
          <span className="material-symbols-outlined text-[20px] text-emerald-700 shrink-0 mt-0.5">
            tune
          </span>
          <div className="space-y-0.5">
            <p className="font-bold">Mode Pengaturan Tampilan Web Publik</p>
            <p className="text-xs text-emerald-900/80 leading-relaxed">
              Gunakan tombol panah atas/bawah untuk mengatur urutan tampil kartu di
              halaman publik. Hanya{' '}
              <strong>subjek, isi aspirasi, dan tanggal kirim</strong> yang
              ditampilkan ke pengunjung—nama pengirim tidak pernah ditampilkan.
            </p>
          </div>
        </div>
      )}

      {/* DAFTAR ASPIRASI */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-700">
              {loading
                ? 'Memuat daftar aspirasi...'
                : viewTab === 'publik'
                  ? `${filteredItems.length} aspirasi sedang ditampilkan di Web Publik`
                  : `${filteredItems.length} dari ${items.length} aspirasi masuk`}
            </p>
            {(fakultasFilter || topikFilter || search) && (
              <button
                type="button"
                onClick={() => {
                  setFakultasFilter('');
                  setTopikFilter('');
                  setSearch('');
                }}
                className="self-start sm:self-auto text-xs font-semibold text-emerald-700 hover:underline"
              >
                Reset filter
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            <label className="relative lg:col-span-5">
              <span className="sr-only">Cari aspirasi</span>
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-slate-400 pointer-events-none">
                search
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari pengirim, fakultas, kontak, isi..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
              />
            </label>

            <label className="lg:col-span-4">
              <span className="sr-only">Filter fakultas</span>
              <select
                value={fakultasFilter}
                onChange={(e) => setFakultasFilter(e.target.value)}
                className="w-full py-2 rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
              >
                <option value="">Semua Fakultas (15)</option>
                {DAFTAR_FAKULTAS_UNAND.map((fak) => (
                  <option key={fak} value={fak}>
                    {fak}
                  </option>
                ))}
              </select>
            </label>

            <label className="sm:col-span-2 lg:col-span-3">
              <span className="sr-only">Filter topik</span>
              <select
                value={topikFilter}
                onChange={(e) => setTopikFilter(e.target.value)}
                className="w-full py-2 rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
              >
                <option value="">Semua Subjek / Topik</option>
                {DAFTAR_TOPIK_ASPIRASI.map((topik) => (
                  <option key={topik} value={topik}>
                    {topik}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {loading ? (
          <div className="p-5 space-y-3 animate-pulse">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 bg-slate-100 rounded-2xl" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 sm:p-14 text-center">
            <span className="material-symbols-outlined text-[42px] text-slate-300">
              {viewTab === 'publik' ? 'public_off' : 'mark_chat_read'}
            </span>
            <p className="mt-2 text-sm font-semibold text-slate-600">
              {viewTab === 'publik' && publikSortedItems.length === 0
                ? 'Belum ada aspirasi yang dipilih untuk tampil di Web Publik.'
                : items.length === 0
                  ? 'Belum ada aspirasi atau masukan mahasiswa yang masuk.'
                  : 'Tidak ada aspirasi yang cocok dengan pencarian atau filter yang dipilih.'}
            </p>
            {viewTab === 'publik' && items.length > 0 && publikSortedItems.length === 0 && (
              <button
                type="button"
                onClick={() => setViewTab('semua')}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors"
              >
                Pilih dari Semua Aspirasi
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Tabel Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    {viewTab === 'publik' && (
                      <th className="px-4 py-3 font-bold w-24">Urutan</th>
                    )}
                    <th className="px-5 py-3 font-bold">Pengirim &amp; Fakultas</th>
                    <th className="px-5 py-3 font-bold">Subjek &amp; Ringkasan Isi</th>
                    <th className="px-5 py-3 font-bold">Status Publik</th>
                    <th className="px-5 py-3 font-bold">Waktu Masuk</th>
                    <th className="px-5 py-3 font-bold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item, idx) => {
                    const hasKontak = Boolean(String(item.kontak || '').trim());
                    const isUpdatingPublik = togglingId === item.id;

                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedItem(item)}
                        className="hover:bg-emerald-50/40 cursor-pointer transition-colors"
                      >
                        {viewTab === 'publik' && (
                          <td
                            className="px-4 py-4 whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1">
                              <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-900 text-xs font-extrabold flex items-center justify-center">
                                {idx + 1}
                              </span>
                              {canReorder && (
                                <div className="flex flex-col">
                                  <button
                                    type="button"
                                    disabled={idx === 0 || reordering}
                                    onClick={() => handleMoveOrder(idx, -1)}
                                    title="Geser naik"
                                    className="p-0.5 rounded hover:bg-slate-200 text-slate-600 disabled:opacity-30"
                                  >
                                    <span className="material-symbols-outlined text-[15px] block">
                                      keyboard_arrow_up
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={
                                      idx === filteredItems.length - 1 || reordering
                                    }
                                    onClick={() => handleMoveOrder(idx, 1)}
                                    title="Geser turun"
                                    className="p-0.5 rounded hover:bg-slate-200 text-slate-600 disabled:opacity-30"
                                  >
                                    <span className="material-symbols-outlined text-[15px] block">
                                      keyboard_arrow_down
                                    </span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                        )}

                        <td className="px-5 py-4 max-w-[250px]">
                          <div className="flex items-start gap-3">
                            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-800 text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                              {getInitials(item.nama_pengirim)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">
                                {item.nama_pengirim}
                              </p>
                              {item.fakultas && (
                                <p className="text-xs font-medium text-emerald-800 truncate">
                                  {item.fakultas}
                                </p>
                              )}
                              <p className="text-[11px] truncate mt-0.5">
                                {hasKontak ? (
                                  <span className="text-slate-500">{item.kontak}</span>
                                ) : (
                                  <span className="italic text-slate-400">
                                    Tanpa kontak
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 max-w-sm">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono font-bold text-emerald-700 shrink-0">
                              #ASP-{String(item.id).padStart(4, '0')}
                            </span>
                            <p className="font-semibold text-slate-900 line-clamp-1">
                              {item.subjek}
                            </p>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                            {item.isi_aspirasi}
                          </p>
                        </td>

                        <td
                          className="px-5 py-4 whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            disabled={isUpdatingPublik}
                            onClick={() => handleTogglePublik(item)}
                            title={
                              item.tampil_publik
                                ? 'Klik untuk menyembunyikan dari halaman publik'
                                : 'Klik untuk menampilkan di halaman publik'
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all disabled:opacity-60 ${item.tampil_publik
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-sm'
                                : 'bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-800 border-slate-200 hover:border-emerald-200'
                              }`}
                          >
                            <span className="material-symbols-outlined text-[15px]">
                              {item.tampil_publik ? 'public' : 'add_circle'}
                            </span>
                            {isUpdatingPublik
                              ? '...'
                              : item.tampil_publik
                                ? 'Tampil Publik'
                                : 'Tampilkan'}
                          </button>
                        </td>

                        <td className="px-5 py-4 text-slate-500 whitespace-nowrap text-xs">
                          {formatTanggalBerita(item.created_at, true)}
                        </td>

                        <td
                          className="px-5 py-4"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedItem(item)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 transition-colors"
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                visibility
                              </span>
                              Detail
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors"
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                delete
                              </span>
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Kartu Mobile */}
            <ul className="md:hidden divide-y divide-slate-100">
              {filteredItems.map((item, idx) => {
                const hasKontak = Boolean(String(item.kontak || '').trim());
                const isUpdatingPublik = togglingId === item.id;

                return (
                  <li key={item.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-800 text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                          {viewTab === 'publik'
                            ? `#${idx + 1}`
                            : getInitials(item.nama_pengirim)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-slate-900 truncate">
                            {item.nama_pengirim}
                          </p>
                          {item.fakultas && (
                            <p className="text-xs font-medium text-emerald-800 truncate">
                              {item.fakultas}
                            </p>
                          )}
                          <p className="text-[11px] truncate">
                            {hasKontak ? (
                              <span className="text-slate-500">{item.kontak}</span>
                            ) : (
                              <span className="italic text-slate-400">
                                Tanpa kontak
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md shrink-0">
                        #ASP-{String(item.id).padStart(4, '0')}
                      </span>
                    </div>

                    <div>
                      <p className="font-semibold text-sm text-slate-900 leading-snug break-words">
                        {item.subjek}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2 break-words">
                        {item.isi_aspirasi}
                      </p>
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        {formatTanggalBerita(item.created_at, true)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isUpdatingPublik}
                        onClick={() => handleTogglePublik(item)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors disabled:opacity-60 ${item.tampil_publik
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                      >
                        <span className="material-symbols-outlined text-[15px]">
                          {item.tampil_publik ? 'public' : 'add_circle'}
                        </span>
                        {item.tampil_publik ? 'Tampil Publik' : 'Tampilkan'}
                      </button>

                      {canReorder && (
                        <>
                          <button
                            type="button"
                            disabled={idx === 0 || reordering}
                            onClick={() => handleMoveOrder(idx, -1)}
                            aria-label="Geser naik"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 disabled:opacity-30"
                          >
                            <span className="material-symbols-outlined text-[16px] block">
                              arrow_upward
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={idx === filteredItems.length - 1 || reordering}
                            onClick={() => handleMoveOrder(idx, 1)}
                            aria-label="Geser turun"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 disabled:opacity-30"
                          >
                            <span className="material-symbols-outlined text-[16px] block">
                              arrow_downward
                            </span>
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          visibility
                        </span>
                        Detail
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          delete
                        </span>
                        Hapus
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      {/* MODAL DETAIL ASPIRASI */}
      <AspirasiDetailModal
        item={selectedItem}
        togglingId={togglingId}
        onTogglePublik={handleTogglePublik}
        onClose={() => setSelectedItem(null)}
        onRequestDelete={(item) => setDeleteTarget(item)}
      />

      {/* DIALOG KONFIRMASI HAPUS */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Konfirmasi Hapus Aspirasi"
        itemName={
          deleteTarget
            ? `${deleteTarget.subjek} — dari ${deleteTarget.nama_pengirim}`
            : ''
        }
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

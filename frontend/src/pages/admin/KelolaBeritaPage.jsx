import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmDeleteModal from '../../components/common/ConfirmDeleteModal';
import FormModal, {
  FieldError,
  FieldLabel,
} from '../../components/common/FormModal';
import NotificationBanner from '../../components/common/NotificationBanner';
import { getErrorMessage } from '../../services/api';
import {
  createAdminBerita,
  deleteAdminBerita,
  getAdminBerita,
  updateAdminBerita,
} from '../../services/beritaService';
import { resolveMediaUrl } from '../../utils/berandaParser';
import {
  estimateReadMinutes,
  formatTanggalBerita,
  pickBeritaVisualTheme,
} from '../../utils/beritaHelper';
import { inputClass } from '../../utils/formStyles';

// FR-ADM-04 — Kelola Berita (Web Admin - Anggota 3)

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB, selaras dengan uploadMiddleware
const FORM_ID = 'form-kelola-berita';

function toDatetimeLocalValue(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function AdminNewsThumb({ item }) {
  const [imgError, setImgError] = useState(false);
  const src = resolveMediaUrl(item.gambar_url);
  const theme = pickBeritaVisualTheme(item.judul);

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={item.judul}
        onError={() => setImgError(true)}
        className="w-16 h-12 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
      />
    );
  }

  return (
    <div
      className={`w-16 h-12 rounded-xl bg-gradient-to-br ${theme.gradient} text-secondary-fixed flex items-center justify-center shrink-0 shadow-sm`}
    >
      <span className="material-symbols-outlined text-[20px]">{theme.icon}</span>
    </div>
  );
}

function RowActions({ item, onEdit, onDelete, align = 'end' }) {
  return (
    <div
      className={`flex flex-wrap items-center gap-1.5 ${
        align === 'end' ? 'justify-end' : 'justify-start'
      }`}
    >
      <Link
        to={`/berita/${item.id}`}
        target="_blank"
        rel="noopener noreferrer"
        title="Buka halaman detail berita publik"
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">open_in_new</span>
        Lihat
      </Link>
      <button
        type="button"
        onClick={() => onEdit(item)}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">edit</span>
        Ubah
      </button>
      <button
        type="button"
        onClick={() => onDelete(item)}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">delete</span>
        Hapus
      </button>
    </div>
  );
}

export default function KelolaBeritaPage() {
  const fileInputRef = useRef(null);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tahunFilter, setTahunFilter] = useState('');
  const [notification, setNotification] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    judul: '',
    isi_berita: '',
    tanggal_publikasi: '',
  });
  const [gambarFile, setGambarFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [hapusGambar, setHapusGambar] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadBerita = useCallback(async () => {
    setLoading(true);
    try {
      const { items: list } = await getAdminBerita();
      setItems(list);
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Memuat Data Berita',
        message: getErrorMessage(err, 'Tidak dapat memuat daftar berita dari server.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBerita();
  }, [loadBerita]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const tahunOptions = useMemo(() => {
    const years = new Set();
    for (const item of items) {
      const yr = new Date(item.tanggal_publikasi).getFullYear();
      if (!Number.isNaN(yr)) years.add(yr);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (tahunFilter) {
        const yr = String(new Date(item.tanggal_publikasi).getFullYear());
        if (yr !== tahunFilter) return false;
      }
      if (!q) return true;
      return [item.judul, item.isi_berita].join(' ').toLowerCase().includes(q);
    });
  }, [items, search, tahunFilter]);

  const resetMediaState = () => {
    setGambarFile(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return '';
    });
    setHapusGambar(false);
    setDragActive(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      judul: '',
      isi_berita: '',
      tanggal_publikasi: toDatetimeLocalValue(new Date()),
    });
    resetMediaState();
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      judul: item.judul || '',
      isi_berita: item.isi_berita || '',
      tanggal_publikasi: toDatetimeLocalValue(item.tanggal_publikasi),
    });
    resetMediaState();
    setFieldErrors({});
    setModalOpen(true);
  };

  const closeModal = useCallback(() => {
    if (!saving) setModalOpen(false);
  }, [saving]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const applySelectedImage = (selected) => {
    setFieldErrors((prev) => ({ ...prev, gambar: '' }));
    if (!selected) return false;

    if (!ALLOWED_IMAGE_TYPES.includes(selected.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        gambar: 'Format gambar tidak didukung. Pilih file JPG, PNG, atau WebP.',
      }));
      return false;
    }

    if (selected.size > MAX_IMAGE_SIZE_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        gambar: 'Ukuran gambar melebihi batas maksimal 5 MB.',
      }));
      return false;
    }

    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(selected);
    });
    setGambarFile(selected);
    setHapusGambar(false);
    return true;
  };

  const handleFileChange = (e) => {
    if (!applySelectedImage(e.target.files?.[0])) {
      e.target.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    applySelectedImage(e.dataTransfer?.files?.[0]);
  };

  const handleRemoveImage = () => {
    setGambarFile(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return '';
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (editing?.gambar_url) {
      setHapusGambar(true);
    }
  };

  const validate = () => {
    const errors = {};
    const judulTrim = form.judul.trim();
    const isiTrim = form.isi_berita.trim();
    const tanggalVal = form.tanggal_publikasi.trim();

    if (!judulTrim) errors.judul = 'Judul berita wajib diisi.';
    else if (judulTrim.length > 255) errors.judul = 'Judul berita maksimal 255 karakter.';

    if (!isiTrim) errors.isi_berita = 'Isi berita wajib diisi.';
    else if (isiTrim.length < 10) errors.isi_berita = 'Isi berita minimal 10 karakter.';

    if (!tanggalVal) {
      errors.tanggal_publikasi = 'Tanggal publikasi wajib diisi.';
    } else if (Number.isNaN(new Date(tanggalVal).getTime())) {
      errors.tanggal_publikasi = 'Format tanggal publikasi tidak valid.';
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        judul: form.judul.trim(),
        isi_berita: form.isi_berita.trim(),
        tanggal_publikasi: new Date(form.tanggal_publikasi).toISOString(),
        gambar: gambarFile,
        hapus_gambar: hapusGambar,
      };

      const response = editing
        ? await updateAdminBerita(editing.id, payload)
        : await createAdminBerita(payload);

      setModalOpen(false);
      setNotification({
        type: 'success',
        title: 'Berhasil',
        message:
          response?.message ||
          (editing
            ? 'Perubahan berita berhasil disimpan.'
            : 'Berita baru berhasil dipublikasikan.'),
      });
      await loadBerita();
    } catch (err) {
      const serverFieldErrors = err?.response?.data?.fieldErrors;
      setFieldErrors((prev) => ({
        ...prev,
        ...(serverFieldErrors && typeof serverFieldErrors === 'object'
          ? serverFieldErrors
          : {}),
        _form: getErrorMessage(err, 'Gagal menyimpan data berita.'),
      }));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await deleteAdminBerita(deleteTarget.id);
      setNotification({
        type: 'success',
        title: 'Berhasil',
        message: response?.message || 'Berita berhasil dihapus.',
      });
      setDeleteTarget(null);
      await loadBerita();
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Menghapus Berita',
        message: getErrorMessage(err, 'Gagal menghapus berita.'),
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const currentImageUrl =
    previewUrl || (editing && !hapusGambar ? resolveMediaUrl(editing.gambar_url) : '');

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
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              Publikasi Parlemen
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight pt-1">
              Kelola Berita
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              Tambah, perbarui, dan hapus warta persidangan serta kegiatan MPM KM
              Universitas Andalas. Publikasi langsung tampil di halaman Berita
              Website Profil.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <Link
              to="/berita"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 text-sm font-semibold transition-colors"
            >
              <span className="material-symbols-outlined text-[19px]">public</span>
              Halaman Publik
            </Link>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#003527] to-emerald-700 text-white text-sm font-semibold shadow-md shadow-emerald-900/20 hover:-translate-y-0.5 transition-all"
            >
              <span className="material-symbols-outlined text-[20px]">post_add</span>
              Tambah Berita
            </button>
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

      {/* FILTER TAHUN */}
      {tahunOptions.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {[
            { value: '', label: 'Semua Tahun', count: items.length },
            ...tahunOptions.map((yr) => ({
              value: String(yr),
              label: `Tahun ${yr}`,
              count: items.filter(
                (i) => new Date(i.tanggal_publikasi).getFullYear() === yr
              ).length,
            })),
          ].map((opt) => {
            const active = tahunFilter === opt.value;
            return (
              <button
                key={opt.value || 'semua'}
                type="button"
                onClick={() => setTahunFilter(opt.value)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">
                  {opt.value ? 'calendar_month' : 'apps'}
                </span>
                {opt.label}
                <span className={`ml-0.5 ${active ? 'text-emerald-100' : 'text-slate-400'}`}>
                  {opt.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* TABEL & KARTU DAFTAR BERITA */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <p className="text-sm font-semibold text-slate-700">
            {loading
              ? 'Memuat daftar berita...'
              : `${filteredItems.length} dari ${items.length} berita`}
          </p>
          <label className="relative sm:w-80">
            <span className="sr-only">Cari berita</span>
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-slate-400 pointer-events-none">
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau isi berita..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
            />
          </label>
        </div>

        {loading ? (
          <div className="p-5 space-y-3 animate-pulse">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 bg-slate-100 rounded-2xl" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 sm:p-12 text-center">
            <span className="material-symbols-outlined text-[42px] text-slate-300">
              newspaper
            </span>
            <p className="mt-2 text-sm font-semibold text-slate-600">
              {items.length === 0
                ? 'Belum ada berita yang dipublikasikan. Klik "Tambah Berita" untuk membuat rilis pertama.'
                : 'Tidak ada berita yang cocok dengan filter atau pencarian ini.'}
            </p>
          </div>
        ) : (
          <>
            {/* Tabel Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-bold">Berita &amp; Ringkasan</th>
                    <th className="px-5 py-3 font-bold">Tanggal Publikasi</th>
                    <th className="px-5 py-3 font-bold">Waktu Baca</th>
                    <th className="px-5 py-3 font-bold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4 max-w-md">
                        <div className="flex items-center gap-3.5">
                          <AdminNewsThumb item={item} />
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-slate-900 line-clamp-1">
                              {item.judul}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                              {item.isi_berita}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-slate-600 whitespace-nowrap text-xs sm:text-sm">
                        {formatTanggalBerita(item.tanggal_publikasi, true)}
                      </td>
                      <td className="px-5 py-4 text-slate-500 whitespace-nowrap text-xs">
                        {estimateReadMinutes(item.isi_berita)} menit
                      </td>
                      <td className="px-5 py-4">
                        <RowActions
                          item={item}
                          onEdit={openEdit}
                          onDelete={setDeleteTarget}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Kartu Mobile */}
            <ul className="md:hidden divide-y divide-slate-100">
              {filteredItems.map((item) => (
                <li key={item.id} className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <AdminNewsThumb item={item} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 leading-snug line-clamp-2 break-words">
                        {item.judul}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatTanggalBerita(item.tanggal_publikasi, true)}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2 break-words">
                    {item.isi_berita}
                  </p>
                  <RowActions
                    item={item}
                    onEdit={openEdit}
                    onDelete={setDeleteTarget}
                    align="start"
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* MODAL TAMBAH / UBAH BERITA */}
      <FormModal
        isOpen={modalOpen}
        title={editing ? 'Ubah Berita' : 'Tambah Berita Baru'}
        subtitle="Lengkapi judul, gambar utama, tanggal publikasi, dan isi berita lengkap."
        icon="newspaper"
        formId={FORM_ID}
        submitLabel={editing ? 'Simpan Perubahan' : 'Publikasikan Berita'}
        saving={saving}
        onClose={closeModal}
      >
        <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="space-y-5">
          {fieldErrors._form && (
            <NotificationBanner type="error" message={fieldErrors._form} />
          )}

          <div>
            <FieldLabel htmlFor="berita-judul" required>
              Judul Berita
            </FieldLabel>
            <input
              id="berita-judul"
              name="judul"
              type="text"
              value={form.judul}
              onChange={handleChange}
              maxLength={255}
              placeholder="Contoh: Sidang Paripurna MPM KM UNAND Tetapkan ..."
              className={inputClass(fieldErrors.judul)}
            />
            <FieldError message={fieldErrors.judul} />
          </div>

          <div>
            <FieldLabel htmlFor="berita-tanggal" required>
              Tanggal &amp; Waktu Publikasi
            </FieldLabel>
            <input
              id="berita-tanggal"
              name="tanggal_publikasi"
              type="datetime-local"
              value={form.tanggal_publikasi}
              onChange={handleChange}
              className={inputClass(fieldErrors.tanggal_publikasi)}
            />
            <FieldError message={fieldErrors.tanggal_publikasi} />
          </div>

          {/* UNGGAH GAMBAR UTAMA */}
          <div>
            <FieldLabel htmlFor="berita-gambar">
              Gambar Utama Berita
            </FieldLabel>

            {currentImageUrl ? (
              <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
                <div className="aspect-[16/9] max-h-52 overflow-hidden bg-slate-200">
                  <img
                    src={currentImageUrl}
                    alt="Pratinjau gambar berita"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3 flex flex-wrap items-center justify-between gap-2 bg-white border-t border-slate-100">
                  <span className="text-xs text-slate-500 truncate max-w-[220px]">
                    {gambarFile ? gambarFile.name : 'Gambar tersimpan saat ini'}
                  </span>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="berita-gambar"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold cursor-pointer transition-colors"
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        upload
                      </span>
                      Ganti Gambar
                    </label>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors"
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        delete
                      </span>
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <label
                htmlFor="berita-gambar"
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={`flex items-center gap-3.5 p-4 rounded-2xl border-2 border-dashed cursor-pointer transition-colors ${
                  dragActive
                    ? 'border-emerald-500 bg-emerald-50'
                    : fieldErrors.gambar
                      ? 'border-rose-300 bg-rose-50/40'
                      : 'border-slate-200 bg-slate-50/60 hover:border-emerald-300 hover:bg-emerald-50/40'
                }`}
              >
                <span className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/70 text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]">
                    add_photo_alternate
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-800">
                    Klik atau seret gambar utama ke sini
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    Opsional · Format JPG, PNG, atau WebP, maksimal 5 MB (disarankan rasio 16:9)
                  </span>
                </span>
              </label>
            )}

            <input
              id="berita-gambar"
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="sr-only"
            />
            <FieldError message={fieldErrors.gambar} />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="berita-isi"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700"
              >
                Isi Berita Lengkap
                <span className="text-rose-600 ml-0.5">*</span>
              </label>
              <span className="text-[11px] text-slate-400">
                Pisahkan paragraf dengan satu baris kosong
              </span>
            </div>
            <textarea
              id="berita-isi"
              name="isi_berita"
              rows={8}
              value={form.isi_berita}
              onChange={handleChange}
              placeholder="Tuliskan isi berita atau rilis kegiatan MPM KM Universitas Andalas secara lengkap..."
              className={`${inputClass(fieldErrors.isi_berita)} leading-relaxed`}
            />
            <FieldError message={fieldErrors.isi_berita} />
          </div>
        </form>
      </FormModal>

      {/* DIALOG KONFIRMASI HAPUS */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Konfirmasi Hapus Berita"
        itemName={deleteTarget?.judul}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

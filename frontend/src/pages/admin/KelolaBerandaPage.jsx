import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { InstagramIcon } from '../../components/beranda/SocialIcons';
import NotificationBanner from '../../components/common/NotificationBanner';
import { useBeranda } from '../../context/BerandaContext';
import { MOCK_PROKER_UNGGULAN } from '../../data/berandaMockData';
import { getErrorMessage } from '../../services/api';
import {
  getAdminBeranda,
  updateAdminBeranda,
} from '../../services/berandaService';
import {
  parseKontak,
  parseMisiItems,
  parseParagraphs,
  resolveMediaUrl,
} from '../../utils/berandaParser';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_PROKER_ITEMS = 6;

function SectionHeader({ icon, badge, title, subtitle }) {
  return (
    <div className="flex items-start gap-3.5 pb-5 border-b border-slate-100">
      <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-primary flex items-center justify-center shrink-0">
        <span className="material-symbols-outlined text-[20px]">{icon}</span>
      </div>
      <div className="min-w-0 flex-1">
        {badge && (
          <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
            {badge}
          </span>
        )}
        <h3 className="font-display text-base font-bold text-slate-900 leading-snug">
          {title}
        </h3>
        {subtitle && (
          <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

const EMPTY_FORM = {
  judul: '',
  deskripsi_mpm: '',
  visi: '',
  misi: '',
  kontak: '',
  periode_aktif: 'Periode 2025/2026',
  instagram_handle: '@mpmkmunand',
  instagram_url: 'https://www.instagram.com/mpmkmunand',
  instagram_deskripsi: '',
};

export default function KelolaBerandaPage() {
  const { refreshBeranda } = useBeranda();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [prokerList, setProkerList] = useState(MOCK_PROKER_UNGGULAN);
  const [savedSnapshot, setSavedSnapshot] = useState({
    ...EMPTY_FORM,
    prokerJson: JSON.stringify(MOCK_PROKER_UNGGULAN),
  });
  const [currentImageUrl, setCurrentImageUrl] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const loadBeranda = async () => {
    setLoading(true);
    setNotification(null);
    try {
      const data = await getAdminBeranda();
      if (data) {
        const initialForm = {
          judul: data.judul || '',
          deskripsi_mpm: data.deskripsi_mpm || '',
          visi: data.visi || '',
          misi: data.misi || '',
          kontak: data.kontak || '',
          periode_aktif: data.periode_aktif || 'Periode 2025/2026',
          instagram_handle: data.instagram_handle || '@mpmkmunand',
          instagram_url:
            data.instagram_url || 'https://www.instagram.com/mpmkmunand',
          instagram_deskripsi: data.instagram_deskripsi || '',
        };
        const initialProker =
          Array.isArray(data.proker_unggulan) && data.proker_unggulan.length > 0
            ? data.proker_unggulan
            : MOCK_PROKER_UNGGULAN;

        setForm(initialForm);
        setProkerList(initialProker);
        setSavedSnapshot({
          ...initialForm,
          prokerJson: JSON.stringify(initialProker),
        });
        setCurrentImageUrl(data.gambar_utama || '');
        setUpdatedAt(data.updated_at || null);
      }
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Memuat Data',
        message: getErrorMessage(
          err,
          'Tidak dapat memuat data Beranda dari server.'
        ),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBeranda();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const isDirty = useMemo(() => {
    return (
      Boolean(selectedFile) ||
      form.judul !== savedSnapshot.judul ||
      form.deskripsi_mpm !== savedSnapshot.deskripsi_mpm ||
      form.visi !== savedSnapshot.visi ||
      form.misi !== savedSnapshot.misi ||
      form.kontak !== savedSnapshot.kontak ||
      form.periode_aktif !== savedSnapshot.periode_aktif ||
      form.instagram_handle !== savedSnapshot.instagram_handle ||
      form.instagram_url !== savedSnapshot.instagram_url ||
      form.instagram_deskripsi !== savedSnapshot.instagram_deskripsi ||
      JSON.stringify(prokerList) !== savedSnapshot.prokerJson
    );
  }, [form, prokerList, savedSnapshot, selectedFile]);

  const detectedParagraphs = useMemo(
    () => parseParagraphs(form.deskripsi_mpm),
    [form.deskripsi_mpm]
  );
  const detectedMisi = useMemo(() => parseMisiItems(form.misi), [form.misi]);
  const detectedKontak = useMemo(() => parseKontak(form.kontak), [form.kontak]);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleProkerChange = (index, field, value) => {
    setProkerList((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
  };

  const handleAddProker = () => {
    if (prokerList.length >= MAX_PROKER_ITEMS) return;
    const nextNum = String(prokerList.length + 1).padStart(2, '0');
    setProkerList((prev) => [
      ...prev,
      {
        id: `proker-${Date.now()}`,
        nomor: nextNum,
        komisi: '',
        judul: '',
        deskripsi: '',
        keterangan: '',
      },
    ]);
  };

  const handleRemoveProker = (index) => {
    setProkerList((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((item, idx) => ({
          ...item,
          nomor: String(idx + 1).padStart(2, '0'),
        }))
    );
  };

  const applySelectedFile = (file) => {
    setFieldErrors((prev) => ({ ...prev, gambar_utama: '' }));
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        gambar_utama:
          'Format gambar tidak didukung. Pilih file JPG, PNG, atau WebP.',
      }));
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        gambar_utama: 'Ukuran gambar melebihi batas maksimal 5 MB.',
      }));
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileChange = (e) => {
    applySelectedFile(e.target.files?.[0]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      applySelectedFile(droppedFile);
    }
  };

  const handleCancelNewImage = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl('');
    setFieldErrors((prev) => ({ ...prev, gambar_utama: '' }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!form.judul.trim()) {
      errors.judul = 'Judul beranda wajib diisi.';
    } else if (form.judul.trim().length > 255) {
      errors.judul = 'Judul beranda maksimal 255 karakter.';
    }
    if (!form.deskripsi_mpm.trim()) {
      errors.deskripsi_mpm = 'Deskripsi profil MPM wajib diisi.';
    }
    if (!form.visi.trim()) {
      errors.visi = 'Visi wajib diisi.';
    }
    if (!form.misi.trim()) {
      errors.misi = 'Misi wajib diisi.';
    }
    if (!form.kontak.trim()) {
      errors.kontak = 'Informasi kontak wajib diisi.';
    }
    if (
      form.instagram_url.trim() &&
      !/^https?:\/\/.+/i.test(form.instagram_url.trim())
    ) {
      errors.instagram_url =
        'URL Instagram harus diawali dengan https:// atau http://.';
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNotification(null);

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setNotification({
        type: 'error',
        title: 'Validasi Gagal',
        message: 'Mohon periksa kembali kolom yang ditandai merah.',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSaving(true);
    try {
      const cleanedProker = prokerList
        .filter((item) => item.judul.trim() || item.deskripsi.trim())
        .map((item, idx) => ({
          ...item,
          nomor: String(idx + 1).padStart(2, '0'),
        }));

      const response = await updateAdminBeranda({
        ...form,
        proker_unggulan: cleanedProker,
        gambarFile: selectedFile,
      });

      const updated = response?.data;
      if (updated) {
        const syncedForm = {
          judul: updated.judul || '',
          deskripsi_mpm: updated.deskripsi_mpm || '',
          visi: updated.visi || '',
          misi: updated.misi || '',
          kontak: updated.kontak || '',
          periode_aktif: updated.periode_aktif || 'Periode 2025/2026',
          instagram_handle: updated.instagram_handle || '@mpmkmunand',
          instagram_url:
            updated.instagram_url || 'https://www.instagram.com/mpmkmunand',
          instagram_deskripsi: updated.instagram_deskripsi || '',
        };
        const syncedProker = Array.isArray(updated.proker_unggulan)
          ? updated.proker_unggulan
          : cleanedProker;

        setForm(syncedForm);
        setProkerList(syncedProker);
        setSavedSnapshot({
          ...syncedForm,
          prokerJson: JSON.stringify(syncedProker),
        });
        setCurrentImageUrl(updated.gambar_utama || '');
        setUpdatedAt(updated.updated_at || null);
      }

      handleCancelNewImage();
      await refreshBeranda();

      setNotification({
        type: 'success',
        title: 'Berhasil Disimpan',
        message:
          response?.message || 'Perubahan konten Beranda berhasil disimpan.',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Menyimpan Perubahan',
        message: getErrorMessage(
          err,
          'Gagal memperbarui data Beranda. Silakan coba kembali.'
        ),
      });
    } finally {
      setSaving(false);
    }
  };

  const inputBaseClass = (hasError) =>
    `block w-full rounded-2xl text-sm text-slate-900 bg-slate-50/70 px-4 py-3 outline-none transition-all duration-200 placeholder:text-slate-400 hover:bg-slate-50 focus:bg-white ${
      hasError
        ? 'border border-rose-400 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/15'
        : 'border border-slate-200/90 hover:border-slate-300 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15'
    }`;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-7 shadow-sm animate-pulse">
          <div className="h-5 bg-slate-200 rounded-lg w-48 mb-3" />
          <div className="h-4 bg-slate-100 rounded-lg w-80" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/80 p-7 shadow-sm space-y-5 animate-pulse">
            <div className="h-12 bg-slate-100 rounded-2xl" />
            <div className="h-32 bg-slate-100 rounded-2xl" />
            <div className="h-28 bg-slate-100 rounded-2xl" />
          </div>
          <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/80 p-7 shadow-sm space-y-4 animate-pulse">
            <div className="aspect-[4/3] bg-slate-100 rounded-2xl" />
            <div className="h-11 bg-slate-200 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* BANNER PENGANTAR MODERN */}
      <div className="relative overflow-hidden bg-white rounded-3xl border border-emerald-900/10 p-6 sm:p-7 shadow-[0_8px_30px_-12px_rgba(0,53,39,0.08)]">
        <div
          aria-hidden="true"
          className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-gradient-to-br from-emerald-100/70 via-amber-50/50 to-transparent blur-2xl pointer-events-none"
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200/80">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                Konten Utama Publik
              </span>
              {isDirty ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Perubahan Belum Disimpan
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                  <span className="material-symbols-outlined text-[14px] text-emerald-600">
                    check_circle
                  </span>
                  Tersinkronisasi
                </span>
              )}
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight pt-1">
              Pengelolaan Konten Halaman Beranda
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              Kelola Hero Editorial, Periode Aktif, Profil &amp; Visi-Misi,
              Program Kerja Unggulan, Highlight Instagram, serta kontak resmi
              MPM KM Universitas Andalas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {updatedAt && (
              <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs">
                <span className="material-symbols-outlined text-[18px] text-emerald-700">
                  schedule
                </span>
                <div className="leading-tight">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Pembaruan Terakhir
                  </span>
                  <span className="font-bold text-slate-700">
                    {new Date(updatedAt).toLocaleString('id-ID', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                </div>
              </div>
            )}

            <Link
              to="/"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 text-emerald-800 text-xs font-bold transition-colors"
            >
              <span className="material-symbols-outlined text-[17px]">
                visibility
              </span>
              <span>Pratinjau Beranda</span>
            </Link>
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

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* KOLOM KIRI: KARTU MODULAR KONTEN BERANDA */}
        <div className="lg:col-span-8 space-y-6">
          {/* BAGIAN 01: HERO, PERIODE AKTIF & PROFIL LEMBAGA */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-6">
            <SectionHeader
              icon="article"
              badge="Bagian 01"
              title="Hero Editorial, Periode Aktif & Profil"
              subtitle="Ditampilkan pada Navbar, Hero Section, dan seksi Tentang Kami di halaman Beranda."
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-1">
                <label
                  htmlFor="periode_aktif"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
                >
                  Label Periode Aktif
                </label>
                <input
                  id="periode_aktif"
                  name="periode_aktif"
                  type="text"
                  maxLength={80}
                  value={form.periode_aktif}
                  onChange={handleFieldChange}
                  placeholder="Periode 2025/2026"
                  className={inputBaseClass(false)}
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="judul"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700"
                  >
                    Judul Utama (Hero) <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-500">
                    {form.judul.length} / 255
                  </span>
                </div>
                <input
                  id="judul"
                  name="judul"
                  type="text"
                  maxLength={255}
                  value={form.judul}
                  onChange={handleFieldChange}
                  placeholder="Parlemen Berintegritas Mengawal Aspirasi Mahasiswa Andalas"
                  className={inputBaseClass(Boolean(fieldErrors.judul))}
                />
                {fieldErrors.judul && (
                  <p className="mt-1.5 text-xs font-semibold text-rose-600">
                    {fieldErrors.judul}
                  </p>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="deskripsi_mpm"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700"
                >
                  Deskripsi / Profil MPM KM UNAND{' '}
                  <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md">
                  {detectedParagraphs.length} Paragraf
                </span>
              </div>
              <textarea
                id="deskripsi_mpm"
                name="deskripsi_mpm"
                rows={5}
                value={form.deskripsi_mpm}
                onChange={handleFieldChange}
                placeholder="Tuliskan penjelasan lengkap tentang MPM KM Universitas Andalas..."
                className={inputBaseClass(Boolean(fieldErrors.deskripsi_mpm))}
              />
              {fieldErrors.deskripsi_mpm && (
                <p className="mt-1.5 text-xs font-semibold text-rose-600">
                  {fieldErrors.deskripsi_mpm}
                </p>
              )}
            </div>
          </section>

          {/* BAGIAN 02: VISI & MISI (SPLIT CARD) */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-6">
            <SectionHeader
              icon="visibility"
              badge="Bagian 02"
              title="Blok Misi & Visi (Split Card)"
              subtitle="Misi tampil di panel kiri hijau (#145335) dan Visi tampil di panel kanan emas (#F5A623)."
            />

            <div>
              <label
                htmlFor="visi"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
              >
                Visi MPM KM UNAND <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="visi"
                name="visi"
                rows={3}
                value={form.visi}
                onChange={handleFieldChange}
                placeholder="Tuliskan visi utama MPM KM Universitas Andalas..."
                className={inputBaseClass(Boolean(fieldErrors.visi))}
              />
              {fieldErrors.visi && (
                <p className="mt-1.5 text-xs font-semibold text-rose-600">
                  {fieldErrors.visi}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="misi"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700"
                >
                  Poin-Poin Misi <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md">
                  {detectedMisi.length} Poin Misi
                </span>
              </div>
              <textarea
                id="misi"
                name="misi"
                rows={5}
                value={form.misi}
                onChange={handleFieldChange}
                placeholder="Judul Poin: Penjelasan singkat (1 baris per poin)"
                className={inputBaseClass(Boolean(fieldErrors.misi))}
              />
              {fieldErrors.misi && (
                <p className="mt-1.5 text-xs font-semibold text-rose-600">
                  {fieldErrors.misi}
                </p>
              )}
            </div>
          </section>

          {/* BAGIAN 03: PROGRAM KERJA UNGGULAN (DINAMIS 1-6 KARTU) */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
                    Bagian 03
                  </span>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Program Kerja Unggulan ({prokerList.length}/{MAX_PROKER_ITEMS})
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Tampil pada grid 3 kolom Program Kerja Unggulan di halaman Beranda.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={prokerList.length >= MAX_PROKER_ITEMS}
                onClick={handleAddProker}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-secondary text-white text-xs font-bold shadow-sm transition-all disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Proker</span>
              </button>
            </div>

            <div className="space-y-4">
              {prokerList.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-extrabold text-primary">
                      <span className="w-6 h-6 rounded-lg bg-primary text-white text-[11px] flex items-center justify-center">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>Program Kerja #{idx + 1}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleRemoveProker(idx)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                        Judul Program Kerja
                      </label>
                      <input
                        type="text"
                        value={item.judul}
                        onChange={(e) =>
                          handleProkerChange(idx, 'judul', e.target.value)
                        }
                        placeholder="Contoh: Sidang Umum KM UNAND"
                        className="block w-full rounded-xl text-sm bg-white px-3.5 py-2 border border-slate-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                        Tag Komisi / Penyelenggara
                      </label>
                      <input
                        type="text"
                        value={item.komisi}
                        onChange={(e) =>
                          handleProkerChange(idx, 'komisi', e.target.value)
                        }
                        placeholder="Contoh: Komisi I — Legislasi & Hukum"
                        className="block w-full rounded-xl text-sm bg-white px-3.5 py-2 border border-slate-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Deskripsi Singkat
                    </label>
                    <textarea
                      rows={2}
                      value={item.deskripsi}
                      onChange={(e) =>
                        handleProkerChange(idx, 'deskripsi', e.target.value)
                      }
                      placeholder="Ringkasan tujuan dan pelaksanaan program kerja..."
                      className="block w-full rounded-xl text-sm bg-white px-3.5 py-2 border border-slate-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Info Cakupan / Keterangan Bawah
                    </label>
                    <input
                      type="text"
                      value={item.keterangan}
                      onChange={(e) =>
                        handleProkerChange(idx, 'keterangan', e.target.value)
                      }
                      placeholder="Contoh: Cakupan: 15 Fakultas & Seluruh UKM"
                      className="block w-full rounded-xl text-sm bg-white px-3.5 py-2 border border-slate-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* BAGIAN 04: HIGHLIGHT INSTAGRAM RESMI */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <div className="flex items-start gap-3.5 pb-5 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-primary flex items-center justify-center shrink-0">
                <InstagramIcon className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
                  Bagian 04
                </span>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Highlight Instagram Resmi
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Mengatur tautan akun Instagram dan teks ajakan pada seksi Instagram Beranda serta ikon sosial Footer.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="instagram_handle"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
                >
                  Handle Instagram
                </label>
                <input
                  id="instagram_handle"
                  name="instagram_handle"
                  type="text"
                  value={form.instagram_handle}
                  onChange={handleFieldChange}
                  placeholder="@mpmkmunand"
                  className={inputBaseClass(false)}
                />
              </div>

              <div>
                <label
                  htmlFor="instagram_url"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
                >
                  URL Profil Instagram
                </label>
                <input
                  id="instagram_url"
                  name="instagram_url"
                  type="url"
                  value={form.instagram_url}
                  onChange={handleFieldChange}
                  placeholder="https://www.instagram.com/mpmkmunand"
                  className={inputBaseClass(Boolean(fieldErrors.instagram_url))}
                />
                {fieldErrors.instagram_url && (
                  <p className="mt-1.5 text-xs font-semibold text-rose-600">
                    {fieldErrors.instagram_url}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="instagram_deskripsi"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
              >
                Deskripsi Ajakan Instagram
              </label>
              <textarea
                id="instagram_deskripsi"
                name="instagram_deskripsi"
                rows={3}
                value={form.instagram_deskripsi}
                onChange={handleFieldChange}
                placeholder="Ikuti dokumentasi sidang paripurna dan kegiatan MPM KM UNAND..."
                className={inputBaseClass(false)}
              />
            </div>
          </section>

          {/* BAGIAN 05: KONTAK RESMI SEKRETARIAT */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <SectionHeader
              icon="contact_mail"
              badge="Bagian 05"
              title="Informasi Kontak Resmi Sekretariat"
              subtitle="Otomatis disinkronkan ke bagian Footer dan tautan surel resmi di Beranda."
            />

            <div>
              <label
                htmlFor="kontak"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
              >
                Detail Kontak Resmi <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="kontak"
                name="kontak"
                rows={4}
                value={form.kontak}
                onChange={handleFieldChange}
                placeholder={'Alamat: Gedung PKM Lt. 2, Kampus Limau Manis, Padang\nJam Layanan: Senin - Jumat, 09.00 - 17.00 WIB\nEmail: mpm@km.unand.ac.id\nTelepon: +62 812-6789-0123'}
                className={inputBaseClass(Boolean(fieldErrors.kontak))}
              />

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {[
                  { label: 'Alamat', ok: Boolean(detectedKontak.alamat) },
                  { label: 'Jam Layanan', ok: Boolean(detectedKontak.jamLayanan) },
                  { label: 'Email', ok: Boolean(detectedKontak.email) },
                  { label: 'Telepon', ok: Boolean(detectedKontak.telepon) },
                ].map((attr) => (
                  <span
                    key={attr.label}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                      attr.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">
                      {attr.ok ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                    {attr.label}:
                  </span>
                ))}
              </div>

              {fieldErrors.kontak && (
                <p className="mt-1.5 text-xs font-semibold text-rose-600">
                  {fieldErrors.kontak}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* KOLOM KANAN: MEDIA GAMBAR HERO, SINKRONISASI MODUL & SIMPAN */}
        <div className="lg:col-span-4 space-y-6">
          {/* KARTU MEDIA GAMBAR UTAMA */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
                  Latar Hero Section
                </span>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Gambar Utama Beranda
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  JPG, PNG, atau WebP • Maks. 5 MB
                </p>
              </div>
              <span className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/70 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[19px]">
                  photo_library
                </span>
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Gambar Aktif Saat Ini
                </span>
                {currentImageUrl && (
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                    Tersimpan
                  </span>
                )}
              </div>

              <div className="aspect-[16/10] w-full rounded-2xl overflow-hidden border border-slate-200 bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center relative group">
                {currentImageUrl ? (
                  <img
                    src={resolveMediaUrl(currentImageUrl)}
                    alt="Gambar utama Beranda saat ini"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="text-center p-5 text-slate-400">
                    <span className="material-symbols-outlined text-[30px] block mb-1">
                      image
                    </span>
                    <p className="text-xs font-semibold text-slate-500">
                      Menggunakan Foto Kampus UNAND Default
                    </p>
                  </div>
                )}
              </div>
            </div>

            {previewUrl && selectedFile && (
              <div className="space-y-2.5 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    Pratinjau Gambar Baru
                  </span>
                  <button
                    type="button"
                    onClick={handleCancelNewImage}
                    className="text-xs font-bold text-rose-600 hover:underline"
                  >
                    Batalkan
                  </button>
                </div>

                <div className="aspect-[16/10] w-full rounded-2xl overflow-hidden ring-2 ring-emerald-500 ring-offset-2 shadow-md">
                  <img
                    src={previewUrl}
                    alt="Pratinjau gambar baru"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-xs">
                  <span className="font-semibold text-emerald-900 truncate">
                    {selectedFile.name}
                  </span>
                  <span className="font-bold text-emerald-700 shrink-0">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                  </span>
                </div>
              </div>
            )}

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`rounded-2xl border-2 border-dashed transition-all duration-200 ${
                dragActive
                  ? 'border-emerald-500 bg-emerald-50 scale-[1.01]'
                  : 'border-emerald-300/80 bg-emerald-50/40 hover:bg-emerald-50/80 hover:border-emerald-400'
              }`}
            >
              <label
                htmlFor="gambar_utama"
                className="cursor-pointer flex flex-col items-center justify-center p-4 text-center"
              >
                <span className="w-10 h-10 rounded-xl bg-white border border-emerald-200 text-emerald-700 flex items-center justify-center shadow-sm mb-2">
                  <span className="material-symbols-outlined text-[20px]">
                    cloud_upload
                  </span>
                </span>
                <span className="text-xs font-bold text-emerald-900">
                  {selectedFile
                    ? 'Ganti Pilihan Gambar'
                    : 'Pilih atau Seret Foto Hero'}
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5">
                  Disarankan rasio landscape (16:9)
                </span>
              </label>

              <input
                ref={fileInputRef}
                id="gambar_utama"
                name="gambar_utama"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </div>

            {fieldErrors.gambar_utama && (
              <p className="text-xs font-semibold text-rose-600">
                {fieldErrors.gambar_utama}
              </p>
            )}
          </section>

          {/* KARTU INFO SEKSI OTOMATIS BERANDA */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Seksi Tersinkronisasi Otomatis
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Beberapa blok di halaman Beranda mengambil data langsung dari modul
              terkait:
            </p>
            <div className="space-y-2 pt-1">
              <Link
                to="/admin/kepengurusan"
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 hover:border-emerald-300 text-xs font-semibold text-slate-700 hover:text-primary transition-colors"
              >
                <span>Pimpinan MPM (Ketua &amp; Wakil)</span>
                <span className="material-symbols-outlined text-[16px]">
                  arrow_forward
                </span>
              </Link>
              <Link
                to="/admin/berita"
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 hover:border-emerald-300 text-xs font-semibold text-slate-700 hover:text-primary transition-colors"
              >
                <span>3 Berita &amp; Publikasi Terbaru</span>
                <span className="material-symbols-outlined text-[16px]">
                  arrow_forward
                </span>
              </Link>
            </div>
          </section>

          {/* KARTU PANEL PUBLIKASI & AKSI SIMPAN */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-3.5">
            <button
              type="submit"
              disabled={saving}
              className="btn-shimmer relative overflow-hidden w-full h-12 inline-flex items-center justify-center gap-2 px-5 rounded-2xl bg-gradient-to-r from-[#003527] via-emerald-700 to-[#0a6b4f] text-white font-semibold text-sm shadow-lg shadow-emerald-900/25 hover:shadow-xl hover:shadow-emerald-900/30 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all duration-200 disabled:opacity-65 disabled:cursor-not-allowed"
            >
              {saving ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Menyimpan Perubahan...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[19px]">
                    save
                  </span>
                  <span>Simpan Perubahan</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => {
                handleCancelNewImage();
                loadBeranda();
              }}
              className="w-full h-11 inline-flex items-center justify-center gap-1.5 px-4 rounded-2xl border border-slate-200/90 bg-slate-50/70 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[16px]">
                refresh
              </span>
              <span>Muat Ulang Data Tersimpan</span>
            </button>
          </section>
        </div>
      </form>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import NotificationBanner from '../../components/common/NotificationBanner';
import { useBeranda } from '../../context/BerandaContext';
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

export default function KelolaBerandaPage() {
  const { refreshBeranda } = useBeranda();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    judul: '',
    deskripsi_mpm: '',
    visi: '',
    misi: '',
    kontak: '',
  });
  const [savedSnapshot, setSavedSnapshot] = useState({
    judul: '',
    deskripsi_mpm: '',
    visi: '',
    misi: '',
    kontak: '',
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
        const initial = {
          judul: data.judul || '',
          deskripsi_mpm: data.deskripsi_mpm || '',
          visi: data.visi || '',
          misi: data.misi || '',
          kontak: data.kontak || '',
        };
        setForm(initial);
        setSavedSnapshot(initial);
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
      form.kontak !== savedSnapshot.kontak
    );
  }, [form, savedSnapshot, selectedFile]);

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
        message: 'Mohon lengkapi seluruh kolom wajib yang ditandai merah.',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSaving(true);
    try {
      const response = await updateAdminBeranda({
        ...form,
        gambarFile: selectedFile,
      });

      const updated = response?.data;
      if (updated) {
        const synced = {
          judul: updated.judul || '',
          deskripsi_mpm: updated.deskripsi_mpm || '',
          visi: updated.visi || '',
          misi: updated.misi || '',
          kontak: updated.kontak || '',
        };
        setForm(synced);
        setSavedSnapshot(synced);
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
          className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-gradient-to-br from-emerald-100/70 via-emerald-50/40 to-transparent blur-2xl pointer-events-none"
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
              Kelola informasi utama parlemen mahasiswa, arah strategis Visi &amp;
              Misi, visual Hero, serta kontak sekretariat yang tampil langsung di
              Website Profil Publik.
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
          {/* KARTU 1: HERO & PROFIL LEMBAGA */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-6">
            <SectionHeader
              icon="article"
              badge="Bagian 01"
              title="Tajuk Utama & Profil Kelembagaan"
              subtitle="Ditampilkan pada Hero Section dan bagian Tentang Lembaga di halaman depan."
            />

            {/* Judul */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="judul"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700"
                >
                  Judul Utama (Hero) <span className="text-rose-500">*</span>
                </label>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                    form.judul.length > 230
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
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
                placeholder="Contoh: Parlemen Berintegritas, Mengawal Aspirasi Mahasiswa Andalas"
                className={inputBaseClass(Boolean(fieldErrors.judul))}
              />
              {fieldErrors.judul && (
                <p className="mt-1.5 text-xs font-semibold text-rose-600 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px]">
                    error
                  </span>
                  {fieldErrors.judul}
                </p>
              )}
            </div>

            {/* Deskripsi MPM */}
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
                placeholder="Tuliskan penjelasan lengkap tentang kedudukan dan peran MPM KM Universitas Andalas..."
                className={inputBaseClass(Boolean(fieldErrors.deskripsi_mpm))}
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Pisahkan antarparagraf dengan satu baris kosong agar otomatis
                tersusun rapi di halaman publik.
              </p>
              {fieldErrors.deskripsi_mpm && (
                <p className="mt-1.5 text-xs font-semibold text-rose-600 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px]">
                    error
                  </span>
                  {fieldErrors.deskripsi_mpm}
                </p>
              )}
            </div>
          </section>

          {/* KARTU 2: VISI & PILAR MISI */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-6">
            <SectionHeader
              icon="visibility"
              badge="Bagian 02"
              title="Visi & Pilar Misi Parlemen"
              subtitle="Arah strategis kelembagaan yang ditampilkan pada Bento Card Visi & Misi."
            />

            {/* Visi */}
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
                <p className="mt-1.5 text-xs font-semibold text-rose-600 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px]">
                    error
                  </span>
                  {fieldErrors.visi}
                </p>
              )}
            </div>

            {/* Misi */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="misi"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700"
                >
                  Poin-Poin Misi <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md">
                  {detectedMisi.length} Pilar Misi
                </span>
              </div>
              <textarea
                id="misi"
                name="misi"
                rows={6}
                value={form.misi}
                onChange={handleFieldChange}
                placeholder={
                  'Penguatan Legislasi: Perumusan regulasi yang adaptif...\nPengawasan Konstruktif: Melakukan pengawasan independen...'
                }
                className={inputBaseClass(Boolean(fieldErrors.misi))}
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Tulis 1 poin misi per baris dengan format{' '}
                <code className="px-1.5 py-0.5 bg-slate-100 rounded-md font-semibold text-slate-700">
                  Judul Pilar: Penjelasan singkat
                </code>
                .
              </p>

              {/* Live Preview Chip Pilar Misi */}
              {detectedMisi.length > 0 && (
                <div className="mt-3 p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200/60">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 mb-2">
                    Pratinjau Kartu Pilar Misi ({detectedMisi.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {detectedMisi.map((item) => (
                      <span
                        key={item.number}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-emerald-200/80 text-xs font-semibold text-slate-700 shadow-sm"
                      >
                        <span className="w-4 h-4 rounded-md bg-primary text-white text-[10px] font-bold flex items-center justify-center">
                          {item.number}
                        </span>
                        <span className="truncate max-w-[180px]">
                          {item.title}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {fieldErrors.misi && (
                <p className="mt-1.5 text-xs font-semibold text-rose-600 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px]">
                    error
                  </span>
                  {fieldErrors.misi}
                </p>
              )}
            </div>
          </section>

          {/* KARTU 3: KONTAK RESMI SEKRETARIAT */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-6">
            <SectionHeader
              icon="contact_mail"
              badge="Bagian 03"
              title="Informasi Kontak Resmi Sekretariat"
              subtitle="Otomatis disinkronkan ke kartu Layanan Informasi di Beranda dan bagian Footer publik."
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
                placeholder={
                  'Alamat: Gedung PKM Lt. 2, Kampus Limau Manis, Padang\nJam Layanan: Senin - Jumat, 09.00 - 17.00 WIB\nEmail: mpm@km.unand.ac.id\nTelepon: +62 812-6789-0123'
                }
                className={inputBaseClass(Boolean(fieldErrors.kontak))}
              />

              {/* Indikator atribut kontak yang berhasil dikenali */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {[
                  { label: 'Alamat', ok: Boolean(detectedKontak.alamat) },
                  {
                    label: 'Jam Layanan',
                    ok: Boolean(detectedKontak.jamLayanan),
                  },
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
                <p className="mt-1.5 text-xs font-semibold text-rose-600 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px]">
                    error
                  </span>
                  {fieldErrors.kontak}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* KOLOM KANAN: MEDIA GAMBAR UTAMA & PANEL AKSI (Scroll menyatu mulus tanpa sticky tersendat) */}
        <div className="lg:col-span-4 space-y-6">
          {/* KARTU MEDIA GAMBAR UTAMA */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
                  Media Visual
                </span>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Gambar Utama Hero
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

            {/* Pratinjau Gambar Saat Ini (Sebelum Dipilih) */}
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

              <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-slate-200 bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center relative group">
                {currentImageUrl ? (
                  <img
                    src={resolveMediaUrl(currentImageUrl)}
                    alt="Gambar utama Beranda saat ini"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="text-center p-5 text-slate-400">
                    <div className="w-12 h-12 mx-auto mb-2 rounded-2xl bg-white border border-slate-200/80 flex items-center justify-center text-slate-400 shadow-sm">
                      <span className="material-symbols-outlined text-[26px]">
                        image
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-500">
                      Visual Standar Aktif
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Unggah foto untuk mengganti tampilan Hero
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Pratinjau Gambar Baru (Sesudah Dipilih) */}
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
                    className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline"
                  >
                    <span className="material-symbols-outlined text-[15px]">
                      close
                    </span>
                    Batalkan
                  </button>
                </div>

                <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden ring-2 ring-emerald-500 ring-offset-2 bg-emerald-50/30 shadow-md">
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

            {/* Zona Drag & Drop / Klik Upload */}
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
                  {selectedFile ? 'Ganti Pilihan Gambar' : 'Pilih atau Seret Gambar ke Sini'}
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5">
                  Klik untuk menelusuri file dari perangkat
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
              <p className="text-xs font-semibold text-rose-600 flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px]">
                  error
                </span>
                {fieldErrors.gambar_utama}
              </p>
            )}
          </section>

          {/* KARTU PANEL PUBLIKASI & AKSI SIMPAN */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-3.5">
            <button
              type="submit"
              disabled={saving}
              className="btn-shimmer relative overflow-hidden w-full h-12 inline-flex items-center justify-center gap-2 px-5 rounded-2xl bg-gradient-to-r from-[#003527] via-emerald-700 to-[#0a6b4f] text-white font-semibold text-sm shadow-lg shadow-emerald-900/25 hover:shadow-xl hover:shadow-emerald-900/30 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all duration-200 disabled:opacity-65 disabled:cursor-not-allowed disabled:hover:translate-y-0"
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

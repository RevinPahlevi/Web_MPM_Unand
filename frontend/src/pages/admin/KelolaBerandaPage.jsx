import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Image as ImageIcon,
  Layers,
  MessageSquare,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { InstagramIcon } from '../../components/beranda/SocialIcons';
import NotificationBanner from '../../components/common/NotificationBanner';
import { useBeranda } from '../../context/BerandaContext';
import {
  MOCK_INSTAGRAM_HIGHLIGHTS,
  MOCK_PIMPINAN,
  MOCK_PROKER_UNGGULAN,
} from '../../data/berandaMockData';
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

const DEFAULT_PILAR_UTAMA = [
  {
    title: 'Legislasi',
    description:
      'Merancang, membahas, dan mengesahkan ketetapan serta produk hukum kemahasiswaan KM UNAND.',
  },
  {
    title: 'Pengawasan',
    description:
      'Melakukan evaluasi objektif dan pengawasan konstruktif atas kinerja lembaga eksekutif kampus.',
  },
  {
    title: 'Penyaluran Aspirasi',
    description:
      'Menghimpun, mengkaji, dan mengadvokasi suara mahasiswa dari 15 fakultas secara konstitusional.',
  },
  {
    title: 'Komisi & Biro Aktif',
    description:
      'Didukung alat kelengkapan dewan, komisi bidang strategis, dan biro pendukung yang profesional.',
  },
];

const DEFAULT_PIMPINAN_SLOTS = MOCK_PIMPINAN.map((item, idx) => ({
  id: item.id || `pimpinan-${idx + 1}`,
  nama_lengkap: item.nama_lengkap,
  jabatan: item.jabatan,
  divisi_komisi: item.divisi_komisi,
  foto_url: item.foto_url || '',
}));

const DEFAULT_IG_HIGHLIGHTS = MOCK_INSTAGRAM_HIGHLIGHTS.map((item, idx) => ({
  id: item.id || `ig-${idx + 1}`,
  tag: item.tag,
  caption: item.caption,
  foto_url: '',
}));

const EMPTY_FORM = {
  judul: '',
  deskripsi_mpm: '',
  visi: '',
  misi: '',
  kontak: '',
  periode_aktif: 'Periode 2025/2026',
  teks_marquee: 'PARLEMEN ARUNIKA MANDALA',
  nama_kabinet: 'Arunika Mandala',
  instagram_handle: '@mpmkmunand',
  instagram_url: 'https://www.instagram.com/mpmkmunand',
  instagram_deskripsi: '',
  aspirasi_judul: 'Punya Aspirasi atau Masukan untuk KM UNAND?',
  aspirasi_deskripsi:
    'Sampaikan keluhan, saran kebijakan, maupun evaluasi kegiatan kemahasiswaan secara langsung kepada MPM KM Universitas Andalas untuk kami tindak lanjuti secara objektif.',
  youtube_url: 'https://www.youtube.com',
};

function validateImageFile(file) {
  if (!file) return '';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Format gambar tidak didukung. Pilih file JPG, PNG, atau WebP.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Ukuran gambar melebihi batas maksimal 5 MB.';
  }
  return '';
}

function normalizeFixedArray(raw, defaults, count) {
  const source = Array.isArray(raw) ? raw : [];
  return Array.from({ length: count }, (_, idx) => ({
    ...defaults[idx],
    ...(source[idx] || {}),
  }));
}

function SectionHeader({ icon, iconNode, badge, title, subtitle }) {
  return (
    <div className="flex items-start gap-3.5 pb-5 border-b border-slate-100">
      <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-primary flex items-center justify-center shrink-0">
        {iconNode || (
          <span className="material-symbols-outlined text-[20px]">{icon}</span>
        )}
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
  const heroFileInputRef = useRef(null);
  const logoFileInputRef = useRef(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [pilarList, setPilarList] = useState(DEFAULT_PILAR_UTAMA);
  const [pimpinanList, setPimpinanList] = useState(DEFAULT_PIMPINAN_SLOTS);
  const [prokerList, setProkerList] = useState(MOCK_PROKER_UNGGULAN);
  const [igHighlights, setIgHighlights] = useState(DEFAULT_IG_HIGHLIGHTS);

  const [savedSnapshot, setSavedSnapshot] = useState({
    ...EMPTY_FORM,
    pilarJson: JSON.stringify(DEFAULT_PILAR_UTAMA),
    pimpinanJson: JSON.stringify(DEFAULT_PIMPINAN_SLOTS),
    prokerJson: JSON.stringify(MOCK_PROKER_UNGGULAN),
    igJson: JSON.stringify(DEFAULT_IG_HIGHLIGHTS),
  });

  // Media URLs tersimpan dari server
  const [currentImageUrl, setCurrentImageUrl] = useState('');
  const [currentLogoUrl, setCurrentLogoUrl] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);

  // Media file baru + pratinjau lokal
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const [logoKabinetFile, setLogoKabinetFile] = useState(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState('');

  const [pimpinanFiles, setPimpinanFiles] = useState([null, null, null]);
  const [pimpinanPreviews, setPimpinanPreviews] = useState(['', '', '']);

  const [igFiles, setIgFiles] = useState([null, null, null, null]);
  const [igPreviews, setIgPreviews] = useState(['', '', '', '']);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const revokeAllPreviews = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl);
    pimpinanPreviews.forEach((url) => url && URL.revokeObjectURL(url));
    igPreviews.forEach((url) => url && URL.revokeObjectURL(url));
  };

  const resetPendingMedia = () => {
    revokeAllPreviews();
    setSelectedFile(null);
    setPreviewUrl('');
    setLogoKabinetFile(null);
    setLogoPreviewUrl('');
    setPimpinanFiles([null, null, null]);
    setPimpinanPreviews(['', '', '']);
    setIgFiles([null, null, null, null]);
    setIgPreviews(['', '', '', '']);
    if (heroFileInputRef.current) heroFileInputRef.current.value = '';
    if (logoFileInputRef.current) logoFileInputRef.current.value = '';
  };

  const syncFromResponse = (data) => {
    const syncedForm = {
      judul: data.judul || '',
      deskripsi_mpm: data.deskripsi_mpm || '',
      visi: data.visi || '',
      misi: data.misi || '',
      kontak: data.kontak || '',
      periode_aktif: data.periode_aktif || 'Periode 2025/2026',
      teks_marquee: data.teks_marquee || 'PARLEMEN ARUNIKA MANDALA',
      nama_kabinet: data.nama_kabinet || 'Arunika Mandala',
      instagram_handle: data.instagram_handle || '@mpmkmunand',
      instagram_url:
        data.instagram_url || 'https://www.instagram.com/mpmkmunand',
      instagram_deskripsi: data.instagram_deskripsi || '',
      aspirasi_judul:
        data.aspirasi_judul || 'Punya Aspirasi atau Masukan untuk KM UNAND?',
      aspirasi_deskripsi:
        data.aspirasi_deskripsi ||
        'Sampaikan keluhan, saran kebijakan, maupun evaluasi kegiatan kemahasiswaan secara langsung kepada MPM KM Universitas Andalas untuk kami tindak lanjuti secara objektif.',
      youtube_url: data.youtube_url || 'https://www.youtube.com',
    };

    const syncedPilar = normalizeFixedArray(
      data.pilar_utama,
      DEFAULT_PILAR_UTAMA,
      4
    );
    const syncedPimpinan = normalizeFixedArray(
      data.pimpinan_beranda,
      DEFAULT_PIMPINAN_SLOTS,
      3
    );
    const syncedProker =
      Array.isArray(data.proker_unggulan) && data.proker_unggulan.length > 0
        ? data.proker_unggulan
        : MOCK_PROKER_UNGGULAN;
    const syncedIg = normalizeFixedArray(
      data.instagram_highlights,
      DEFAULT_IG_HIGHLIGHTS,
      4
    );

    setForm(syncedForm);
    setPilarList(syncedPilar);
    setPimpinanList(syncedPimpinan);
    setProkerList(syncedProker);
    setIgHighlights(syncedIg);
    setSavedSnapshot({
      ...syncedForm,
      pilarJson: JSON.stringify(syncedPilar),
      pimpinanJson: JSON.stringify(syncedPimpinan),
      prokerJson: JSON.stringify(syncedProker),
      igJson: JSON.stringify(syncedIg),
    });
    setCurrentImageUrl(data.gambar_utama || '');
    setCurrentLogoUrl(data.logo_kabinet || '');
    setUpdatedAt(data.updated_at || null);
  };

  const loadBeranda = async () => {
    setLoading(true);
    setNotification(null);
    try {
      const data = await getAdminBeranda();
      if (data) {
        syncFromResponse(data);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl);
      pimpinanPreviews.forEach((url) => url && URL.revokeObjectURL(url));
      igPreviews.forEach((url) => url && URL.revokeObjectURL(url));
    };
  }, [previewUrl, logoPreviewUrl, pimpinanPreviews, igPreviews]);

  const hasPendingFiles = useMemo(
    () =>
      Boolean(selectedFile) ||
      Boolean(logoKabinetFile) ||
      pimpinanFiles.some(Boolean) ||
      igFiles.some(Boolean),
    [selectedFile, logoKabinetFile, pimpinanFiles, igFiles]
  );

  const isDirty = useMemo(() => {
    return (
      hasPendingFiles ||
      Object.keys(EMPTY_FORM).some((key) => form[key] !== savedSnapshot[key]) ||
      JSON.stringify(pilarList) !== savedSnapshot.pilarJson ||
      JSON.stringify(pimpinanList) !== savedSnapshot.pimpinanJson ||
      JSON.stringify(prokerList) !== savedSnapshot.prokerJson ||
      JSON.stringify(igHighlights) !== savedSnapshot.igJson
    );
  }, [
    form,
    hasPendingFiles,
    igHighlights,
    pilarList,
    pimpinanList,
    prokerList,
    savedSnapshot,
  ]);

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

  // --- Pilar Utama ---
  const handlePilarChange = (index, field, value) => {
    setPilarList((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
  };

  // --- 3 Pimpinan Beranda ---
  const handlePimpinanChange = (index, field, value) => {
    setPimpinanList((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
  };

  const handlePimpinanFileChange = (index, file) => {
    const errKey = `pimpinan_foto_${index}`;
    setFieldErrors((prev) => ({ ...prev, [errKey]: '' }));
    if (!file) return;

    const errMsg = validateImageFile(file);
    if (errMsg) {
      setFieldErrors((prev) => ({ ...prev, [errKey]: errMsg }));
      return;
    }

    setPimpinanPreviews((prev) => {
      const next = [...prev];
      if (next[index]) URL.revokeObjectURL(next[index]);
      next[index] = URL.createObjectURL(file);
      return next;
    });
    setPimpinanFiles((prev) => {
      const next = [...prev];
      next[index] = file;
      return next;
    });
  };

  const handleCancelPimpinanFile = (index) => {
    setPimpinanPreviews((prev) => {
      const next = [...prev];
      if (next[index]) URL.revokeObjectURL(next[index]);
      next[index] = '';
      return next;
    });
    setPimpinanFiles((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
    setFieldErrors((prev) => ({ ...prev, [`pimpinan_foto_${index}`]: '' }));
  };

  // --- Program Kerja Unggulan (Tanpa Batas) ---
  const handleProkerChange = (index, field, value) => {
    setProkerList((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
  };

  const handleAddProker = () => {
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

  // --- Highlight Instagram (4 kartu) ---
  const handleIgHighlightChange = (index, field, value) => {
    setIgHighlights((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
  };

  const handleIgFileChange = (index, file) => {
    const errKey = `ig_foto_${index}`;
    setFieldErrors((prev) => ({ ...prev, [errKey]: '' }));
    if (!file) return;

    const errMsg = validateImageFile(file);
    if (errMsg) {
      setFieldErrors((prev) => ({ ...prev, [errKey]: errMsg }));
      return;
    }

    setIgPreviews((prev) => {
      const next = [...prev];
      if (next[index]) URL.revokeObjectURL(next[index]);
      next[index] = URL.createObjectURL(file);
      return next;
    });
    setIgFiles((prev) => {
      const next = [...prev];
      next[index] = file;
      return next;
    });
  };

  const handleCancelIgFile = (index) => {
    setIgPreviews((prev) => {
      const next = [...prev];
      if (next[index]) URL.revokeObjectURL(next[index]);
      next[index] = '';
      return next;
    });
    setIgFiles((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
    setFieldErrors((prev) => ({ ...prev, [`ig_foto_${index}`]: '' }));
  };

  // --- Hero Image ---
  const applySelectedFile = (file) => {
    setFieldErrors((prev) => ({ ...prev, gambar_utama: '' }));
    if (!file) return;

    const errMsg = validateImageFile(file);
    if (errMsg) {
      setFieldErrors((prev) => ({ ...prev, gambar_utama: errMsg }));
      if (heroFileInputRef.current) heroFileInputRef.current.value = '';
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) applySelectedFile(droppedFile);
  };

  const handleCancelNewImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    setFieldErrors((prev) => ({ ...prev, gambar_utama: '' }));
    if (heroFileInputRef.current) heroFileInputRef.current.value = '';
  };

  // --- Logo Kabinet ---
  const handleLogoFileChange = (e) => {
    const file = e.target.files?.[0];
    setFieldErrors((prev) => ({ ...prev, logo_kabinet: '' }));
    if (!file) return;

    const errMsg = validateImageFile(file);
    if (errMsg) {
      setFieldErrors((prev) => ({ ...prev, logo_kabinet: errMsg }));
      if (logoFileInputRef.current) logoFileInputRef.current.value = '';
      return;
    }

    if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl);
    setLogoKabinetFile(file);
    setLogoPreviewUrl(URL.createObjectURL(file));
  };

  const handleCancelLogoFile = () => {
    if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl);
    setLogoKabinetFile(null);
    setLogoPreviewUrl('');
    setFieldErrors((prev) => ({ ...prev, logo_kabinet: '' }));
    if (logoFileInputRef.current) logoFileInputRef.current.value = '';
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
    if (
      form.youtube_url.trim() &&
      !/^https?:\/\/.+/i.test(form.youtube_url.trim())
    ) {
      errors.youtube_url =
        'URL YouTube harus diawali dengan https:// atau http://.';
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
        pilar_utama: pilarList,
        pimpinan_beranda: pimpinanList,
        proker_unggulan: cleanedProker,
        instagram_highlights: igHighlights,
        gambarFile: selectedFile,
        logoKabinetFile,
        pimpinanFiles,
        igFiles,
      });

      const updated = response?.data;
      if (updated) {
        syncFromResponse(updated);
      }

      resetPendingMedia();
      await refreshBeranda();

      setNotification({
        type: 'success',
        title: 'Berhasil Disimpan',
        message:
          response?.message ||
          'Seluruh perubahan konten & foto Beranda berhasil disimpan.',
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

  const compactInputClass =
    'block w-full rounded-xl text-sm bg-white px-3.5 py-2 border border-slate-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 outline-none transition-all';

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
      {/* BANNER PENGANTAR */}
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
                CMS Penuh Halaman Beranda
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
              Pengelolaan Seluruh Konten &amp; Foto Beranda
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              Kelola seluruh teks dan gambar yang tampil di halaman Beranda:
              Hero, teks berjalan, logo &amp; profil kabinet, 4 pilar, Visi-Misi,
              3 Pimpinan, Program Kerja Unggulan tanpa batas, sorotan Instagram,
              banner aspirasi, serta kontak resmi.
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
          {/* BAGIAN 01: HERO, MARQUEE, KABINET & PROFIL */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <SectionHeader
              icon="article"
              badge="Bagian 01"
              title="Hero Editorial, Marquee & Profil Kabinet"
              subtitle="Mengatur judul utama Hero, teks berjalan di bagian bawah Hero, identitas kabinet, dan deskripsi Tentang Kami."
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
                  placeholder="Parlemen Arunika Mandala Mengawal Aspirasi Mahasiswa Andalas"
                  className={inputBaseClass(Boolean(fieldErrors.judul))}
                />
                {fieldErrors.judul && (
                  <p className="mt-1.5 text-xs font-semibold text-rose-600">
                    {fieldErrors.judul}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="teks_marquee"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
                >
                  Teks Berjalan (Marquee Hero)
                </label>
                <input
                  id="teks_marquee"
                  name="teks_marquee"
                  type="text"
                  maxLength={200}
                  value={form.teks_marquee}
                  onChange={handleFieldChange}
                  placeholder="PARLEMEN ARUNIKA MANDALA"
                  className={inputBaseClass(false)}
                />
              </div>

              <div>
                <label
                  htmlFor="nama_kabinet"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
                >
                  Nama Kabinet (Label Bawah Logo)
                </label>
                <input
                  id="nama_kabinet"
                  name="nama_kabinet"
                  type="text"
                  maxLength={120}
                  value={form.nama_kabinet}
                  onChange={handleFieldChange}
                  placeholder="Arunika Mandala"
                  className={inputBaseClass(false)}
                />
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

          {/* BAGIAN 02: 4 PILAR UTAMA */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <SectionHeader
              iconNode={<Layers className="w-5 h-5" />}
              badge="Bagian 02"
              title="4 Pilar Utama Lembaga"
              subtitle="4 kartu fungsi utama MPM KM UNAND yang tampil tepat di bawah seksi Mengenal MPM KM UNAND."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {pilarList.map((pilar, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-primary text-white text-[11px] font-bold flex items-center justify-center">
                      0{idx + 1}
                    </span>
                    <span className="text-xs font-bold text-slate-700">
                      Pilar #{idx + 1}
                    </span>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Judul Pilar
                    </label>
                    <input
                      type="text"
                      value={pilar.title || ''}
                      onChange={(e) =>
                        handlePilarChange(idx, 'title', e.target.value)
                      }
                      placeholder="Contoh: Legislasi"
                      className={compactInputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Deskripsi Singkat
                    </label>
                    <textarea
                      rows={2}
                      value={pilar.description || ''}
                      onChange={(e) =>
                        handlePilarChange(idx, 'description', e.target.value)
                      }
                      placeholder="Deskripsi singkat fungsi pilar..."
                      className={compactInputClass}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* BAGIAN 03: VISI & MISI (SPLIT CARD) */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-6">
            <SectionHeader
              icon="visibility"
              badge="Bagian 03"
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

          {/* BAGIAN 04: 3 PIMPINAN MPM KM UNAND DI BERANDA */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <SectionHeader
              iconNode={<Users className="w-5 h-5" />}
              badge="Bagian 04"
              title="Pimpinan MPM KM UNAND (3 Kartu Beranda)"
              subtitle="Edit foto, nama lengkap, jabatan, dan bidang 3 pimpinan utama yang ditampilkan di Beranda."
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {pimpinanList.map((leader, idx) => {
                const slotLabel =
                  idx === 1
                    ? 'Posisi Tengah (Ketua Umum)'
                    : idx === 0
                    ? 'Posisi Kiri (Wakil Ketua I)'
                    : 'Posisi Kanan (Wakil Ketua II)';
                const displayedPhoto =
                  pimpinanPreviews[idx] ||
                  (leader.foto_url ? resolveMediaUrl(leader.foto_url) : '');

                return (
                  <div
                    key={leader.id || idx}
                    className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3 flex flex-col"
                  >
                    <span
                      className={`inline-flex self-start px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        idx === 1
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200/80'
                      }`}
                    >
                      {slotLabel}
                    </span>

                    {/* Pratinjau Foto Pimpinan */}
                    <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden bg-slate-200/70 border border-slate-200 flex items-center justify-center">
                      {displayedPhoto ? (
                        <img
                          src={displayedPhoto}
                          alt={leader.nama_lengkap || slotLabel}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div className="text-center p-3 text-slate-400">
                          <ImageIcon className="w-7 h-7 mx-auto mb-1 opacity-70" />
                          <span className="text-[11px] font-medium block">
                            Belum ada foto
                          </span>
                        </div>
                      )}
                      {pimpinanFiles[idx] && (
                        <button
                          type="button"
                          onClick={() => handleCancelPimpinanFile(idx)}
                          title="Batalkan foto baru"
                          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-rose-600 text-white flex items-center justify-center shadow hover:bg-rose-700"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50/70 hover:bg-emerald-100/70 text-emerald-800 text-xs font-bold transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {pimpinanFiles[idx] ? 'Ganti Foto Baru' : 'Unggah Foto'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          handlePimpinanFileChange(idx, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                        className="sr-only"
                      />
                    </label>

                    {fieldErrors[`pimpinan_foto_${idx}`] && (
                      <p className="text-[11px] font-semibold text-rose-600">
                        {fieldErrors[`pimpinan_foto_${idx}`]}
                      </p>
                    )}

                    <div className="space-y-2.5 pt-1">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                          Nama Lengkap
                        </label>
                        <input
                          type="text"
                          value={leader.nama_lengkap || ''}
                          onChange={(e) =>
                            handlePimpinanChange(
                              idx,
                              'nama_lengkap',
                              e.target.value
                            )
                          }
                          placeholder="Nama Pimpinan"
                          className={compactInputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                          Jabatan
                        </label>
                        <input
                          type="text"
                          value={leader.jabatan || ''}
                          onChange={(e) =>
                            handlePimpinanChange(idx, 'jabatan', e.target.value)
                          }
                          placeholder="Ketua Umum / Wakil Ketua"
                          className={compactInputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                          Bidang / Keterangan
                        </label>
                        <input
                          type="text"
                          value={leader.divisi_komisi || ''}
                          onChange={(e) =>
                            handlePimpinanChange(
                              idx,
                              'divisi_komisi',
                              e.target.value
                            )
                          }
                          placeholder="Bidang Legislasi..."
                          className={compactInputClass}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* BAGIAN 05: PROGRAM KERJA UNGGULAN (TANPA BATAS MAKSIMAL) */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
                    Bagian 05
                  </span>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Program Kerja Unggulan ({prokerList.length} Program)
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Tambahkan program kerja unggulan sebanyak yang dibutuhkan
                    tanpa batas maksimal.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddProker}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-secondary text-white text-xs font-bold shadow-sm transition-all shrink-0"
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
                        value={item.judul || ''}
                        onChange={(e) =>
                          handleProkerChange(idx, 'judul', e.target.value)
                        }
                        placeholder="Contoh: Sidang Umum KM UNAND"
                        className={compactInputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                        Tag Komisi / Penyelenggara
                      </label>
                      <input
                        type="text"
                        value={item.komisi || ''}
                        onChange={(e) =>
                          handleProkerChange(idx, 'komisi', e.target.value)
                        }
                        placeholder="Contoh: Komisi I — Legislasi & Hukum"
                        className={compactInputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Deskripsi Singkat
                    </label>
                    <textarea
                      rows={2}
                      value={item.deskripsi || ''}
                      onChange={(e) =>
                        handleProkerChange(idx, 'deskripsi', e.target.value)
                      }
                      placeholder="Ringkasan tujuan dan pelaksanaan program kerja..."
                      className={compactInputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Info Cakupan / Keterangan Bawah
                    </label>
                    <input
                      type="text"
                      value={item.keterangan || ''}
                      onChange={(e) =>
                        handleProkerChange(idx, 'keterangan', e.target.value)
                      }
                      placeholder="Contoh: Cakupan: 15 Fakultas & Seluruh UKM"
                      className={compactInputClass}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* BAGIAN 06: HIGHLIGHT INSTAGRAM RESMI + 4 KARTU SOROTAN */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <SectionHeader
              iconNode={<InstagramIcon className="w-5 h-5" />}
              badge="Bagian 06"
              title="Highlight Instagram Resmi & 4 Kartu Sorotan"
              subtitle="Mengatur akun Instagram, teks ajakan, serta 4 kartu sorotan beserta foto latar masing-masing."
            />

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

            <div className="pt-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">
                4 Kartu Sorotan Grid Instagram (2×2)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {igHighlights.map((card, idx) => {
                  const displayedPhoto =
                    igPreviews[idx] ||
                    (card.foto_url ? resolveMediaUrl(card.foto_url) : '');
                  return (
                    <div
                      key={card.id || idx}
                      className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-emerald-800">
                          Sorotan #{idx + 1}
                        </span>
                        {igFiles[idx] && (
                          <button
                            type="button"
                            onClick={() => handleCancelIgFile(idx)}
                            className="text-[11px] font-bold text-rose-600 hover:underline"
                          >
                            Batalkan Foto Baru
                          </button>
                        )}
                      </div>

                      <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-slate-200/70 border border-slate-200 flex items-center justify-center">
                        {displayedPhoto ? (
                          <img
                            src={displayedPhoto}
                            alt={card.tag || `Sorotan ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="text-center p-2 text-slate-400">
                            <ImageIcon className="w-6 h-6 mx-auto mb-1 opacity-70" />
                            <span className="text-[11px] font-medium block">
                              Latar Gradasi Default
                            </span>
                          </div>
                        )}
                      </div>

                      <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 w-full px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50/70 hover:bg-emerald-100/70 text-emerald-800 text-xs font-bold transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {igFiles[idx] ? 'Ganti Foto Baru' : 'Unggah Foto Sorotan'}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => {
                            handleIgFileChange(idx, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                          className="sr-only"
                        />
                      </label>

                      {fieldErrors[`ig_foto_${idx}`] && (
                        <p className="text-[11px] font-semibold text-rose-600">
                          {fieldErrors[`ig_foto_${idx}`]}
                        </p>
                      )}

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                          Tag / Kategori
                        </label>
                        <input
                          type="text"
                          value={card.tag || ''}
                          onChange={(e) =>
                            handleIgHighlightChange(idx, 'tag', e.target.value)
                          }
                          placeholder="Sidang Paripurna"
                          className={compactInputClass}
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                          Caption Singkat
                        </label>
                        <textarea
                          rows={2}
                          value={card.caption || ''}
                          onChange={(e) =>
                            handleIgHighlightChange(
                              idx,
                              'caption',
                              e.target.value
                            )
                          }
                          placeholder="Judul singkat kegiatan..."
                          className={compactInputClass}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* BAGIAN 07: BANNER CTA ASPIRASI */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <SectionHeader
              iconNode={<MessageSquare className="w-5 h-5" />}
              badge="Bagian 07"
              title="Banner Ajakan Aspirasi (CTA)"
              subtitle="Mengatur judul dan deskripsi pada banner ajakan penyampaian aspirasi di bagian bawah Beranda."
            />

            <div>
              <label
                htmlFor="aspirasi_judul"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
              >
                Judul Banner Aspirasi
              </label>
              <input
                id="aspirasi_judul"
                name="aspirasi_judul"
                type="text"
                maxLength={255}
                value={form.aspirasi_judul}
                onChange={handleFieldChange}
                placeholder="Punya Aspirasi atau Masukan untuk KM UNAND?"
                className={inputBaseClass(false)}
              />
            </div>

            <div>
              <label
                htmlFor="aspirasi_deskripsi"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
              >
                Deskripsi Banner Aspirasi
              </label>
              <textarea
                id="aspirasi_deskripsi"
                name="aspirasi_deskripsi"
                rows={3}
                value={form.aspirasi_deskripsi}
                onChange={handleFieldChange}
                placeholder="Sampaikan keluhan, saran kebijakan, maupun evaluasi kegiatan kemahasiswaan..."
                className={inputBaseClass(false)}
              />
            </div>
          </section>

          {/* BAGIAN 08: KONTAK RESMI SEKRETARIAT & YOUTUBE */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <SectionHeader
              icon="contact_mail"
              badge="Bagian 08"
              title="Informasi Kontak Resmi & Tautan YouTube"
              subtitle="Otomatis disinkronkan ke bagian Footer, ikon sosial Hero, dan tautan surel resmi."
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
                <p className="mt-1.5 text-xs font-semibold text-rose-600">
                  {fieldErrors.kontak}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="youtube_url"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
              >
                URL Kanal YouTube Resmi
              </label>
              <input
                id="youtube_url"
                name="youtube_url"
                type="url"
                value={form.youtube_url}
                onChange={handleFieldChange}
                placeholder="https://www.youtube.com/@mpmkmunand"
                className={inputBaseClass(Boolean(fieldErrors.youtube_url))}
              />
              {fieldErrors.youtube_url && (
                <p className="mt-1.5 text-xs font-semibold text-rose-600">
                  {fieldErrors.youtube_url}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* KOLOM KANAN: MEDIA HERO, LOGO KABINET, TAUTAN MODUL & SIMPAN */}
        <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-6">
          {/* KARTU MEDIA GAMBAR UTAMA (HERO) */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
                  Latar Hero Section
                </span>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Foto Utama Beranda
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
                      Menggunakan Foto Default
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
                ref={heroFileInputRef}
                id="gambar_utama"
                name="gambar_utama"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => applySelectedFile(e.target.files?.[0])}
                className="sr-only"
              />
            </div>

            {fieldErrors.gambar_utama && (
              <p className="text-xs font-semibold text-rose-600">
                {fieldErrors.gambar_utama}
              </p>
            )}
          </section>

          {/* KARTU LOGO KABINET (TENTANG KAMI) */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
                  Seksi Tentang Kami
                </span>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Logo Kabinet
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  PNG transparan disarankan • Maks. 5 MB
                </p>
              </div>
              {logoKabinetFile && (
                <button
                  type="button"
                  onClick={handleCancelLogoFile}
                  className="text-xs font-bold text-rose-600 hover:underline shrink-0"
                >
                  Batalkan
                </button>
              )}
            </div>

            <div className="aspect-square max-w-[180px] mx-auto rounded-2xl overflow-hidden border border-slate-200 bg-[#0B2419] p-4 flex items-center justify-center">
              {logoPreviewUrl || currentLogoUrl ? (
                <img
                  src={logoPreviewUrl || resolveMediaUrl(currentLogoUrl)}
                  alt="Logo Kabinet"
                  className="w-full h-full object-contain"
                />
              ) : (
                <p className="text-xs text-center text-emerald-100/75 font-medium">
                  Menggunakan Logo Arunika Mandala Default
                </p>
              )}
            </div>

            <label
              htmlFor="logo_kabinet"
              className="cursor-pointer inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-2xl border border-emerald-300 bg-emerald-50/70 hover:bg-emerald-100/70 text-emerald-800 text-xs font-bold transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>
                {logoKabinetFile ? 'Ganti Logo Baru' : 'Unggah Logo Kabinet'}
              </span>
              <input
                ref={logoFileInputRef}
                id="logo_kabinet"
                name="logo_kabinet"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleLogoFileChange}
                className="sr-only"
              />
            </label>

            {fieldErrors.logo_kabinet && (
              <p className="text-xs font-semibold text-rose-600">
                {fieldErrors.logo_kabinet}
              </p>
            )}
          </section>

          {/* KARTU INFO BERITA OTOMATIS */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Seksi Berita Terbaru (Otomatis 3 Terbaru)
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Halaman Beranda otomatis menampilkan 3 berita dengan tanggal
              publikasi terbaru dari modul Berita.
            </p>
            <div className="space-y-2 pt-1">
              <Link
                to="/admin/berita"
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 hover:border-emerald-300 text-xs font-semibold text-slate-700 hover:text-primary transition-colors"
              >
                <span>Kelola Berita &amp; Publikasi</span>
                <span className="material-symbols-outlined text-[16px]">
                  arrow_forward
                </span>
              </Link>
              <Link
                to="/admin/kepengurusan"
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 hover:border-emerald-300 text-xs font-semibold text-slate-700 hover:text-primary transition-colors"
              >
                <span>Kelola Struktur Kepengurusan Lengkap</span>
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
                  <span>Simpan Semua Perubahan</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => {
                resetPendingMedia();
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

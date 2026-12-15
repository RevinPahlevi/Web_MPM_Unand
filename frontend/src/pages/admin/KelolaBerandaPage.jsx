import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  MessageSquare,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { InstagramIcon } from '../../components/beranda/SocialIcons';
import NotificationBanner from '../../components/common/NotificationBanner';
import { useBeranda } from '../../context/BerandaContext';
import {
  MOCK_INSTAGRAM_HIGHLIGHTS,
  MOCK_PROKER_UNGGULAN,
} from '../../data/berandaMockData';
import { getErrorMessage } from '../../services/api';
import {
  getAdminBeranda,
  previewInstagramPost,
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

const DEFAULT_IG_HIGHLIGHTS = MOCK_INSTAGRAM_HIGHLIGHTS.map((item, idx) => ({
  id: item.id || `ig-${idx + 1}`,
  post_url: '',
  tag: item.tag,
  caption: item.caption,
  foto_url: '',
}));

const DEFAULT_DESKRIPSI_KABINET = [
  'Parlemen aktif MPM KM Universitas Andalas hadir membawa semangat pembaruan, transparansi, dan kolaborasi dalam mengawal aspirasi Keluarga Mahasiswa Universitas Andalas.',
  'Berlandaskan integritas dan musyawarah mufakat, parlemen berkomitmen memperkuat fungsi legislasi, pengawasan konstruktif, serta menjembatani suara mahasiswa dari seluruh fakultas menuju tata kelola kampus yang inklusif dan progresif.',
].join('\n\n');

const EMPTY_FORM = {
  judul: '',
  deskripsi_mpm: '',
  visi: '',
  misi: '',
  kontak: '',
  periode_aktif: 'Periode 2025/2026',
  teks_marquee: '',
  nama_kabinet: '',
  deskripsi_kabinet: DEFAULT_DESKRIPSI_KABINET,
  instagram_handle: '@mpmkmunand',
  instagram_url: 'https://www.instagram.com/mpmkmunand',
  instagram_deskripsi: '',
  aspirasi_judul: 'Punya Aspirasi atau Masukan untuk KM UNAND?',
  aspirasi_deskripsi:
    'Sampaikan keluhan, saran kebijakan, maupun evaluasi kegiatan kemahasiswaan secara langsung kepada MPM KM Universitas Andalas untuk kami tindak lanjuti secara objektif.',
  youtube_url: 'https://www.youtube.com',
  tiktok_url: 'https://www.tiktok.com',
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
  const logoMpmFileInputRef = useRef(null);
  const logoKabinetFileInputRef = useRef(null);
  const igFileInputRefs = useRef([null, null, null, null]);

  const [form, setForm] = useState(EMPTY_FORM);
  const [pilarList, setPilarList] = useState(DEFAULT_PILAR_UTAMA);
  const [prokerList, setProkerList] = useState(MOCK_PROKER_UNGGULAN);
  const [igHighlights, setIgHighlights] = useState(DEFAULT_IG_HIGHLIGHTS);

  const [savedSnapshot, setSavedSnapshot] = useState({
    ...EMPTY_FORM,
    pilarJson: JSON.stringify(DEFAULT_PILAR_UTAMA),
    prokerJson: JSON.stringify(MOCK_PROKER_UNGGULAN),
    igJson: JSON.stringify(DEFAULT_IG_HIGHLIGHTS),
  });

  // Media URLs tersimpan dari server
  const [currentImageUrl, setCurrentImageUrl] = useState('');
  const [currentLogoMpmUrl, setCurrentLogoMpmUrl] = useState('');
  const [currentLogoKabinetUrl, setCurrentLogoKabinetUrl] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);

  // Media file baru + pratinjau lokal
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const [logoMpmFile, setLogoMpmFile] = useState(null);
  const [logoMpmPreviewUrl, setLogoMpmPreviewUrl] = useState('');

  const [logoKabinetFile, setLogoKabinetFile] = useState(null);
  const [logoKabinetPreviewUrl, setLogoKabinetPreviewUrl] = useState('');

  // Status ambil preview & unggah foto manual per kartu Instagram
  const [igFetchLoading, setIgFetchLoading] = useState([false, false, false, false]);
  const [igFetchNotice, setIgFetchNotice] = useState(['', '', '', '']);
  const [igPhotoFiles, setIgPhotoFiles] = useState([null, null, null, null]);
  const [igPhotoPreviews, setIgPhotoPreviews] = useState(['', '', '', '']);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const resetPendingMedia = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (logoMpmPreviewUrl) URL.revokeObjectURL(logoMpmPreviewUrl);
    if (logoKabinetPreviewUrl) URL.revokeObjectURL(logoKabinetPreviewUrl);
    igPhotoPreviews.forEach((url) => {
      if (url) URL.revokeObjectURL(url);
    });
    setSelectedFile(null);
    setPreviewUrl('');
    setLogoMpmFile(null);
    setLogoMpmPreviewUrl('');
    setLogoKabinetFile(null);
    setLogoKabinetPreviewUrl('');
    setIgPhotoFiles([null, null, null, null]);
    setIgPhotoPreviews(['', '', '', '']);
    if (heroFileInputRef.current) heroFileInputRef.current.value = '';
    if (logoMpmFileInputRef.current) logoMpmFileInputRef.current.value = '';
    if (logoKabinetFileInputRef.current) logoKabinetFileInputRef.current.value = '';
    igFileInputRefs.current.forEach((input) => {
      if (input) input.value = '';
    });
  };

  const syncFromResponse = (data) => {
    const syncedForm = {
      judul: data.judul || '',
      deskripsi_mpm: data.deskripsi_mpm || '',
      visi: data.visi || '',
      misi: data.misi || '',
      kontak: data.kontak || '',
      periode_aktif: data.periode_aktif || 'Periode 2025/2026',
      teks_marquee: data.teks_marquee || '',
      nama_kabinet: data.nama_kabinet || '',
      deskripsi_kabinet: data.deskripsi_kabinet || DEFAULT_DESKRIPSI_KABINET,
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
      tiktok_url: data.tiktok_url || 'https://www.tiktok.com',
    };

    const syncedPilar = Array.isArray(data.pilar_utama)
      ? data.pilar_utama.map((item) => ({
          title: item?.title || '',
          description: item?.description || '',
        }))
      : DEFAULT_PILAR_UTAMA;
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
    setProkerList(syncedProker);
    setIgHighlights(syncedIg);
    setSavedSnapshot({
      ...syncedForm,
      pilarJson: JSON.stringify(syncedPilar),
      prokerJson: JSON.stringify(syncedProker),
      igJson: JSON.stringify(syncedIg),
    });
    setCurrentImageUrl(data.gambar_utama || '');
    setCurrentLogoMpmUrl(data.logo_mpm || '');
    setCurrentLogoKabinetUrl(data.logo_kabinet || '');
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
      if (logoMpmPreviewUrl) URL.revokeObjectURL(logoMpmPreviewUrl);
      if (logoKabinetPreviewUrl) URL.revokeObjectURL(logoKabinetPreviewUrl);
      igPhotoPreviews.forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, [previewUrl, logoMpmPreviewUrl, logoKabinetPreviewUrl, igPhotoPreviews]);

  const hasPendingFiles = useMemo(
    () =>
      Boolean(selectedFile) ||
      Boolean(logoMpmFile) ||
      Boolean(logoKabinetFile) ||
      igPhotoFiles.some(Boolean),
    [selectedFile, logoMpmFile, logoKabinetFile, igPhotoFiles]
  );

  const isDirty = useMemo(() => {
    return (
      hasPendingFiles ||
      Object.keys(EMPTY_FORM).some((key) => form[key] !== savedSnapshot[key]) ||
      JSON.stringify(pilarList) !== savedSnapshot.pilarJson ||
      JSON.stringify(prokerList) !== savedSnapshot.prokerJson ||
      JSON.stringify(igHighlights) !== savedSnapshot.igJson
    );
  }, [form, hasPendingFiles, igHighlights, pilarList, prokerList, savedSnapshot]);

  const detectedParagraphs = useMemo(
    () => parseParagraphs(form.deskripsi_mpm),
    [form.deskripsi_mpm]
  );
  const detectedKabinetParagraphs = useMemo(
    () => parseParagraphs(form.deskripsi_kabinet),
    [form.deskripsi_kabinet]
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

  // --- Pilar Utama (Tanpa Batas) ---
  const handlePilarChange = (index, field, value) => {
    setPilarList((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
  };

  const handleAddPilar = () => {
    setPilarList((prev) => [...prev, { title: '', description: '' }]);
  };

  const handleRemovePilar = (index) => {
    setPilarList((prev) => prev.filter((_, idx) => idx !== index));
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

  // --- Highlight Instagram (Diambil dari Link Postingan) ---
  const handleIgHighlightChange = (index, field, value) => {
    setIgHighlights((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
    if (field === 'post_url') {
      setIgFetchNotice((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
    }
  };

  const handleIgPhotoFileChange = (index, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const errMsg = validateImageFile(file);
    if (errMsg) {
      setIgFetchNotice((prev) => {
        const next = [...prev];
        next[index] = errMsg;
        return next;
      });
      if (igFileInputRefs.current[index]) {
        igFileInputRefs.current[index].value = '';
      }
      return;
    }

    setIgPhotoPreviews((prev) => {
      const next = [...prev];
      if (next[index]) URL.revokeObjectURL(next[index]);
      next[index] = URL.createObjectURL(file);
      return next;
    });
    setIgPhotoFiles((prev) => {
      const next = [...prev];
      next[index] = file;
      return next;
    });
    setIgFetchNotice((prev) => {
      const next = [...prev];
      next[index] = 'Foto siap disimpan saat Anda klik Simpan Perubahan.';
      return next;
    });
  };

  const handleCancelIgPhotoFile = (index) => {
    setIgPhotoPreviews((prev) => {
      const next = [...prev];
      if (next[index]) URL.revokeObjectURL(next[index]);
      next[index] = '';
      return next;
    });
    setIgPhotoFiles((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
    if (igFileInputRefs.current[index]) {
      igFileInputRefs.current[index].value = '';
    }
    setIgFetchNotice((prev) => {
      const next = [...prev];
      next[index] = '';
      return next;
    });
  };

  const handleClearIgPhoto = (index) => {
    handleCancelIgPhotoFile(index);
    setIgHighlights((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, foto_url: '' } : item))
    );
  };

  const handleFetchInstagramPreview = async (index) => {
    const postUrl = String(igHighlights[index]?.post_url || '').trim();
    if (!postUrl) {
      setIgFetchNotice((prev) => {
        const next = [...prev];
        next[index] = 'Masukkan link postingan Instagram terlebih dahulu.';
        return next;
      });
      return;
    }

    setIgFetchLoading((prev) => {
      const next = [...prev];
      next[index] = true;
      return next;
    });
    setIgFetchNotice((prev) => {
      const next = [...prev];
      next[index] = '';
      return next;
    });

    try {
      const res = await previewInstagramPost(postUrl);
      const data = res?.data;
      if (data) {
        setIgHighlights((prev) =>
          prev.map((item, idx) =>
            idx === index
              ? {
                  ...item,
                  post_url: data.post_url || item.post_url,
                  foto_url: data.foto_url || item.foto_url,
                  caption: data.caption || item.caption,
                }
              : item
          )
        );
      }
      setIgFetchNotice((prev) => {
        const next = [...prev];
        next[index] = res?.message || 'Data postingan berhasil diambil.';
        return next;
      });
    } catch (err) {
      setIgFetchNotice((prev) => {
        const next = [...prev];
        next[index] = getErrorMessage(
          err,
          'Gagal mengambil data dari link Instagram.'
        );
        return next;
      });
    } finally {
      setIgFetchLoading((prev) => {
        const next = [...prev];
        next[index] = false;
        return next;
      });
    }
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

  // --- Logo MPM KM UNAND (Slide 1) ---
  const handleLogoMpmFileChange = (e) => {
    const file = e.target.files?.[0];
    setFieldErrors((prev) => ({ ...prev, logo_mpm: '' }));
    if (!file) return;

    const errMsg = validateImageFile(file);
    if (errMsg) {
      setFieldErrors((prev) => ({ ...prev, logo_mpm: errMsg }));
      if (logoMpmFileInputRef.current) logoMpmFileInputRef.current.value = '';
      return;
    }

    if (logoMpmPreviewUrl) URL.revokeObjectURL(logoMpmPreviewUrl);
    setLogoMpmFile(file);
    setLogoMpmPreviewUrl(URL.createObjectURL(file));
  };

  const handleCancelLogoMpmFile = () => {
    if (logoMpmPreviewUrl) URL.revokeObjectURL(logoMpmPreviewUrl);
    setLogoMpmFile(null);
    setLogoMpmPreviewUrl('');
    setFieldErrors((prev) => ({ ...prev, logo_mpm: '' }));
    if (logoMpmFileInputRef.current) logoMpmFileInputRef.current.value = '';
  };

  // --- Logo Parlemen / Kabinet (Slide 2) ---
  const handleLogoKabinetFileChange = (e) => {
    const file = e.target.files?.[0];
    setFieldErrors((prev) => ({ ...prev, logo_kabinet: '' }));
    if (!file) return;

    const errMsg = validateImageFile(file);
    if (errMsg) {
      setFieldErrors((prev) => ({ ...prev, logo_kabinet: errMsg }));
      if (logoKabinetFileInputRef.current) logoKabinetFileInputRef.current.value = '';
      return;
    }

    if (logoKabinetPreviewUrl) URL.revokeObjectURL(logoKabinetPreviewUrl);
    setLogoKabinetFile(file);
    setLogoKabinetPreviewUrl(URL.createObjectURL(file));
  };

  const handleCancelLogoKabinetFile = () => {
    if (logoKabinetPreviewUrl) URL.revokeObjectURL(logoKabinetPreviewUrl);
    setLogoKabinetFile(null);
    setLogoKabinetPreviewUrl('');
    setFieldErrors((prev) => ({ ...prev, logo_kabinet: '' }));
    if (logoKabinetFileInputRef.current) logoKabinetFileInputRef.current.value = '';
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
    if (
      form.tiktok_url.trim() &&
      !/^https?:\/\/.+/i.test(form.tiktok_url.trim())
    ) {
      errors.tiktok_url =
        'URL TikTok harus diawali dengan https:// atau http://.';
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
      const cleanedPilar = pilarList
        .map((item) => ({
          title: String(item.title || '').trim(),
          description: String(item.description || '').trim(),
        }))
        .filter((item) => item.title || item.description);

      const cleanedProker = prokerList
        .filter((item) => item.judul.trim() || item.deskripsi.trim())
        .map((item, idx) => ({
          ...item,
          nomor: String(idx + 1).padStart(2, '0'),
        }));

      const response = await updateAdminBeranda({
        ...form,
        pilar_utama: cleanedPilar,
        proker_unggulan: cleanedProker,
        instagram_highlights: igHighlights,
        gambarFile: selectedFile,
        logoMpmFile,
        logoKabinetFile,
        igPhotoFiles,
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
              Kelola Hero, teks berjalan, slide Mengenal MPM &amp; Parlemen,
              pilar utama lembaga, Visi-Misi, Program Kerja Unggulan tanpa batas, postingan
              Instagram via link, banner aspirasi, serta kontak &amp; media
              sosial (Instagram, YouTube, TikTok).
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
          {/* BAGIAN 01: HERO, MARQUEE, PROFIL MPM & PROFIL PARLEMEN (SLIDE 1 & 2) */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <SectionHeader
              icon="article"
              badge="Bagian 01"
              title="Hero Editorial, Mengenal MPM & Mengenal Parlemen"
              subtitle="Mengatur Hero, teks berjalan, serta 2 slide Tentang Kami: Slide 1 (Mengenal MPM KM UNAND) dan Slide 2 (Mengenal Parlemen)."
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
                  placeholder="PARLEMEN MPM KM UNAND"
                  className={inputBaseClass(false)}
                />
              </div>

              <div>
                <label
                  htmlFor="nama_kabinet"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
                >
                  Nama Parlemen (Judul Slide 2)
                </label>
                <input
                  id="nama_kabinet"
                  name="nama_kabinet"
                  type="text"
                  maxLength={120}
                  value={form.nama_kabinet}
                  onChange={handleFieldChange}
                  placeholder="Nama Parlemen / Kabinet Periode Aktif"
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
                  Slide 1 — Deskripsi Mengenal MPM KM UNAND{' '}
                  <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md">
                  {detectedParagraphs.length} Paragraf
                </span>
              </div>
              <textarea
                id="deskripsi_mpm"
                name="deskripsi_mpm"
                rows={4}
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

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="deskripsi_kabinet"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700"
                >
                  Slide 2 — Deskripsi Mengenal {form.nama_kabinet || 'Parlemen'}
                </label>
                <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-md">
                  {detectedKabinetParagraphs.length} Paragraf
                </span>
              </div>
              <textarea
                id="deskripsi_kabinet"
                name="deskripsi_kabinet"
                rows={4}
                value={form.deskripsi_kabinet}
                onChange={handleFieldChange}
                placeholder="Tuliskan makna, filosofi, dan semangat parlemen periode aktif..."
                className={inputBaseClass(false)}
              />
              <p className="mt-1.5 text-[11px] text-slate-500">
                Pisahkan paragraf dengan baris kosong. Logo untuk Slide 1 dan
                Slide 2 dapat diatur di kolom sebelah kanan.
              </p>
            </div>
          </section>

          {/* BAGIAN 02: PILAR UTAMA LEMBAGA (TANPA BATAS MAKSIMAL) */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-primary flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
                    Bagian 02
                  </span>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Pilar Utama Lembaga ({pilarList.length} Pilar)
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Kartu fungsi utama MPM KM UNAND yang tampil tepat di bawah
                    seksi Mengenal MPM KM UNAND. Dapat ditambah atau dihapus
                    sesuai kebutuhan.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddPilar}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-secondary text-white text-xs font-bold shadow-sm transition-all shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Pilar</span>
              </button>
            </div>

            {pilarList.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pilarList.map((pilar, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-primary text-white text-[11px] font-bold flex items-center justify-center">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-xs font-bold text-slate-700">
                          Pilar #{idx + 1}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemovePilar(idx)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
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
            ) : (
              <div className="p-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-600">
                  Belum ada pilar utama yang ditambahkan.
                </p>
                <p className="text-xs text-slate-500">
                  Klik tombol &ldquo;Tambah Pilar&rdquo; di atas untuk
                  menambahkan kartu pilar utama lembaga.
                </p>
              </div>
            )}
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

          {/* BAGIAN 04: PROGRAM KERJA UNGGULAN (TANPA BATAS MAKSIMAL) */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
                    Bagian 04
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

          {/* BAGIAN 05: HIGHLIGHT INSTAGRAM RESMI + 4 POSTINGAN VIA LINK */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <SectionHeader
              iconNode={<InstagramIcon className="w-5 h-5" />}
              badge="Bagian 05"
              title="Highlight Instagram Resmi"
              subtitle="Masukkan link postingan Instagram (klik Ambil untuk mengambil otomatis) atau unggah foto & isi caption secara manual jika Instagram membatasi akses."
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
                4 Kartu Postingan Sorotan (Grid 2×2)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {igHighlights.map((card, idx) => {
                  const localPreview = igPhotoPreviews[idx];
                  const displayedPhoto =
                    localPreview ||
                    (card.foto_url ? resolveMediaUrl(card.foto_url) : '');
                  const isFetching = igFetchLoading[idx];
                  const notice = igFetchNotice[idx];

                  return (
                    <div
                      key={card.id || idx}
                      className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-emerald-800">
                          Postingan #{idx + 1}
                        </span>
                        {localPreview ? (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                            Foto Baru Dipilih
                          </span>
                        ) : (
                          card.foto_url && (
                            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                              Foto Tersimpan
                            </span>
                          )
                        )}
                      </div>

                      <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-slate-200/70 border border-slate-200 flex items-center justify-center">
                        {displayedPhoto ? (
                          <img
                            src={displayedPhoto}
                            alt={card.tag || `Postingan ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="text-center p-3 text-slate-400">
                            <ImageIcon className="w-6 h-6 mx-auto mb-1 opacity-70" />
                            <span className="text-[11px] font-medium block">
                              Belum ada foto (ambil dari link atau unggah manual)
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          ref={(el) => {
                            igFileInputRefs.current[idx] = el;
                          }}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => handleIgPhotoFileChange(idx, e)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => igFileInputRefs.current[idx]?.click()}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-[11px] font-bold transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {displayedPhoto ? 'Ganti Foto Manual' : 'Unggah Foto Manual'}
                          </span>
                        </button>
                        {localPreview ? (
                          <button
                            type="button"
                            onClick={() => handleCancelIgPhotoFile(idx)}
                            className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-semibold transition-colors"
                          >
                            Batal
                          </button>
                        ) : (
                          card.foto_url && (
                            <button
                              type="button"
                              onClick={() => handleClearIgPhoto(idx)}
                              title="Hapus foto ini"
                              className="inline-flex items-center justify-center p-1.5 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-rose-600 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )
                        )}
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                          Link Postingan Instagram
                        </label>
                        <div className="flex items-center gap-1.5">
                          <div className="relative flex-1 min-w-0">
                            <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="url"
                              value={card.post_url || ''}
                              onChange={(e) =>
                                handleIgHighlightChange(
                                  idx,
                                  'post_url',
                                  e.target.value
                                )
                              }
                              placeholder="https://www.instagram.com/p/..."
                              className="block w-full rounded-xl text-xs bg-white pl-8 pr-2.5 py-2 border border-slate-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 outline-none transition-all"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={isFetching}
                            onClick={() => handleFetchInstagramPreview(idx)}
                            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold transition-colors shrink-0 disabled:opacity-60"
                          >
                            {isFetching ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                            <span>Ambil</span>
                          </button>
                        </div>
                        {notice && (
                          <p className="mt-1 text-[11px] text-slate-600 leading-snug">
                            {notice}
                          </p>
                        )}
                      </div>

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
                          placeholder="Otomatis terisi dari link atau ketik manual..."
                          className={compactInputClass}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* BAGIAN 06: BANNER CTA ASPIRASI */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <SectionHeader
              iconNode={<MessageSquare className="w-5 h-5" />}
              badge="Bagian 06"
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

          {/* BAGIAN 07: KONTAK RESMI SEKRETARIAT, YOUTUBE & TIKTOK */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <SectionHeader
              icon="contact_mail"
              badge="Bagian 07"
              title="Informasi Kontak Resmi, YouTube & TikTok"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

              <div>
                <label
                  htmlFor="tiktok_url"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
                >
                  URL Akun TikTok Resmi
                </label>
                <input
                  id="tiktok_url"
                  name="tiktok_url"
                  type="url"
                  value={form.tiktok_url}
                  onChange={handleFieldChange}
                  placeholder="https://www.tiktok.com/@mpmkmunand"
                  className={inputBaseClass(Boolean(fieldErrors.tiktok_url))}
                />
                {fieldErrors.tiktok_url && (
                  <p className="mt-1.5 text-xs font-semibold text-rose-600">
                    {fieldErrors.tiktok_url}
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* KOLOM KANAN: MEDIA HERO, LOGO MPM, LOGO PARLEMEN, TAUTAN MODUL & SIMPAN */}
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

          {/* KARTU LOGO MPM KM UNAND (SLIDE 1) */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
                  Slide 1 Tentang Kami
                </span>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Logo MPM KM UNAND
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  PNG transparan disarankan • Maks. 5 MB
                </p>
              </div>
              {logoMpmFile && (
                <button
                  type="button"
                  onClick={handleCancelLogoMpmFile}
                  className="text-xs font-bold text-rose-600 hover:underline shrink-0"
                >
                  Batalkan
                </button>
              )}
            </div>

            <div className="aspect-square max-w-[160px] mx-auto rounded-2xl overflow-hidden border border-slate-200 bg-[#0B2419] p-4 flex items-center justify-center">
              {logoMpmPreviewUrl || currentLogoMpmUrl ? (
                <img
                  src={logoMpmPreviewUrl || resolveMediaUrl(currentLogoMpmUrl)}
                  alt="Logo MPM KM UNAND"
                  className="w-full h-full object-contain"
                />
              ) : (
                <p className="text-xs text-center text-emerald-100/75 font-medium">
                  Menggunakan Logo MPM KM UNAND Default
                </p>
              )}
            </div>

            <label
              htmlFor="logo_mpm"
              className="cursor-pointer inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-2xl border border-emerald-300 bg-emerald-50/70 hover:bg-emerald-100/70 text-emerald-800 text-xs font-bold transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>
                {logoMpmFile ? 'Ganti Logo MPM' : 'Unggah Logo MPM KM UNAND'}
              </span>
              <input
                ref={logoMpmFileInputRef}
                id="logo_mpm"
                name="logo_mpm"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleLogoMpmFileChange}
                className="sr-only"
              />
            </label>

            {fieldErrors.logo_mpm && (
              <p className="text-xs font-semibold text-rose-600">
                {fieldErrors.logo_mpm}
              </p>
            )}
          </section>

          {/* KARTU LOGO PARLEMEN / KABINET (SLIDE 2) */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-amber-700">
                  Slide 2 Tentang Kami
                </span>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Logo Parlemen
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tampil di Slide 2, Navbar &amp; Login • Maks. 5 MB
                </p>
              </div>
              {logoKabinetFile && (
                <button
                  type="button"
                  onClick={handleCancelLogoKabinetFile}
                  className="text-xs font-bold text-rose-600 hover:underline shrink-0"
                >
                  Batalkan
                </button>
              )}
            </div>

            <div className="aspect-square max-w-[160px] mx-auto rounded-2xl overflow-hidden border border-slate-200 bg-[#0B2419] p-4 flex items-center justify-center">
              {logoKabinetPreviewUrl || currentLogoKabinetUrl ? (
                <img
                  src={
                    logoKabinetPreviewUrl ||
                    resolveMediaUrl(currentLogoKabinetUrl)
                  }
                  alt="Logo Parlemen"
                  className="w-full h-full object-contain"
                />
              ) : (
                <p className="text-xs text-center text-emerald-100/75 font-medium">
                  Menggunakan Logo Parlemen Default
                </p>
              )}
            </div>

            <label
              htmlFor="logo_kabinet"
              className="cursor-pointer inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-2xl border border-emerald-300 bg-emerald-50/70 hover:bg-emerald-100/70 text-emerald-800 text-xs font-bold transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>
                {logoKabinetFile
                  ? 'Ganti Logo Parlemen'
                  : 'Unggah Logo Parlemen'}
              </span>
              <input
                ref={logoKabinetFileInputRef}
                id="logo_kabinet"
                name="logo_kabinet"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleLogoKabinetFileChange}
                className="sr-only"
              />
            </label>

            {fieldErrors.logo_kabinet && (
              <p className="text-xs font-semibold text-rose-600">
                {fieldErrors.logo_kabinet}
              </p>
            )}
          </section>

          {/* KARTU INFO SEKSI OTOMATIS (KEPENGURUSAN & BERITA) */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Seksi Tersinkronisasi Otomatis
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Foto &amp; data Pimpinan MPM di Beranda otomatis diambil dari
              modul Kepengurusan, dan Berita menampilkan 3 publikasi terbaru:
            </p>
            <div className="space-y-2 pt-1">
              <Link
                to="/admin/kepengurusan"
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 hover:border-emerald-300 text-xs font-semibold text-slate-700 hover:text-primary transition-colors"
              >
                <span>Foto &amp; Data Pimpinan (Kepengurusan)</span>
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

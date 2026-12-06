import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FieldError, FieldLabel } from '../../components/common/FormModal';
import NotificationBanner from '../../components/common/NotificationBanner';
import { getErrorMessage } from '../../services/api';
import {
  getPublicAspirasi,
  submitPublicAspirasi,
} from '../../services/aspirasiService';
import {
  DAFTAR_FAKULTAS_UNAND,
  DAFTAR_TOPIK_ASPIRASI,
} from '../../utils/aspirasiConstants';
import { formatTanggalBerita } from '../../utils/beritaHelper';
import { inputClass } from '../../utils/formStyles';

// FR-PUB-05 — Halaman Form Aspirasi & Daftar Aspirasi Terpilih (Anggota 3)
// NFR-04 — Daftar aspirasi di bawah hanya menampilkan aspirasi yang dipilih Admin
// dengan memuat subjek, isi aspirasi, dan tanggal kirim (tanpa nama/kontak pengirim).

const INITIAL_FORM = {
  nama_pengirim: '',
  fakultas: '',
  kontak: '',
  subjek: '',
  isi_aspirasi: '',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_REGEX = /^\+?[0-9][0-9\s().-]{7,24}$/;

function isValidKontakInput(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return true; // Opsional
  if (EMAIL_REGEX.test(trimmed)) return true;
  if (PHONE_CHARS_REGEX.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, '');
    return digits.length >= 8 && digits.length <= 15;
  }
  return false;
}

function formatWaktuKirim(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return '-';
  return `${date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })} pukul ${date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  })} WIB`;
}

function pickSubjekIcon(subjek = '') {
  const lower = subjek.toLowerCase();
  if (lower.includes('akademik') || lower.includes('kurikulum')) return 'school';
  if (lower.includes('ukt') || lower.includes('beasiswa')) return 'payments';
  if (lower.includes('fasilitas') || lower.includes('sarana')) return 'apartment';
  if (lower.includes('administrasi')) return 'badge';
  if (lower.includes('bem') || lower.includes('kinerja')) return 'policy';
  if (lower.includes('hukum') || lower.includes('legislasi')) return 'gavel';
  if (lower.includes('ormawa') || lower.includes('ukm')) return 'groups';
  if (lower.includes('kesehatan') || lower.includes('keamanan')) return 'health_and_safety';
  return 'forum';
}

function PublicAspirasiCard({ item }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = (item.isi_aspirasi || '').length > 220;
  const icon = pickSubjekIcon(item.subjek);

  return (
    <article className="bg-white rounded-3xl border border-slate-200/85 p-6 shadow-[0_8px_28px_-14px_rgba(0,53,39,0.1)] hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-[0_16px_36px_-14px_rgba(0,53,39,0.18)] transition-all duration-300 flex flex-col justify-between gap-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-900 border border-emerald-200/80 leading-snug">
            <span className="material-symbols-outlined text-[16px] text-emerald-700 shrink-0">
              {icon}
            </span>
            <span>{item.subjek}</span>
          </span>
        </div>

        <p
          className={`text-sm sm:text-[15px] text-slate-700 leading-relaxed whitespace-pre-line break-words ${expanded ? '' : 'line-clamp-4'
            }`}
        >
          {item.isi_aspirasi}
        </p>

        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="text-xs font-bold text-emerald-700 hover:text-primary inline-flex items-center gap-1"
          >
            {expanded ? 'Tampilkan ringkas' : 'Baca selengkapnya'}
            <span className="material-symbols-outlined text-[15px]">
              {expanded ? 'expand_less' : 'expand_more'}
            </span>
          </button>
        )}
      </div>

      <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="material-symbols-outlined text-[15px] text-emerald-700">
            calendar_today
          </span>
          {formatTanggalBerita(item.created_at)}
        </span>
        <span className="text-[11px] font-semibold text-emerald-800/80">
          Aspirasi Mahasiswa
        </span>
      </div>
    </article>
  );
}

export default function AspirasiPage() {
  const confirmationRef = useRef(null);

  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] = useState(null);

  const [publikList, setPublikList] = useState([]);
  const [loadingPublik, setLoadingPublik] = useState(true);
  const [subjekFilter, setSubjekFilter] = useState('');

  useEffect(() => {
    let cancelled = false;
    getPublicAspirasi()
      .then((list) => {
        if (!cancelled) setPublikList(list);
      })
      .catch(() => {
        if (!cancelled) setPublikList([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingPublik(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const availableSubjects = useMemo(() => {
    const unique = new Set(
      publikList.map((item) => item.subjek).filter(Boolean)
    );
    return Array.from(unique);
  }, [publikList]);

  const filteredPublikList = useMemo(() => {
    if (!subjekFilter) return publikList;
    return publikList.filter((item) => item.subjek === subjekFilter);
  }, [publikList, subjekFilter]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (submitError) setSubmitError('');
  };

  const validateForm = () => {
    const errors = {};
    const nama = form.nama_pengirim.trim();
    const fakultas = form.fakultas.trim();
    const kontak = form.kontak.trim();
    const subjek = form.subjek.trim();
    const isi = form.isi_aspirasi.trim();

    if (!nama) {
      errors.nama_pengirim = 'Nama atau identitas pengirim wajib diisi.';
    } else if (nama.length < 2) {
      errors.nama_pengirim = 'Nama atau identitas pengirim minimal 2 karakter.';
    } else if (nama.length > 150) {
      errors.nama_pengirim = 'Nama atau identitas pengirim maksimal 150 karakter.';
    }

    if (!fakultas) {
      errors.fakultas = 'Fakultas asal wajib dipilih.';
    }

    if (kontak) {
      if (kontak.length > 150) {
        errors.kontak = 'Kontak pengirim maksimal 150 karakter.';
      } else if (!isValidKontakInput(kontak)) {
        errors.kontak =
          'Masukkan alamat email aktif atau nomor telepon/WhatsApp yang valid (8–15 digit), atau kosongkan.';
      }
    }

    if (!subjek) {
      errors.subjek = 'Subjek atau topik aspirasi wajib dipilih.';
    }

    if (!isi) {
      errors.isi_aspirasi = 'Isi aspirasi atau masukan wajib diisi.';
    } else if (isi.length < 15) {
      errors.isi_aspirasi =
        'Isi aspirasi minimal 15 karakter agar permasalahan dapat dipahami secara utuh.';
    } else if (isi.length > 5000) {
      errors.isi_aspirasi = 'Isi aspirasi maksimal 5.000 karakter.';
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitPublicAspirasi({
        nama_pengirim: form.nama_pengirim.trim(),
        fakultas: form.fakultas.trim(),
        kontak: form.kontak.trim(),
        subjek: form.subjek.trim(),
        isi_aspirasi: form.isi_aspirasi.trim(),
      });

      setSubmittedReceipt({
        id: response?.data?.id,
        fakultas: response?.data?.fakultas || form.fakultas.trim(),
        subjek: response?.data?.subjek || form.subjek.trim(),
        created_at: response?.data?.created_at || new Date().toISOString(),
        message:
          response?.message ||
          'Aspirasi dan masukan Anda telah berhasil dikirim dan tercatat secara rahasia.',
      });
      setForm(INITIAL_FORM);
      setFieldErrors({});

      setTimeout(() => {
        confirmationRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 80);
    } catch (err) {
      const serverFieldErrors = err?.response?.data?.fieldErrors;
      if (serverFieldErrors && typeof serverFieldErrors === 'object') {
        setFieldErrors(serverFieldErrors);
      }
      setSubmitError(
        getErrorMessage(
          err,
          'Gagal mengirim aspirasi. Periksa kembali isian formulir atau coba beberapa saat lagi.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendAnother = () => {
    setSubmittedReceipt(null);
    setSubmitError('');
    setFieldErrors({});
  };

  const isiLength = form.isi_aspirasi.length;

  return (
    <div className="bg-slate-50/60 min-h-[70vh]">
      {/* HERO HEADER */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#003527] via-[#064e3b] to-emerald-800 text-white">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -left-24 -bottom-24 w-72 h-72 rounded-full bg-secondary-fixed/10 blur-3xl pointer-events-none"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/10 border border-white/20">
            <span className="material-symbols-outlined text-[14px]">campaign</span>
            Kanal Komunikasi Dua Arah
          </span>
          <h1 className="mt-3 font-display text-display-mobile sm:text-display">
            Aspirasi &amp; Masukan
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-emerald-50/85 leading-relaxed">
            Ruang resmi bagi seluruh mahasiswa Universitas Andalas untuk menyuarakan
            gagasan, keresahan, dan masukan konstruktif kepada parlemen mahasiswa.
          </p>
        </div>
      </section>

      {/* KONTEN UTAMA */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* KOLOM KIRI / SAMPING: TIPOGRAFI AJAKAN INSPIRATIF */}
          <aside className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#00281d] via-[#003829] to-[#064e3b] text-white p-7 sm:p-9 lg:p-10 shadow-[0_20px_50px_-20px_rgba(0,53,39,0.55)] border border-emerald-800/40">
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-grid-pattern-dark opacity-30 pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-secondary-fixed/15 blur-3xl pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute -bottom-16 -left-16 w-56 h-56 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none"
              />

              {/* Ornamen Tanda Kutip Editorial */}
              <span
                aria-hidden="true"
                className="absolute right-6 top-3 font-serif text-[120px] leading-none text-white/[0.06] select-none pointer-events-none"
              >
                &ldquo;
              </span>

              <div className="relative z-10 space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm">
                  <span className="w-2 h-2 rounded-full bg-secondary-fixed animate-pulse" />
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-emerald-100">
                    Suara Mahasiswa Andalas
                  </span>
                </div>

                <div className="space-y-3">
                  <p className="font-display text-2xl sm:text-3xl lg:text-[32px] font-extrabold leading-[1.2] tracking-tight text-white">
                    Jangan Biarkan Gagasanmu Berhenti di Ruang Kelas.
                  </p>
                  <p className="font-display text-xl sm:text-2xl font-extrabold leading-snug bg-gradient-to-r from-secondary-fixed via-emerald-200 to-white bg-clip-text text-transparent">
                    Ayo, Salurkan Aspirasimu!
                  </p>
                </div>

                <div className="w-14 h-1 rounded-full bg-gradient-to-r from-secondary-fixed to-emerald-400/40" />

                <p className="text-sm sm:text-[15px] text-emerald-50/85 leading-relaxed">
                  Setiap perubahan besar di kampus selalu berawal dari satu keberanian
                  untuk bersuara. Sampaikan keresahan, kritik membangun, maupun ide
                  terbaikmu dari fakultas mana pun. Parlemen hadir untuk mendengar dan
                  mengawalnya.
                </p>

                <div className="pt-5 border-t border-white/15 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 py-3 px-2">
                    <span className="material-symbols-outlined text-[20px] text-secondary-fixed">
                      record_voice_over
                    </span>
                    <p className="mt-1 text-[11px] font-bold tracking-wide text-white">
                      Didengar
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 py-3 px-2">
                    <span className="material-symbols-outlined text-[20px] text-secondary-fixed">
                      balance
                    </span>
                    <p className="mt-1 text-[11px] font-bold tracking-wide text-white">
                      Dikaji
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 py-3 px-2">
                    <span className="material-symbols-outlined text-[20px] text-secondary-fixed">
                      gavel
                    </span>
                    <p className="mt-1 text-[11px] font-bold tracking-wide text-white">
                      Diperjuangkan
                    </p>
                  </div>
                </div>

                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-200/70 text-center pt-1">
                  MPM KM Universitas Andalas
                </p>
              </div>
            </div>
          </aside>

          {/* KOLOM KANAN: FORMULIR PENGIRIMAN / TANDA TERIMA */}
          <div className="lg:col-span-7" ref={confirmationRef}>
            {submittedReceipt ? (
              <div className="bg-white rounded-3xl border border-emerald-200/90 p-6 sm:p-10 shadow-[0_12px_38px_-14px_rgba(0,53,39,0.14)] space-y-6">
                <NotificationBanner
                  type="success"
                  title="Aspirasi Berhasil Terkirim"
                  message={submittedReceipt.message}
                />

                <div className="rounded-2xl bg-emerald-50/60 border border-emerald-200/70 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#003527] text-secondary-fixed flex items-center justify-center shrink-0 shadow-sm">
                      <span className="material-symbols-outlined text-[22px]">
                        verified
                      </span>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                        Tanda Terima Digital
                      </p>
                      <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                        Bukti Pencatatan Aspirasi Mahasiswa
                      </h2>
                    </div>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-emerald-200/60 text-sm">
                    {submittedReceipt.id && (
                      <div>
                        <dt className="text-xs text-slate-500 font-medium">
                          Kode Referensi
                        </dt>
                        <dd className="font-mono font-bold text-primary mt-0.5">
                          #ASP-{String(submittedReceipt.id).padStart(4, '0')}
                        </dd>
                      </div>
                    )}
                    <div>
                      <dt className="text-xs text-slate-500 font-medium">
                        Waktu Diterima
                      </dt>
                      <dd className="font-semibold text-slate-800 mt-0.5">
                        {formatWaktuKirim(submittedReceipt.created_at)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500 font-medium">
                        Fakultas Asal
                      </dt>
                      <dd className="font-semibold text-slate-900 mt-0.5">
                        {submittedReceipt.fakultas}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500 font-medium">
                        Subjek / Topik Aspirasi
                      </dt>
                      <dd className="font-semibold text-slate-900 mt-0.5 break-words">
                        {submittedReceipt.subjek}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleSendAnother}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#003527] to-emerald-700 text-white text-sm font-semibold shadow-md shadow-emerald-900/20 hover:-translate-y-0.5 transition-all"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      add_comment
                    </span>
                    Kirim Aspirasi Lainnya
                  </button>
                  <Link
                    to="/berita"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-sm font-semibold transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      newspaper
                    </span>
                    Lihat Warta Parlemen
                  </Link>
                </div>
              </div>
            ) : (
              <section className="bg-white rounded-3xl border border-slate-200/85 p-6 sm:p-8 lg:p-10 shadow-[0_10px_36px_-14px_rgba(0,53,39,0.1)]">
                <div className="pb-6 border-b border-slate-100 flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[22px]">
                      rate_review
                    </span>
                  </div>
                  <div>
                    <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                      Formulir Aspirasi &amp; Masukan
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-slate-500 leading-relaxed">
                      Lengkapi kolom bertanda wajib (
                      <span className="text-rose-600 font-bold">*</span>) di bawah ini
                      untuk mengirimkan aspirasi Anda.
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="mt-6 space-y-5"
                >
                  {submitError && (
                    <NotificationBanner
                      type="error"
                      title="Pengiriman Belum Berhasil"
                      message={submitError}
                      onClose={() => setSubmitError('')}
                    />
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <FieldLabel htmlFor="aspirasi-nama" required>
                        Nama / Identitas Pengirim
                      </FieldLabel>
                      <input
                        id="aspirasi-nama"
                        name="nama_pengirim"
                        type="text"
                        value={form.nama_pengirim}
                        onChange={handleChange}
                        maxLength={150}
                        placeholder="Masukkan nama atau inisial"
                        className={`${inputClass(fieldErrors.nama_pengirim)} py-2.5`}
                      />
                      <FieldError message={fieldErrors.nama_pengirim} />
                    </div>

                    <div>
                      <label
                        htmlFor="aspirasi-kontak"
                        className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
                      >
                        Kontak (Email / WhatsApp)
                        <span className="ml-1.5 text-[11px] font-medium normal-case tracking-normal text-slate-400">
                          (Opsional)
                        </span>
                      </label>
                      <input
                        id="aspirasi-kontak"
                        name="kontak"
                        type="text"
                        value={form.kontak}
                        onChange={handleChange}
                        maxLength={150}
                        placeholder="email@student.unand.ac.id / 0812xxxx"
                        className={`${inputClass(fieldErrors.kontak)} py-2.5`}
                      />
                      <FieldError message={fieldErrors.kontak} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <FieldLabel htmlFor="aspirasi-fakultas" required>
                        Fakultas
                      </FieldLabel>
                      <select
                        id="aspirasi-fakultas"
                        name="fakultas"
                        value={form.fakultas}
                        onChange={handleChange}
                        className={`${inputClass(fieldErrors.fakultas)} py-2.5`}
                      >
                        <option value="">Pilih fakultas...</option>
                        {DAFTAR_FAKULTAS_UNAND.map((fak) => (
                          <option key={fak} value={fak}>
                            {fak}
                          </option>
                        ))}
                      </select>
                      <FieldError message={fieldErrors.fakultas} />
                    </div>

                    <div>
                      <FieldLabel htmlFor="aspirasi-subjek" required>
                        Subjek / Topik Aspirasi
                      </FieldLabel>
                      <select
                        id="aspirasi-subjek"
                        name="subjek"
                        value={form.subjek}
                        onChange={handleChange}
                        className={`${inputClass(fieldErrors.subjek)} py-2.5`}
                      >
                        <option value="">Pilih subjek / topik...</option>
                        {DAFTAR_TOPIK_ASPIRASI.map((topik) => (
                          <option key={topik} value={topik}>
                            {topik}
                          </option>
                        ))}
                      </select>
                      <FieldError message={fieldErrors.subjek} />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <label
                        htmlFor="aspirasi-isi"
                        className="block text-xs font-bold uppercase tracking-wider text-slate-700"
                      >
                        Isi Aspirasi &amp; Masukan
                        <span className="text-rose-600 ml-0.5">*</span>
                      </label>
                      <span
                        className={`text-[11px] font-medium ${isiLength > 5000 ? 'text-rose-600 font-bold' : 'text-slate-400'
                          }`}
                      >
                        {isiLength.toLocaleString('id-ID')} / 5.000 karakter
                      </span>
                    </div>
                    <textarea
                      id="aspirasi-isi"
                      name="isi_aspirasi"
                      rows={6}
                      value={form.isi_aspirasi}
                      onChange={handleChange}
                      maxLength={5000}
                      placeholder="Tuliskan aspirasi, kritik membangun, atau usulan solusi Anda secara jelas..."
                      className={`${inputClass(fieldErrors.isi_aspirasi)} py-3 leading-relaxed`}
                    />
                    <FieldError message={fieldErrors.isi_aspirasi} />
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-100">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="material-symbols-outlined text-[17px] text-emerald-700 shrink-0">
                        lock
                      </span>
                      <span>
                        Identitas pengirim terjaga kerahasiaannya &amp; tidak ditampilkan di publik.
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#003527] to-emerald-700 text-white text-sm font-bold shadow-lg shadow-emerald-900/20 hover:shadow-xl hover:shadow-emerald-900/30 hover:-translate-y-0.5 active:scale-95 transition-all disabled:opacity-60 shrink-0"
                    >
                      {submitting ? (
                        <>
                          <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                          <span>Mengirim Aspirasi...</span>
                        </>
                      ) : (
                        <>
                          <span>Kirim Aspirasi</span>
                          <span className="material-symbols-outlined text-[18px]">
                            send
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </section>
            )}
          </div>
        </div>

        {/* DAFTAR ASPIRASI TERPILIH (TANPA NAMA PENGIRIM) */}
        <section className="pt-4 border-t border-slate-200/80 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                Suara Mahasiswa Terpilih
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Aspirasi yang Telah Masuk
              </h2>
              <p className="text-sm text-slate-500 max-w-2xl leading-relaxed">
                Aspirasi dan masukan mahasiswa yang telah dihimpun parlemen. Demi
                menjaga privasi, identitas pengirim tidak ditampilkan.
              </p>
            </div>

            {availableSubjects.length > 1 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSubjekFilter('')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${!subjekFilter
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                    }`}
                >
                  Semua Topik
                </button>
                {availableSubjects.map((subj) => {
                  const active = subjekFilter === subj;
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => setSubjekFilter(subj)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${active
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                        }`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {loadingPublik ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-48 bg-white rounded-3xl border border-slate-200/80"
                />
              ))}
            </div>
          ) : filteredPublikList.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-8 sm:p-10 text-center">
              <span className="material-symbols-outlined text-[36px] text-slate-300">
                forum
              </span>
              <p className="mt-2 text-sm font-semibold text-slate-600">
                Belum ada aspirasi terpilih yang ditampilkan saat ini.
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Sampaikan aspirasimu melalui formulir di atas untuk ikut mendorong
                perubahan bersama!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPublikList.map((item) => (
                <PublicAspirasiCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

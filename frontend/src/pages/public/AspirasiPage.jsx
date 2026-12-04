import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FieldError, FieldLabel } from '../../components/common/FormModal';
import NotificationBanner from '../../components/common/NotificationBanner';
import { useBeranda } from '../../context/BerandaContext';
import { getErrorMessage } from '../../services/api';
import { submitPublicAspirasi } from '../../services/aspirasiService';
import { parseKontak } from '../../utils/berandaParser';
import { inputClass } from '../../utils/formStyles';

// FR-PUB-05 — Halaman Form Aspirasi & Masukan Mahasiswa (Anggota 3)
// NFR-04 — Data aspirasi & identitas pengirim tidak pernah ditampilkan ke publik.

const INITIAL_FORM = {
  nama_pengirim: '',
  kontak: '',
  subjek: '',
  isi_aspirasi: '',
};

const QUICK_TOPICS = [
  'Akademik & UKT',
  'Fasilitas & Sarana Kampus',
  'Kemahasiswaan & Ormawa',
  'Produk Hukum & Legislasi',
  'Pengawasan Kinerja BEM',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_REGEX = /^\+?[0-9][0-9\s().-]{7,24}$/;

function isValidKontakInput(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return false;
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

export default function AspirasiPage() {
  const { beranda } = useBeranda();
  const kontakResmi = parseKontak(beranda?.kontak);
  const confirmationRef = useRef(null);

  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (submitError) setSubmitError('');
  };

  const handleSelectTopic = (topic) => {
    setForm((prev) => {
      const current = prev.subjek.trim();
      const prefix = `[${topic}] `;
      if (current.startsWith(prefix)) return prev;
      const cleaned = current.replace(/^\[[^\]]+\]\s*/, '');
      return {
        ...prev,
        subjek: cleaned ? `${prefix}${cleaned}` : prefix,
      };
    });
    if (fieldErrors.subjek) {
      setFieldErrors((prev) => ({ ...prev, subjek: '' }));
    }
  };

  const validateForm = () => {
    const errors = {};
    const nama = form.nama_pengirim.trim();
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

    if (!kontak) {
      errors.kontak = 'Kontak pengirim (email atau nomor WhatsApp/telepon) wajib diisi.';
    } else if (kontak.length > 150) {
      errors.kontak = 'Kontak pengirim maksimal 150 karakter.';
    } else if (!isValidKontakInput(kontak)) {
      errors.kontak =
        'Masukkan alamat email aktif atau nomor telepon/WhatsApp yang valid (8–15 digit).';
    }

    if (!subjek) {
      errors.subjek = 'Subjek atau topik aspirasi wajib diisi.';
    } else if (subjek.length < 4) {
      errors.subjek = 'Subjek atau topik aspirasi minimal 4 karakter.';
    } else if (subjek.length > 255) {
      errors.subjek = 'Subjek atau topik aspirasi maksimal 255 karakter.';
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
        kontak: form.kontak.trim(),
        subjek: form.subjek.trim(),
        isi_aspirasi: form.isi_aspirasi.trim(),
      });

      setSubmittedReceipt({
        id: response?.data?.id,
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
            Suarakan aspirasi, kritik konstruktif, maupun gagasan kebijakan demi
            kemajuan Keluarga Mahasiswa Universitas Andalas. Setiap kiriman dijamin
            kerahasiaan identitasnya.
          </p>
        </div>
      </section>

      {/* KONTEN UTAMA */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* KOLOM FORMULIR / NOTIFIKASI KONFIRMASI */}
          <div className="lg:col-span-7 xl:col-span-8" ref={confirmationRef}>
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

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-emerald-200/60 text-sm">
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
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-slate-500 font-medium">
                        Subjek / Topik Aspirasi
                      </dt>
                      <dd className="font-semibold text-slate-900 mt-0.5 break-words">
                        {submittedReceipt.subjek}
                      </dd>
                    </div>
                  </dl>

                  <p className="text-xs text-slate-600 leading-relaxed pt-1">
                    Data identitas dan isi masukan Anda telah tersimpan secara aman di
                    basis data internal MPM KM UNAND dan{' '}
                    <strong className="text-slate-800">
                      tidak ditampilkan ke halaman publik
                    </strong>
                    . Komisi terkait akan menindaklanjuti sesuai mekanisme parlemen.
                  </p>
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
                      Formulir Pengiriman Aspirasi &amp; Masukan
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-slate-500 leading-relaxed">
                      Lengkapi seluruh kolom bertanda wajib (
                      <span className="text-rose-600 font-bold">*</span>) dengan jelas
                      dan dapat dipertanggungjawabkan.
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
                        placeholder="Contoh: Budi Santoso (FT '23)"
                        className={`${inputClass(fieldErrors.nama_pengirim)} py-2.5`}
                      />
                      <p className="mt-1 text-[11px] text-slate-400">
                        Dapat menyertakan fakultas atau angkatan.
                      </p>
                      <FieldError message={fieldErrors.nama_pengirim} />
                    </div>

                    <div>
                      <FieldLabel htmlFor="aspirasi-kontak" required>
                        Kontak (Email / WhatsApp)
                      </FieldLabel>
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
                      <p className="mt-1 text-[11px] text-slate-400">
                        Digunakan khusus apabila diperlukan konfirmasi lanjut.
                      </p>
                      <FieldError message={fieldErrors.kontak} />
                    </div>
                  </div>

                  <div>
                    <FieldLabel htmlFor="aspirasi-subjek" required>
                      Subjek / Topik Aspirasi
                    </FieldLabel>

                    {/* Pilihan Cepat Topik */}
                    <div className="flex flex-wrap gap-1.5 mb-2.5">
                      {QUICK_TOPICS.map((topic) => {
                        const active = form.subjek.startsWith(`[${topic}]`);
                        return (
                          <button
                            key={topic}
                            type="button"
                            onClick={() => handleSelectTopic(topic)}
                            className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                              active
                                ? 'bg-primary text-white border-primary'
                                : 'bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-800 border-slate-200 hover:border-emerald-200'
                            }`}
                          >
                            {topic}
                          </button>
                        );
                      })}
                    </div>

                    <input
                      id="aspirasi-subjek"
                      name="subjek"
                      type="text"
                      value={form.subjek}
                      onChange={handleChange}
                      maxLength={255}
                      placeholder="Ringkasan pokok persoalan atau usulan..."
                      className={`${inputClass(fieldErrors.subjek)} py-2.5`}
                    />
                    <FieldError message={fieldErrors.subjek} />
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
                        className={`text-[11px] font-medium ${
                          isiLength > 5000 ? 'text-rose-600 font-bold' : 'text-slate-400'
                        }`}
                      >
                        {isiLength.toLocaleString('id-ID')} / 5.000 karakter
                      </span>
                    </div>
                    <textarea
                      id="aspirasi-isi"
                      name="isi_aspirasi"
                      rows={7}
                      value={form.isi_aspirasi}
                      onChange={handleChange}
                      maxLength={5000}
                      placeholder="Uraikan kronologi, lokasi/unit terkait, dampak yang dirasakan mahasiswa, serta harapan atau usulan solusi..."
                      className={`${inputClass(fieldErrors.isi_aspirasi)} py-3 leading-relaxed`}
                    />
                    <FieldError message={fieldErrors.isi_aspirasi} />
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-100">
                    <div className="flex items-start gap-2 text-xs text-slate-500 max-w-md">
                      <span className="material-symbols-outlined text-[18px] text-emerald-700 shrink-0 mt-0.5">
                        lock
                      </span>
                      <span>
                        Identitas &amp; kontak pengirim bersifat rahasia dan hanya dapat
                        diakses oleh pengurus berwenang MPM KM UNAND.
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

          {/* KOLOM INFORMASI PRIVASI (NFR-04) & ALUR PENYALURAN */}
          <aside className="lg:col-span-5 xl:col-span-4 space-y-6">
            {/* Kartu Jaminan Privasi NFR-04 */}
            <div className="bg-gradient-to-br from-[#003527] via-[#064e3b] to-emerald-900 text-white rounded-3xl p-6 sm:p-7 shadow-lg shadow-emerald-950/20 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="absolute -right-10 -bottom-10 w-36 h-36 rounded-full bg-secondary-fixed/15 blur-2xl pointer-events-none"
              />
              <div className="relative z-10 space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-white/12 border border-white/20 flex items-center justify-center text-secondary-fixed">
                  <span className="material-symbols-outlined text-[22px]">
                    shield_lock
                  </span>
                </div>
                <h3 className="font-display text-base sm:text-lg font-extrabold">
                  Perlindungan Privasi Pengirim
                </h3>
                <p className="text-xs sm:text-sm text-emerald-50/90 leading-relaxed">
                  Seluruh aspirasi, nama, dan kontak yang Anda kirimkan disimpan
                  secara tertutup serta{' '}
                  <strong className="text-white">
                    tidak pernah dipublikasikan di halaman publik
                  </strong>
                  . Hanya pengurus resmi MPM KM UNAND terautentikasi yang dapat
                  menelaah laporan Anda.
                </p>
              </div>
            </div>

            {/* Alur Tindak Lanjut Aspirasi */}
            <div className="bg-white rounded-3xl border border-slate-200/85 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.08)] space-y-5">
              <h3 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-emerald-700">
                  account_tree
                </span>
                Alur Penanganan Aspirasi
              </h3>

              <ol className="space-y-4 text-sm">
                <li className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <div>
                    <p className="font-bold text-slate-800">Pencatatan Otomatis</p>
                    <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                      Formulir masuk langsung tercatat ke sistem internal parlemen
                      beserta waktu pengiriman.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <div>
                    <p className="font-bold text-slate-800">
                      Verifikasi &amp; Kajian Komisi
                    </p>
                    <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                      Komisi Aspirasi memverifikasi substansi laporan dan menyusun
                      kajian advokasi.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <div>
                    <p className="font-bold text-slate-800">Advokasi Konstitusional</p>
                    <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                      Disampaikan melalui rapat pengawasan atau audiensi resmi dengan
                      pemangku kebijakan kampus.
                    </p>
                  </div>
                </li>
              </ol>

              <div className="pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                <p className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                  Sekretariat MPM KM UNAND
                </p>
                <p className="leading-relaxed">
                  {kontakResmi.alamat ||
                    'Gedung Pusat Kegiatan Mahasiswa Lt. 2, Kampus Limau Manis, Padang'}
                </p>
                <p className="font-semibold text-emerald-800">
                  {kontakResmi.email || 'mpm@km.unand.ac.id'}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

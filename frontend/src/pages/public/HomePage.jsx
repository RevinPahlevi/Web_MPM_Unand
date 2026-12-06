import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import InstagramLink from '../../components/common/InstagramLink';
import NotificationBanner from '../../components/common/NotificationBanner';
import { useBeranda } from '../../context/BerandaContext';
import {
  parseKontak,
  parseMisiItems,
  parseParagraphs,
  resolveMediaUrl,
} from '../../utils/berandaParser';

const DEFAULT_FALLBACK = {
  judul: 'Parlemen Berintegritas, Mengawal Aspirasi Mahasiswa Andalas',
  deskripsi_mpm:
    'Majelis Permusyawaratan Mahasiswa Keluarga Mahasiswa Universitas Andalas (MPM KM UNAND) merupakan lembaga legislatif tertinggi mahasiswa yang memegang kedaulatan mahasiswa melalui fungsi legislasi, pengawasan, dan penyaluran aspirasi.',
  visi: 'Terwujudnya MPM KM Universitas Andalas sebagai lembaga legislatif kemahasiswaan yang berintegritas, responsif, transparan, dan berkeadilan demi kemaslahatan Keluarga Mahasiswa Universitas Andalas.',
  misi: [
    'Penguatan Legislasi: Perumusan regulasi yang adaptif, aplikatif, dan berpihak nyata kepada kesejahteraan seluruh mahasiswa.',
    'Pengawasan Konstruktif: Melakukan pengawasan independen dan solutif terhadap eksekutif kemahasiswaan demi akuntabilitas program.',
    'Kanalisasi Aspirasi: Penyerapan suara mahasiswa secara komprehensif, inklusif, dan dapat dipertanggungjawabkan ke pihak kampus.',
    'Tata Kelola Transparan: Peningkatan sistem administrasi yang tertib, modern, terbuka, dan dapat diakses bebas oleh mahasiswa.',
  ].join('\n'),
  gambar_utama: '',
  kontak: [
    'Alamat: Gedung Pusat Kegiatan Mahasiswa Lt. 2, Kampus Limau Manis, Padang, Sumatera Barat 25163',
    'Jam Layanan: Senin - Jumat, Pukul 09.00 - 17.00 WIB (Sesuai kalender akademik aktif universitas)',
    'Email: mpm@km.unand.ac.id',
    'Telepon: +62 812-6789-0123',
  ].join('\n'),
};

export default function HomePage() {
  const { beranda, loading, error, refreshBeranda } = useBeranda();

  const content = beranda || DEFAULT_FALLBACK;
  const paragraphs = parseParagraphs(content.deskripsi_mpm);
  const heroSummary = paragraphs[0] || content.deskripsi_mpm;
  const misiItems = parseMisiItems(content.misi);
  const kontak = parseKontak(content.kontak);
  const heroImageUrl = resolveMediaUrl(content.gambar_utama);

  useEffect(() => {
    const cards = document.querySelectorAll('.reveal-card');
    if (cards.length === 0) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      cards.forEach((card) => card.classList.add('revealed'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            obs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -30px 0px', threshold: 0.08 }
    );

    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [beranda, loading]);

  return (
    <div className="flex flex-col w-full bg-white">
      {/* SECTION 1: HERO PARLEMEN (Dimulai dari y=0 tepat di belakang navbar) */}
      <section
        data-navbar-theme="dark"
        className="relative w-full overflow-hidden bg-gradient-to-br from-[#00281d] via-[#003829] to-[#041a12] text-on-primary border-b border-primary-container/40"
      >
        <div className="absolute inset-0 bg-grid-pattern-dark opacity-35 pointer-events-none" />
        <div
          className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-secondary/30 blur-[120px] pointer-events-none"
          style={{ animation: 'pulseGlow 8s ease-in-out infinite' }}
        />
        <div
          className="absolute top-1/3 -right-24 w-[32rem] h-[32rem] rounded-full bg-primary-fixed-dim/20 blur-[140px] pointer-events-none"
          style={{ animation: 'pulseGlow 10s ease-in-out infinite 2s' }}
        />
        <div
          className="absolute top-28 right-1/4 w-3 h-3 rounded-full bg-secondary-fixed opacity-40 blur-[1px] pointer-events-none"
          style={{ animation: 'floatParticle 6s ease-in-out infinite' }}
        />
        <div
          className="absolute bottom-20 left-12 w-4 h-4 rounded-full bg-tertiary-fixed-dim opacity-30 blur-[1px] pointer-events-none"
          style={{ animation: 'floatParticle 8s ease-in-out infinite 1s' }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-28 pb-14 lg:pt-36 lg:pb-24 z-10">
          {/* Peringatan jika API/DB belum tersambung saat development */}
          {error && (
            <div className="mb-8">
              <NotificationBanner
                type="warning"
                title="Mode Pratinjau Data Awal"
                message={`${error} Menampilkan konten standar sementara hingga database terhubung.`}
              />
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={refreshBeranda}
                  className="text-xs font-semibold text-secondary-fixed hover:underline"
                >
                  Coba Muat Ulang dari Server
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Kolom Kiri: Judul & Aksi */}
            <div className="lg:col-span-7 flex flex-col gap-6 hero-stagger-1">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-primary-container/70 border border-primary-fixed/20 text-primary-fixed w-fit backdrop-blur-md shadow-sm">
                <span className="material-symbols-outlined text-[18px] text-secondary-fixed">
                  gavel
                </span>
                <span className="font-label-sm text-label-sm uppercase tracking-wider font-semibold">
                  Parlemen Mahasiswa Universitas Andalas
                </span>
              </div>

              {loading ? (
                <div className="space-y-3 animate-pulse">
                  <div className="h-10 bg-white/15 rounded-lg w-11/12" />
                  <div className="h-10 bg-white/15 rounded-lg w-3/4" />
                  <div className="h-20 bg-white/10 rounded-lg w-full mt-2" />
                </div>
              ) : (
                <>
                  <h1 className="font-display text-display-mobile sm:text-display text-white leading-tight tracking-tight drop-shadow-sm">
                    {content.judul}
                  </h1>
                  <p className="font-body-lg text-base sm:text-lg text-on-primary-container max-w-2xl leading-relaxed">
                    {heroSummary}
                  </p>
                </>
              )}

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/undang-undang"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-secondary-container text-on-secondary-fixed font-label-lg text-sm rounded-lg hover:bg-secondary-fixed hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-secondary-container/20 font-bold"
                >
                  <span>Jelajahi Produk Hukum</span>
                  <span className="material-symbols-outlined text-[20px]">
                    menu_book
                  </span>
                </Link>
                <Link
                  to="/aspirasi"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/25 font-label-lg text-sm rounded-lg backdrop-blur-md hover:scale-[1.02] active:scale-[0.98] transition-all shadow-sm"
                >
                  <span>Sampaikan Aspirasi</span>
                  <span className="material-symbols-outlined text-[20px] text-tertiary-fixed">
                    campaign
                  </span>
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-8 border-t border-white/15 mt-2">
                <div className="flex flex-col p-3 rounded-lg bg-white/5 border border-white/10 backdrop-blur-sm interactive-card">
                  <span className="font-headline-md text-xl sm:text-2xl text-secondary-fixed font-bold">
                    15
                  </span>
                  <span className="font-body-sm text-xs text-on-primary-container">
                    Fakultas Terwakili
                  </span>
                </div>
                <div className="flex flex-col p-3 rounded-lg bg-white/5 border border-white/10 backdrop-blur-sm interactive-card">
                  <span className="font-headline-md text-xl sm:text-2xl text-secondary-fixed font-bold">
                    3 Pilar
                  </span>
                  <span className="font-body-sm text-xs text-on-primary-container">
                    Fungsi Konstitusional
                  </span>
                </div>
                <div className="flex flex-col p-3 rounded-lg bg-white/5 border border-white/10 backdrop-blur-sm interactive-card">
                  <span className="font-headline-md text-xl sm:text-2xl text-secondary-fixed font-bold">
                    100%
                  </span>
                  <span className="font-body-sm text-xs text-on-primary-container">
                    Transparansi Publik
                  </span>
                </div>
              </div>
            </div>

            {/* Kolom Kanan: Gambar Utama Dinamis */}
            <div className="lg:col-span-5 relative mt-4 lg:mt-0 hero-stagger-2">
              <div className="relative p-2 rounded-2xl bg-gradient-to-b from-primary-fixed/30 via-white/10 to-transparent backdrop-blur-xl shadow-2xl shadow-emerald-950/60">
                <div className="relative rounded-xl overflow-hidden aspect-[4/3] bg-primary-container interactive-card">
                  {heroImageUrl ? (
                    <img
                      src={heroImageUrl}
                      alt={content.judul}
                      className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#064e3b] via-[#003527] to-[#022017] flex flex-col items-center justify-center p-8 text-center">
                      <div className="w-20 h-20 rounded-2xl bg-white/10 border border-primary-fixed/25 flex items-center justify-center mb-4 text-secondary-fixed shadow-lg">
                        <span className="material-symbols-outlined text-[42px]">
                          account_balance
                        </span>
                      </div>
                      <p className="font-headline-sm text-lg font-bold text-white">
                        MPM KM Universitas Andalas
                      </p>
                      <p className="mt-1 text-xs text-on-primary-container max-w-xs">
                        Ruang Sidang Paripurna &amp; Rumah Aspirasi Keluarga
                        Mahasiswa Universitas Andalas
                      </p>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/25 to-transparent pointer-events-none" />
                  <div className="absolute bottom-0 inset-x-0 p-5 flex items-center justify-between text-on-primary">
                    <div className="flex flex-col">
                      <span className="font-label-sm text-[11px] uppercase tracking-widest text-secondary-fixed font-semibold">
                        Sidang Paripurna KM UNAND
                      </span>
                      <span className="font-title-md text-sm sm:text-base font-semibold text-white">
                        Lembaga Legislatif Mahasiswa
                      </span>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-primary/70 border border-primary-fixed/30 backdrop-blur-md flex items-center justify-center text-on-primary shadow">
                      <span className="material-symbols-outlined text-[20px]">
                        account_balance
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: PROFIL, VISI & MISI, DAN TUGAS POKOK & FUNGSI */}
      <section className="relative w-full bg-white pt-14 pb-10 lg:pt-20 lg:pb-12 overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-40 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-12 z-10">
          {/* Penjelasan / Profil Lengkap MPM UNAND */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start reveal-card">
            <div className="lg:col-span-4 flex flex-col gap-2">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-bold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-secondary" />
                Tentang Lembaga
              </span>
              <h2 className="font-headline-lg text-2xl sm:text-headline-lg text-primary tracking-tight">
                Kedaulatan Mahasiswa dalam Satu Dewan Representatif
              </h2>
            </div>

            <div className="lg:col-span-8 flex flex-col gap-4 font-body-lg text-base text-on-surface-variant leading-relaxed">
              {paragraphs.length > 0 ? (
                paragraphs.map((paragraph, idx) => <p key={idx}>{paragraph}</p>)
              ) : (
                <p>{content.deskripsi_mpm}</p>
              )}
            </div>
          </div>

          {/* Visi & Misi Bento Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-2">
            {/* Visi */}
            <div className="lg:col-span-5 bg-gradient-to-br from-primary via-[#003d2e] to-primary-container text-on-primary rounded-2xl p-8 flex flex-col justify-between shadow-lg shadow-emerald-900/25 relative overflow-hidden interactive-card reveal-card border border-primary-fixed/20">
              <div className="absolute -right-8 -bottom-8 w-44 h-44 rounded-full bg-secondary/20 blur-2xl pointer-events-none" />
              <div className="flex flex-col gap-4 z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-white/15 backdrop-blur-md text-secondary-fixed w-fit font-label-sm text-label-sm uppercase tracking-wider border border-secondary-fixed/20">
                  <span className="material-symbols-outlined text-[16px]">
                    visibility
                  </span>
                  Visi Utama
                </div>
                <h3 className="font-title-lg text-lg text-white font-bold">
                  Arah Strategis Parlemen
                </h3>
                <p className="font-body-lg text-base text-on-primary-container leading-relaxed italic border-l-2 border-secondary-fixed pl-4 my-2">
                  &ldquo;{content.visi}&rdquo;
                </p>
              </div>
              <div className="pt-8 flex items-center gap-3 text-on-primary-container z-10 border-t border-primary-container/60">
                <span className="material-symbols-outlined text-[20px] text-tertiary-fixed">
                  verified
                </span>
                <span className="font-label-md text-xs">
                  Konstitusi Keluarga Mahasiswa Universitas Andalas
                </span>
              </div>
            </div>

            {/* Misi */}
            <div className="lg:col-span-7 bg-white border border-emerald-900/15 rounded-2xl p-8 shadow-md shadow-emerald-800/15 flex flex-col justify-between interactive-card reveal-card">
              <div className="flex flex-col gap-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-surface-container-low text-secondary w-fit font-label-sm text-label-sm uppercase tracking-wider font-semibold">
                  <span className="material-symbols-outlined text-[16px]">
                    assignment
                  </span>
                  Pilar Misi
                </div>
                <h3 className="font-title-lg text-lg text-primary font-bold">
                  Misi Pengabdian MPM KM UNAND
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  {misiItems.map((item) => (
                    <div
                      key={item.number}
                      className="p-4 rounded-xl bg-surface-container-low border border-emerald-900/10 shadow-sm shadow-emerald-800/15 hover:shadow-md hover:shadow-emerald-700/20 hover:border-secondary/40 transition-all flex flex-col gap-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-primary text-on-primary flex items-center justify-center text-xs font-bold shadow-sm shrink-0">
                          {item.number}
                        </span>
                        <h4 className="font-title-md text-sm sm:text-base text-primary font-semibold">
                          {item.title}
                        </h4>
                      </div>
                      <p className="font-body-md text-sm text-on-surface-variant leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Tugas & Fungsi Kelembagaan (3 Kartu Resmi) */}
          <div className="flex flex-col gap-6 mt-4">
            <div className="flex flex-col gap-1 reveal-card">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-bold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-secondary" />
                Trikarsa Parlemen
              </span>
              <h2 className="font-headline-lg text-2xl sm:text-headline-lg text-primary tracking-tight">
                Tugas Pokok &amp; Fungsi MPM KM UNAND
              </h2>
              <p className="font-body-md text-sm text-on-surface-variant max-w-2xl">
                Tiga pilar konstitusional yang dijalankan oleh segenap pimpinan
                komisi dan anggota MPM KM Universitas Andalas.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Fungsi Legislasi */}
              <div className="bg-white border border-emerald-900/15 rounded-2xl p-8 shadow-md shadow-emerald-800/15 flex flex-col justify-between gap-6 interactive-card reveal-card relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full pointer-events-none group-hover:scale-125 transition-transform" />
                <div className="flex flex-col gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                    <span className="material-symbols-outlined text-[24px]">
                      gavel
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold">
                      Fungsi Pertama
                    </span>
                    <h3 className="font-headline-sm text-xl text-primary font-bold">
                      Fungsi Legislasi
                    </h3>
                  </div>
                  <p className="font-body-md text-sm text-on-surface-variant leading-relaxed">
                    Perumusan, pembahasan mendalam, serta pengesahan
                    Undang-Undang, Peraturan Mahasiswa, dan produk ketetapan
                    resmi yang mengatur tata kehidupan KM UNAND secara
                    berkeadilan.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-on-surface-variant">
                    Komisi Legislasi &amp; Hukum
                  </span>
                  <Link
                    to="/undang-undang"
                    className="text-xs text-primary hover:text-secondary flex items-center gap-1 font-semibold group/link"
                  >
                    <span>Lihat Produk Hukum</span>
                    <span className="material-symbols-outlined text-[16px] group-hover/link:translate-x-1 transition-transform">
                      arrow_forward
                    </span>
                  </Link>
                </div>
              </div>

              {/* Fungsi Pengawasan */}
              <div
                className="bg-white border border-emerald-900/15 rounded-2xl p-8 shadow-md shadow-emerald-800/15 flex flex-col justify-between gap-6 interactive-card reveal-card relative overflow-hidden group"
                style={{ transitionDelay: '100ms' }}
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-secondary/5 rounded-bl-full pointer-events-none group-hover:scale-125 transition-transform" />
                <div className="flex flex-col gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 text-primary flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                    <span className="material-symbols-outlined text-[24px]">
                      policy
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold">
                      Fungsi Kedua
                    </span>
                    <h3 className="font-headline-sm text-xl text-primary font-bold">
                      Fungsi Pengawasan
                    </h3>
                  </div>
                  <p className="font-body-md text-sm text-on-surface-variant leading-relaxed">
                    Pengawasan berkala, evaluasi kinerja terukur, dan peninjauan
                    komprehensif atas pelaksanaan program kerja serta kebijakan
                    BEM KM UNAND dan badan eksekutif kemahasiswaan.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-on-surface-variant">
                    Komisi Pengawasan Kebijakan
                  </span>
                  <Link
                    to="/berita"
                    className="text-xs text-primary hover:text-secondary flex items-center gap-1 font-semibold group/link"
                  >
                    <span>Warta Sidang</span>
                    <span className="material-symbols-outlined text-[16px] group-hover/link:translate-x-1 transition-transform">
                      arrow_forward
                    </span>
                  </Link>
                </div>
              </div>

              {/* Fungsi Penyaluran Aspirasi */}
              <div
                className="bg-white border border-emerald-900/15 rounded-2xl p-8 shadow-md shadow-emerald-800/15 flex flex-col justify-between gap-6 interactive-card reveal-card relative overflow-hidden group"
                style={{ transitionDelay: '200ms' }}
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-secondary-container/25 rounded-bl-full pointer-events-none group-hover:scale-125 transition-transform" />
                <div className="flex flex-col gap-4">
                  <div className="w-12 h-12 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                    <span className="material-symbols-outlined text-[24px]">
                      forum
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold">
                      Fungsi Ketiga
                    </span>
                    <h3 className="font-headline-sm text-xl text-primary font-bold">
                      Penyaluran Aspirasi
                    </h3>
                  </div>
                  <p className="font-body-md text-sm text-on-surface-variant leading-relaxed">
                    Penjaringan aspirasi mahasiswa, pemrosesan kajian analitis,
                    dengar pendapat umum, hingga advokasi resmi kepada pimpinan
                    Rektorat Universitas Andalas secara konstitusional.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-on-surface-variant">
                    Komisi Aspirasi &amp; Humas
                  </span>
                  <Link
                    to="/aspirasi"
                    className="text-xs text-primary hover:text-secondary flex items-center gap-1 font-semibold group/link"
                  >
                    <span>Kirim Aspirasi</span>
                    <span className="material-symbols-outlined text-[16px] group-hover/link:translate-x-1 transition-transform">
                      arrow_forward
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: INFORMASI UMUM & KONTAK RESMI */}
      <section className="relative w-full bg-white pt-4 pb-14 lg:pt-6 lg:pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-40 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 z-10">
          <div className="bg-white rounded-2xl p-8 lg:p-12 shadow-lg shadow-emerald-800/15 border border-emerald-900/15 reveal-card">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 flex flex-col gap-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-surface-container text-primary w-fit font-label-sm text-label-sm uppercase tracking-wider font-semibold border border-outline-variant/30">
                  <span className="material-symbols-outlined text-[16px] text-secondary">
                    support_agent
                  </span>
                  Sekretariat Jenderal
                </div>
                <h2 className="font-headline-md text-2xl text-primary font-bold">
                  Layanan Informasi &amp; Kontak Resmi Parlemen
                </h2>
                <p className="font-body-md text-sm text-on-surface-variant leading-relaxed">
                  Mahasiswa dan sivitas akademika Universitas Andalas dapat
                  berkoordinasi langsung dengan Sekretariat MPM KM UNAND untuk
                  urusan audiensi, penyerahan berkas draf, maupun permohonan
                  informasi publik kelembagaan.
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <Link
                    to="/aspirasi"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-on-primary text-xs sm:text-sm rounded-lg hover:bg-secondary hover:scale-[1.02] active:scale-[0.98] transition-all shadow-md font-semibold"
                  >
                    <span>Formulir Aspirasi Terbuka</span>
                    <span className="material-symbols-outlined text-[18px]">
                      send
                    </span>
                  </Link>
                  <InstagramLink
                    iconClassName="w-[18px] h-[18px]"
                    className="inline-flex items-center gap-2 px-5 py-3 bg-white text-primary text-xs sm:text-sm rounded-lg border border-emerald-900/15 hover:bg-emerald-50 hover:scale-[1.02] active:scale-[0.98] transition-all font-semibold"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Alamat */}
                <div className="p-6 rounded-xl bg-surface-container-low border border-emerald-900/10 interactive-card flex flex-col gap-3">
                  <div className="w-10 h-10 rounded-lg bg-white text-primary flex items-center justify-center shadow-sm shadow-emerald-800/15">
                    <span className="material-symbols-outlined text-[20px] text-secondary">
                      location_on
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] uppercase tracking-wider text-outline font-bold">
                      Alamat Sekretariat
                    </span>
                    <p className="text-sm text-primary font-semibold leading-snug">
                      {kontak.alamat ||
                        'Gedung Pusat Kegiatan Mahasiswa Lt. 2, Kampus Limau Manis, Padang'}
                    </p>
                  </div>
                </div>

                {/* Jam Layanan */}
                <div className="p-6 rounded-xl bg-surface-container-low border border-emerald-900/10 interactive-card flex flex-col gap-3">
                  <div className="w-10 h-10 rounded-lg bg-white text-primary flex items-center justify-center shadow-sm shadow-emerald-800/15">
                    <span className="material-symbols-outlined text-[20px] text-secondary">
                      schedule
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] uppercase tracking-wider text-outline font-bold">
                      Waktu Layanan
                    </span>
                    <p className="text-sm text-primary font-semibold leading-snug">
                      {kontak.jamLayanan ||
                        'Senin - Jumat, Pukul 09.00 - 17.00 WIB'}
                    </p>
                  </div>
                </div>

                {/* Email */}
                <div className="p-6 rounded-xl bg-surface-container-low border border-emerald-900/10 interactive-card flex flex-col gap-3">
                  <div className="w-10 h-10 rounded-lg bg-white text-primary flex items-center justify-center shadow-sm shadow-emerald-800/15">
                    <span className="material-symbols-outlined text-[20px] text-secondary">
                      mail
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] uppercase tracking-wider text-outline font-bold">
                      Surat Elektronik
                    </span>
                    <p className="text-sm text-primary font-semibold break-all">
                      {kontak.email || 'mpm@km.unand.ac.id'}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      Korespondensi surat undangan, draf regulasi, &amp; rilis
                      resmi
                    </p>
                  </div>
                </div>

                {/* Telepon / Kontak Tambahan */}
                <div className="p-6 rounded-xl bg-surface-container-low border border-emerald-900/10 interactive-card flex flex-col gap-3">
                  <div className="w-10 h-10 rounded-lg bg-white text-primary flex items-center justify-center shadow-sm shadow-emerald-800/15">
                    <span className="material-symbols-outlined text-[20px] text-secondary">
                      call
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] uppercase tracking-wider text-outline font-bold">
                      Narahubung Resmi
                    </span>
                    <p className="text-sm text-primary font-semibold">
                      {kontak.telepon || '+62 812-6789-0123'}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {kontak.lainnya.length > 0
                        ? kontak.lainnya.join(' • ')
                        : 'Sekretariat MPM KM Universitas Andalas'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FLOATING ACTION BUTTON: SAMPAIKAN ASPIRASI (Icon-only, melebar saat hover) */}
      {createPortal(
        <Link
          to="/aspirasi"
          aria-label="Sampaikan Aspirasi"
          className="fixed bottom-6 right-6 z-40 group inline-flex items-center p-3.5 rounded-full bg-gradient-to-br from-primary via-primary-container to-secondary text-white shadow-xl shadow-primary/30 border border-secondary-fixed/30 hover:shadow-2xl hover:shadow-primary/40 hover:-translate-y-1 active:scale-95 transition-all duration-300 ease-out"
        >
          <span className="relative flex h-7 w-7 shrink-0 items-center justify-center">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary-fixed opacity-40" />
            <span className="material-symbols-outlined relative text-[24px] text-secondary-fixed group-hover:rotate-12 transition-transform duration-300">
              campaign
            </span>
          </span>
          <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 ml-0 pr-0 group-hover:max-w-[180px] group-hover:opacity-100 group-hover:ml-2.5 group-hover:pr-1.5 group-focus-visible:max-w-[180px] group-focus-visible:opacity-100 group-focus-visible:ml-2.5 group-focus-visible:pr-1.5 font-label-lg text-sm font-bold tracking-wide transition-all duration-300 ease-out">
            Sampaikan Aspirasi
          </span>
        </Link>,
        document.body
      )}
    </div>
  );
}

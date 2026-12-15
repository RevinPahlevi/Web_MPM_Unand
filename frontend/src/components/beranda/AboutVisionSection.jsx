import { useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Layers,
  Megaphone,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import {
  parseMisiItems,
  parseParagraphs,
  resolveMediaUrl,
} from '../../utils/berandaParser';
import logoArunika from '../../pages/public/arunikamandala.webp';
import logoMpm from '../../pages/public/logompm.webp';
import SectionHeading from './SectionHeading';

const PILLAR_ICONS = [
  Scale,
  Eye,
  Megaphone,
  Layers,
  ShieldCheck,
  BookOpen,
  Users,
  Compass,
];

const PILLAR_ACCENTS = [
  'text-[#F5A623] bg-[#F5A623]/12 border-[#F5A623]/25',
  'text-[#34D399] bg-emerald-500/12 border-emerald-400/25',
];

const DEFAULT_PILLARS = [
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

const DEFAULT_DESKRIPSI_KABINET = [
  'Parlemen Arunika Mandala hadir sebagai simbol cahaya fajar yang membawa semangat pembaruan, transparansi, dan kolaborasi aktif dalam mengawal aspirasi Keluarga Mahasiswa Universitas Andalas.',
  'Berlandaskan integritas dan musyawarah mufakat, Parlemen Arunika Mandala berkomitmen memperkuat fungsi legislasi, pengawasan konstruktif, serta menjembatani suara mahasiswa dari seluruh fakultas menuju tata kelola kampus yang inklusif dan progresif.',
];

export default function AboutVisionSection({ beranda }) {
  const [activeSlide, setActiveSlide] = useState(0);

  const mpmParagraphs = parseParagraphs(beranda?.deskripsi_mpm);
  const kabinetParagraphs = parseParagraphs(beranda?.deskripsi_kabinet);
  const misiItems = parseMisiItems(beranda?.misi);

  const mpmLogoUrl = resolveMediaUrl(beranda?.logo_mpm) || logoMpm;
  const kabinetLogoUrl = resolveMediaUrl(beranda?.logo_kabinet) || logoArunika;
  const namaKabinet = beranda?.nama_kabinet || 'Arunika Mandala';
  const periodeAktif = beranda?.periode_aktif || 'Periode 2025/2026';

  const rawPillars = Array.isArray(beranda?.pilar_utama)
    ? beranda.pilar_utama
    : DEFAULT_PILLARS;

  const pillars = rawPillars
    .filter((item) => item?.title?.trim() || item?.description?.trim())
    .map((item, idx) => ({
      icon: PILLAR_ICONS[idx % PILLAR_ICONS.length],
      accent: PILLAR_ACCENTS[idx % PILLAR_ACCENTS.length],
      title: item?.title?.trim() || `Pilar ${idx + 1}`,
      description: item?.description?.trim() || '',
    }));

  const pillarGridClass =
    pillars.length === 1
      ? 'grid-cols-1 max-w-md mx-auto'
      : pillars.length === 2
      ? 'grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto'
      : pillars.length === 3
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-2 lg:grid-cols-4';

  const slides = [
    {
      id: 'mpm',
      tabLabel: 'MPM KM UNAND',
      badge: 'Tentang Kami',
      titleWhite: 'Mengenal',
      titleGold: 'MPM KM UNAND',
      logoUrl: mpmLogoUrl,
      logoAlt: 'Logo MPM KM Universitas Andalas',
      logoCaption: `MPM KM UNAND • ${periodeAktif}`,
      paragraphs:
        mpmParagraphs.length > 0
          ? mpmParagraphs
          : beranda?.deskripsi_mpm
          ? [beranda.deskripsi_mpm]
          : [],
    },
    {
      id: 'parlemen',
      tabLabel: namaKabinet,
      badge: 'Identitas Parlemen',
      titleWhite: 'Mengenal',
      titleGold: namaKabinet,
      logoUrl: kabinetLogoUrl,
      logoAlt: `Logo Parlemen ${namaKabinet} MPM KM Universitas Andalas`,
      logoCaption: `${namaKabinet} • ${periodeAktif}`,
      paragraphs:
        kabinetParagraphs.length > 0
          ? kabinetParagraphs
          : DEFAULT_DESKRIPSI_KABINET,
    },
  ];

  // Geser (swipe) slider dengan jari di perangkat sentuh
  const touchStartX = useRef(null);
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 50) return;
    if (delta < 0) handleNextSlide();
    else handlePrevSlide();
  };

  const handlePrevSlide = () => {
    setActiveSlide((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const handleNextSlide = () => {
    setActiveSlide((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
  };

  return (
    <section
      id="tentang"
      className="relative w-full bg-[#071A12] py-14 sm:py-20 lg:py-24 overflow-hidden scroll-mt-16"
    >
      <Sparkles
        aria-hidden="true"
        className="absolute top-14 left-8 w-8 h-8 text-[#F5A623] opacity-15 pointer-events-none"
      />
      <Sparkles
        aria-hidden="true"
        className="absolute bottom-20 right-10 w-9 h-9 text-[#34D399] opacity-15 pointer-events-none"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Slider Mengenal MPM KM UNAND & Mengenal Parlemen */}
        <div className="reveal-card">
          <div
            className="overflow-hidden touch-pan-y"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${activeSlide * 100}%)` }}
            >
              {slides.map((slide) => (
                <div key={slide.id} className="w-full shrink-0">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-12 items-center">
                    {/* Kolom Kiri: Logo */}
                    <div className="lg:col-span-5 flex flex-col items-center justify-center">
                      <div className="relative flex items-center justify-center p-6 sm:p-8">
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full bg-emerald-400/15 blur-3xl pointer-events-none"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute -bottom-2 -right-2 w-36 h-36 rounded-full bg-[#F5A623]/15 blur-2xl pointer-events-none"
                        />
                        <div className="relative w-44 h-44 sm:w-64 sm:h-64 lg:w-72 lg:h-72 rounded-3xl bg-[#0E2B1E]/60 backdrop-blur-md border border-[#1E4D37] hover:border-[#F5A623]/50 p-6 sm:p-8 flex items-center justify-center shadow-2xl shadow-black/35 transition-all duration-500 hover:-translate-y-1">
                          <img
                            src={slide.logoUrl}
                            alt={slide.logoAlt}
                            width={256}
                            height={256}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-contain drop-shadow-[0_14px_28px_rgba(16,185,129,0.28)]"
                          />
                        </div>
                      </div>
                      <span className="mt-2 inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0E2B1E]/80 border border-[#1E4D37] text-[11px] font-bold uppercase tracking-[0.16em] text-[#D1FAE5]/85">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F5A623]" />
                        {slide.logoCaption}
                      </span>
                    </div>

                    {/* Kolom Kanan: Judul & Deskripsi */}
                    <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left">
                      <div className="hidden lg:block">
                        <SectionHeading
                          align="left"
                          badge={slide.badge}
                          titleWhite={slide.titleWhite}
                          titleGold={slide.titleGold}
                        />
                      </div>
                      <div className="lg:hidden">
                        <SectionHeading
                          align="center"
                          badge={slide.badge}
                          titleWhite={slide.titleWhite}
                          titleGold={slide.titleGold}
                        />
                      </div>

                      <div className="mt-7 space-y-4 text-sm sm:text-base text-[#D1FAE5]/90 leading-relaxed max-w-2xl">
                        {slide.paragraphs.map((paragraph, idx) => (
                          <p key={idx}>{paragraph}</p>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Kontrol Tombol Slide (Panah + Tab Switcher) */}
          <div className="mt-8 flex flex-nowrap items-center justify-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handlePrevSlide}
              aria-label="Slide sebelumnya"
              className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full bg-[#0E2B1E] hover:bg-[#145335] border border-[#1E4D37] hover:border-[#F5A623]/60 text-[#D1FAE5] hover:text-[#F5A623] flex items-center justify-center transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="inline-flex items-center p-1 rounded-full bg-[#0E2B1E]/90 border border-[#1E4D37]">
              {slides.map((slide, idx) => {
                const isActive = activeSlide === idx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    className={`px-3 sm:px-4 py-2 rounded-full whitespace-nowrap text-xs sm:text-sm font-bold transition-all duration-200 ${
                      isActive
                        ? 'bg-[#F5A623] text-[#061A11] shadow-md shadow-[#F5A623]/25'
                        : 'text-[#D1FAE5]/80 hover:text-white'
                    }`}
                  >
                    {slide.tabLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleNextSlide}
              aria-label="Slide berikutnya"
              className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full bg-[#0E2B1E] hover:bg-[#145335] border border-[#1E4D37] hover:border-[#F5A623]/60 text-[#D1FAE5] hover:text-[#F5A623] flex items-center justify-center transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Grid Pilar Utama Lembaga (Dinamis tanpa batas jumlah) */}
        {pillars.length > 0 && (
          <div className={`mt-10 sm:mt-14 grid ${pillarGridClass} gap-3 sm:gap-5`}>
            {pillars.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={`${pillar.title}-${idx}`}
                  style={{ transitionDelay: `${Math.min(idx, 7) * 90}ms` }}
                  className="reveal-card group rounded-2xl bg-[#0E2B1E]/75 backdrop-blur-md border border-[#1E4D37] p-4 sm:p-6 hover:-translate-y-1.5 hover:border-[#F5A623]/60 hover:shadow-xl hover:shadow-black/30 transition-all duration-300 flex flex-col gap-3 sm:gap-4"
                >
                  <div
                    className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl border flex items-center justify-center transition-transform duration-300 group-hover:scale-105 ${pillar.accent}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-[15px] sm:text-lg font-bold text-white leading-snug group-hover:text-[#F5A623] transition-colors">
                      {pillar.title}
                    </h3>
                    <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Blok Misi & Visi (Split Card Terpadu) */}
        <div className="reveal-card mt-10 sm:mt-14 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 border border-[#1E4D37] shadow-2xl shadow-black/35">
          {/* Kolom Kiri: Misi (#145335) */}
          <div className="bg-[#145335] p-6 sm:p-10 lg:p-12 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-[#F5A623] text-xs font-bold uppercase tracking-[0.16em]">
                <Target className="w-4 h-4" />
                <span>Misi Lembaga</span>
              </div>
              <h3 className="mt-3 font-display text-xl sm:text-2xl font-extrabold text-white">
                Pilar Pengabdian Parlemen
              </h3>

              <ul className="mt-6 space-y-4">
                {misiItems.map((item) => (
                  <li key={item.number} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#F5A623] shrink-0 mt-0.5" />
                    <p className="text-sm sm:text-[15px] text-white/95 leading-relaxed">
                      <span className="font-bold text-white">{item.title}: </span>
                      <span className="text-[#D1FAE5]/95">{item.description}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Kolom Kanan: Visi (#F5A623) — font disamakan dengan panel Misi di sampingnya */}
          <div className="bg-[#F5A623] p-6 sm:p-10 lg:p-12 flex flex-col justify-between relative overflow-hidden">
            <div
              aria-hidden="true"
              className="absolute -right-12 -bottom-12 w-48 h-48 rounded-full bg-[#061A11]/10 pointer-events-none"
            />
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#061A11]/12 text-[#061A11] text-xs font-extrabold uppercase tracking-[0.16em]">
                <Eye className="w-4 h-4" />
                <span>Visi Utama</span>
              </div>

              <h3 className="mt-4 font-display text-xl sm:text-2xl font-extrabold text-[#061A11]">
                Arah Strategis MPM KM UNAND
              </h3>

              <blockquote className="mt-6 text-base sm:text-lg font-semibold text-[#061A11] leading-relaxed border-l-4 border-[#061A11]/40 pl-5">
                &ldquo;{beranda?.visi}&rdquo;
              </blockquote>
            </div>

            <div className="relative z-10 mt-8 pt-5 border-t border-[#061A11]/20 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-bold text-[#061A11]/80">
              <span>Konstitusi KM Universitas Andalas</span>
              <span>{periodeAktif}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

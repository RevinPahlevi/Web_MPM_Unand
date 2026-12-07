import {
  CheckCircle2,
  Eye,
  Layers,
  Megaphone,
  Scale,
  Sparkles,
  Target,
} from 'lucide-react';
import { parseMisiItems, parseParagraphs } from '../../utils/berandaParser';
import SectionHeading from './SectionHeading';

const FOUR_PILLARS = [
  {
    icon: Scale,
    title: 'Legislasi',
    description:
      'Merancang, membahas, dan mengesahkan ketetapan serta produk hukum kemahasiswaan KM UNAND.',
    accent: 'text-[#F5A623] bg-[#F5A623]/12 border-[#F5A623]/25',
  },
  {
    icon: Eye,
    title: 'Pengawasan',
    description:
      'Melakukan evaluasi objektif dan pengawasan konstruktif atas kinerja lembaga eksekutif kampus.',
    accent: 'text-[#34D399] bg-emerald-500/12 border-emerald-400/25',
  },
  {
    icon: Megaphone,
    title: 'Penyaluran Aspirasi',
    description:
      'Menghimpun, mengkaji, dan mengadvokasi suara mahasiswa dari 15 fakultas secara konstitusional.',
    accent: 'text-[#F5A623] bg-[#F5A623]/12 border-[#F5A623]/25',
  },
  {
    icon: Layers,
    title: 'Komisi & Biro Aktif',
    description:
      'Didukung alat kelengkapan dewan, komisi bidang strategis, dan biro pendukung yang profesional.',
    accent: 'text-[#34D399] bg-emerald-500/12 border-emerald-400/25',
  },
];

export default function AboutVisionSection({ beranda }) {
  const paragraphs = parseParagraphs(beranda?.deskripsi_mpm);
  const misiItems = parseMisiItems(beranda?.misi);

  return (
    <section
      id="tentang"
      className="relative w-full bg-[#071A12] py-20 lg:py-24 overflow-hidden scroll-mt-16"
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
        {/* Header & Deskripsi Terpusat */}
        <SectionHeading
          badge="Tentang Kami"
          titleWhite="Mengenal"
          titleGold="MPM KM UNAND"
        />

        <div className="mt-8 max-w-3xl mx-auto text-center space-y-4 text-sm sm:text-base text-[#D1FAE5]/90 leading-relaxed">
          {paragraphs.length > 0 ? (
            paragraphs.map((paragraph, idx) => <p key={idx}>{paragraph}</p>)
          ) : (
            <p>{beranda?.deskripsi_mpm}</p>
          )}
        </div>

        {/* Grid 4 Pilar Ringkas */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FOUR_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="group rounded-2xl bg-[#0E2B1E]/75 backdrop-blur-md border border-[#1E4D37] p-6 hover:-translate-y-1.5 hover:border-[#F5A623]/60 hover:shadow-xl hover:shadow-black/30 transition-all duration-300 flex flex-col gap-4"
              >
                <div
                  className={`w-12 h-12 rounded-xl border flex items-center justify-center transition-transform duration-300 group-hover:scale-105 ${pillar.accent}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-white group-hover:text-[#F5A623] transition-colors">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Blok Misi & Visi (Split Card Terpadu) */}
        <div className="mt-14 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 border border-[#1E4D37] shadow-2xl shadow-black/35">
          {/* Kolom Kiri: Misi (#145335) */}
          <div className="bg-[#145335] p-8 sm:p-10 lg:p-12 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-[#F5A623] text-xs font-bold uppercase tracking-[0.16em]">
                <Target className="w-4 h-4" />
                <span>Misi Lembaga</span>
              </div>
              <h3 className="mt-3 font-display text-2xl font-extrabold text-white">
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

          {/* Kolom Kanan: Visi (#F5A623) */}
          <div className="bg-[#F5A623] p-8 sm:p-10 lg:p-12 flex flex-col justify-between relative overflow-hidden">
            <div
              aria-hidden="true"
              className="absolute -right-12 -bottom-12 w-48 h-48 rounded-full bg-[#061A11]/10 pointer-events-none"
            />
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#061A11]/12 text-[#061A11] text-xs font-extrabold uppercase tracking-[0.16em]">
                <Eye className="w-4 h-4" />
                <span>Visi Utama</span>
              </div>

              <h3 className="mt-4 font-display text-2xl font-extrabold text-[#061A11]">
                Arah Strategis MPM KM UNAND
              </h3>

              <blockquote className="mt-6 font-serif italic text-xl sm:text-2xl font-bold text-[#061A11] leading-relaxed border-l-4 border-[#061A11]/40 pl-5">
                &ldquo;{beranda?.visi}&rdquo;
              </blockquote>
            </div>

            <div className="relative z-10 mt-8 pt-5 border-t border-[#061A11]/20 flex items-center justify-between text-xs font-bold text-[#061A11]/80">
              <span>Konstitusi KM Universitas Andalas</span>
              <span>{beranda?.periode_aktif || 'Periode 2025/2026'}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

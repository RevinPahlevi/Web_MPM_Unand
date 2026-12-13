import {
  Award,
  BookOpen,
  Compass,
  Gavel,
  Megaphone,
  Sparkles,
  Users,
} from 'lucide-react';
import SectionHeading from './SectionHeading';

const PROKER_ICONS = [Gavel, BookOpen, Megaphone, Users, Compass, Award];

export default function FeaturedProgramsSection({ prokerUnggulan = [] }) {
  if (!Array.isArray(prokerUnggulan) || prokerUnggulan.length === 0) {
    return null;
  }

  return (
    <section className="relative w-full bg-[#071A12] py-14 sm:py-20 lg:py-24 overflow-hidden">
      {/* Pola dot-grid tipis */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-dot-grid-dark opacity-70 pointer-events-none"
      />
      <Sparkles
        aria-hidden="true"
        className="absolute bottom-14 left-10 w-8 h-8 text-[#F5A623] opacity-15 pointer-events-none"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="reveal-card">
          <SectionHeading
            badge="Agenda Strategis"
            titleWhite="Program Kerja"
            titleGold="Unggulan"
            subtitle="Rangkaian program prioritas legislatif dan kelembagaan yang dirancang untuk memperkuat representasi mahasiswa Universitas Andalas."
          />
        </div>

        <div className="mt-10 sm:mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {prokerUnggulan.map((item, idx) => {
            const Icon = PROKER_ICONS[idx % PROKER_ICONS.length];
            const displayNumber =
              item.nomor || String(idx + 1).padStart(2, '0');

            return (
              <article
                key={item.id || idx}
                style={{ transitionDelay: `${(idx % 3) * 100}ms` }}
                className="reveal-card group relative overflow-hidden rounded-2xl bg-[#0E2B1E]/85 backdrop-blur-md border border-[#1E4D37] p-5 sm:p-7 hover:-translate-y-1.5 hover:border-[#F5A623]/60 hover:shadow-xl hover:shadow-black/35 transition-all duration-300 flex flex-col justify-between"
              >
                {/* Garis aksen atas saat hover */}
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#F5A623] via-[#FFB400] to-[#34D399] opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                />

                {/* Watermark nomor indeks besar di pojok kanan atas */}
                <span
                  aria-hidden="true"
                  className="absolute top-3 right-5 font-display text-6xl font-black text-white opacity-[0.12] select-none pointer-events-none leading-none"
                >
                  {displayNumber}
                </span>

                <div>
                  {/* Kotak ikon emas */}
                  <div className="w-12 h-12 rounded-xl bg-[#F5A623]/12 border border-[#F5A623]/25 text-[#F5A623] flex items-center justify-center mb-5 group-hover:scale-105 transition-transform duration-300">
                    <Icon className="w-5 h-5" />
                  </div>

                  {/* Pill tag komisi */}
                  {item.komisi && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-[#34D399] text-[11px] font-bold tracking-wide">
                      {item.komisi}
                    </span>
                  )}

                  <h3 className="mt-3.5 font-display text-lg sm:text-xl font-bold text-white group-hover:text-[#F5A623] transition-colors leading-snug">
                    {item.judul}
                  </h3>

                  <p className="mt-3 text-sm text-[#CBD5E1] leading-relaxed line-clamp-3">
                    {item.deskripsi}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#1E4D37]/80 flex items-center justify-between gap-2 text-xs text-[#D1FAE5]/80">
                  <span className="truncate font-medium">
                    {item.keterangan || 'MPM KM Universitas Andalas'}
                  </span>
                  <span className="w-2 h-2 rounded-full bg-[#34D399] shrink-0" />
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

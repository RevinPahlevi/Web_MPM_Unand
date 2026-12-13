import { ExternalLink, Sparkles } from 'lucide-react';
import { InstagramIcon } from './SocialIcons';
import { MOCK_INSTAGRAM_HIGHLIGHTS } from '../../data/berandaMockData';
import { resolveMediaUrl } from '../../utils/berandaParser';
import InstitutionalLogo from '../common/InstitutionalLogo';

const FALLBACK_ACCENTS = [
  'from-emerald-900/90 via-[#0E3A26] to-[#071A12]',
  'from-[#145335] via-[#0B2419] to-[#071A12]',
  'from-[#0E3A26] via-[#092A1B] to-[#071A12]',
  'from-[#12452D] via-[#0B2419] to-[#071A12]',
];

export default function InstagramSection({ beranda }) {
  const handle = beranda?.instagram_handle || '@mpmkmunand';
  const url = beranda?.instagram_url || 'https://www.instagram.com/mpmkmunand';
  const description =
    beranda?.instagram_deskripsi ||
    'Ikuti dokumentasi sidang paripurna, dengar pendapat umum, kajian strategis, dan aktivitas legislatif MPM KM Universitas Andalas secara langsung melalui kanal Instagram resmi kami.';
  const highlights =
    Array.isArray(beranda?.instagram_highlights) &&
    beranda.instagram_highlights.length > 0
      ? beranda.instagram_highlights
      : MOCK_INSTAGRAM_HIGHLIGHTS;

  return (
    <section className="relative w-full bg-[#071A12] py-14 sm:py-20 lg:py-24 overflow-hidden">
      <Sparkles
        aria-hidden="true"
        className="absolute top-12 right-14 w-8 h-8 text-[#F5A623] opacity-15 pointer-events-none"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Kolom Kiri: Ajakan & Tombol CTA Emas */}
          <div className="lg:col-span-5 flex flex-col items-start reveal-card">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-400/10 border border-emerald-400/25 text-[#34D399] text-xs font-semibold uppercase tracking-[0.14em]">
              <InstagramIcon className="w-3.5 h-3.5 text-[#F5A623]" />
              <span>Kanal Media Sosial Resmi</span>
            </span>

            <h2 className="mt-4 font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#F5A623] leading-tight">
              Terhubung Lebih Dekat di Instagram Resmi Kami
            </h2>

            <div className="mt-4 h-[3px] w-12 rounded-full bg-gradient-to-r from-[#F5A623] to-[#34D399]" />

            <p className="mt-5 text-sm sm:text-base text-[#D1FAE5]/90 leading-relaxed">
              {description}
            </p>

            <div className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#34D399]">
              <span>{handle}</span>
            </div>

            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-7 inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#F5A623] hover:bg-[#FFB400] text-[#061A11] text-sm font-bold shadow-lg shadow-[#F5A623]/25 hover:-translate-y-0.5 transition-all duration-200"
            >
              <InstagramIcon className="w-4 h-4" />
              <span>Kunjungi Instagram {handle}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>

          {/* Kolom Kanan: Bingkai Pratinjau Grid 2x2 */}
          <div className="lg:col-span-7 reveal-card" style={{ transitionDelay: '120ms' }}>
            <div className="rounded-3xl bg-[#0E2B1E]/80 backdrop-blur-md border border-[#1E4D37] p-4 sm:p-5 shadow-2xl shadow-black/35">
              {/* Bar Profil Mini Instagram */}
              <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-[#1E4D37]">
                <div className="flex items-center gap-3 min-w-0">
                  <InstitutionalLogo inverted className="w-9 h-9" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {handle}
                    </p>
                    <p className="text-[11px] text-[#D1FAE5]/70 truncate">
                      MPM KM Universitas Andalas
                    </p>
                  </div>
                </div>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 rounded-lg bg-[#F5A623]/15 border border-[#F5A623]/40 text-[#F5A623] hover:bg-[#F5A623] hover:text-[#061A11] text-xs font-bold transition-colors shrink-0"
                >
                  Ikuti
                </a>
              </div>

              {/* Grid 2x2 Unggahan Sorotan */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {highlights.map((post, idx) => {
                  const photoSrc = post.foto_url
                    ? resolveMediaUrl(post.foto_url)
                    : '';
                  const targetUrl = post.post_url?.trim() || url;
                  const accent =
                    post.accent || FALLBACK_ACCENTS[idx % FALLBACK_ACCENTS.length];
                  return (
                    <a
                      key={post.id || idx}
                      href={targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`group relative aspect-square rounded-2xl overflow-hidden bg-gradient-to-br ${accent} border border-[#1E4D37] hover:border-[#F5A623]/60 p-4 sm:p-5 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1`}
                    >
                      {photoSrc && (
                        <>
                          <img
                            src={photoSrc}
                            alt={post.caption || post.tag || 'Sorotan Instagram'}
                            loading="lazy"
                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#061A11]/95 via-[#061A11]/55 to-[#061A11]/35"
                          />
                        </>
                      )}

                      <div className="relative z-10 flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-[#071A12]/75 border border-emerald-400/25 text-[#34D399] text-[10px] sm:text-[11px] font-bold">
                          {post.tag}
                        </span>
                        <InstagramIcon className="w-4 h-4 text-[#F5A623]/90 group-hover:scale-110 transition-transform shrink-0" />
                      </div>

                      <div className="relative z-10">
                        <p className="font-display text-xs sm:text-sm font-bold text-white group-hover:text-[#F5A623] transition-colors leading-snug line-clamp-3">
                          {post.caption}
                        </p>
                        <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#D1FAE5]/80">
                          Lihat di Instagram
                          <ExternalLink className="w-3 h-3" />
                        </span>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

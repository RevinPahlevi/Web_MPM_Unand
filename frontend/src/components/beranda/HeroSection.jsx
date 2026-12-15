import { Mail, Sparkles } from 'lucide-react';
import { InstagramIcon, TikTokIcon, YoutubeIcon } from './SocialIcons';
import bgUnand from '../../pages/public/bgunand.webp';
import { parseKontak, resolveMediaUrl } from '../../utils/berandaParser';

function splitEditorialHeadline(judul) {
  const raw = String(judul || '').trim();
  if (!raw) {
    return {
      line1: 'Parlemen Arunika Mandala',
      accentWord: 'Mengawal Aspirasi',
      line3: 'Mahasiswa Andalas',
    };
  }

  // Jika judul memiliki tanda koma, jadikan frasa sebelum koma sebagai baris 1 utuh
  const commaIdx = raw.indexOf(',');
  if (commaIdx > 0) {
    const beforeComma = raw.slice(0, commaIdx).trim();
    const afterWords = raw
      .slice(commaIdx + 1)
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (afterWords.length >= 2) {
      const mid = Math.ceil(afterWords.length / 2);
      return {
        line1: beforeComma,
        accentWord: afterWords.slice(0, mid).join(' '),
        line3: afterWords.slice(mid).join(' '),
      };
    }
  }

  const words = raw.split(/\s+/).filter(Boolean);

  if (words.length <= 2) {
    return {
      line1: words[0] || 'Parlemen',
      accentWord: words[1] || 'Berintegritas',
      line3: 'Mahasiswa Andalas',
    };
  }

  if (words.length <= 4) {
    return {
      line1: words[0],
      accentWord: words.slice(1, 2).join(' '),
      line3: words.slice(2).join(' '),
    };
  }

  if (words.length >= 6) {
    const line1Count = words.length - 4;
    return {
      line1: words.slice(0, line1Count).join(' '),
      accentWord: words.slice(line1Count, line1Count + 2).join(' '),
      line3: words.slice(line1Count + 2).join(' '),
    };
  }

  return {
    line1: words.slice(0, 2).join(' '),
    accentWord: words.slice(2, 3).join(' '),
    line3: words.slice(3).join(' '),
  };
}

export default function HeroSection({ beranda }) {
  const heroBg = resolveMediaUrl(beranda?.gambar_utama) || bgUnand;
  const kontak = parseKontak(beranda?.kontak);
  const marqueeText = String(beranda?.teks_marquee || 'PARLEMEN ARUNIKA MANDALA').trim();
  const youtubeUrl = beranda?.youtube_url || 'https://www.youtube.com';
  const tiktokUrl = beranda?.tiktok_url || 'https://www.tiktok.com';
  const { line1, accentWord, line3 } = splitEditorialHeadline(beranda?.judul);

  return (
    <section className="relative min-h-[90vh] supports-[height:100svh]:min-h-[88svh] sm:supports-[height:100svh]:min-h-[90svh] w-full flex flex-col justify-center overflow-hidden bg-[#071A12] text-white">
      {/* Latar foto utama (tanpa lazy + fetchPriority high agar LCP cepat) */}
      <img
        src={heroBg}
        alt={beranda?.judul || 'MPM KM Universitas Andalas'}
        width={960}
        height={654}
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover object-center scale-105"
      />

      {/* Overlay gradien hijau tua pekat */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#071A12]/90 via-[#0E3A26]/75 to-[#071A12]"
      />

      {/* Ornamen sparkle geometris halus (15-20% opacity) */}
      <Sparkles
        aria-hidden="true"
        className="absolute top-28 right-10 lg:right-24 w-10 h-10 text-[#F5A623] opacity-20 pointer-events-none"
      />
      <Sparkles
        aria-hidden="true"
        className="absolute bottom-36 left-12 lg:left-28 w-7 h-7 text-[#34D399] opacity-15 pointer-events-none"
      />

      {/* Baris ikon media sosial vertikal di tepi kiri (Desktop) */}
      <div className="hidden lg:flex flex-col items-center gap-4 absolute left-7 top-1/2 -translate-y-1/2 z-20">
        <span className="w-px h-12 bg-gradient-to-b from-transparent to-[#F5A623]/60" />
        <a
          href={beranda?.instagram_url || 'https://www.instagram.com/mpmkmunand'}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram Resmi MPM KM UNAND"
          className="w-9 h-9 rounded-full bg-[#0E2B1E]/80 border border-[#1E4D37] text-[#D1FAE5] hover:text-[#F5A623] hover:border-[#F5A623]/60 flex items-center justify-center transition-all hover:-translate-y-0.5"
        >
          <InstagramIcon className="w-4 h-4" />
        </a>
        <a
          href={`mailto:${kontak.email || 'mpm@km.unand.ac.id'}`}
          aria-label="Email Resmi MPM KM UNAND"
          className="w-9 h-9 rounded-full bg-[#0E2B1E]/80 border border-[#1E4D37] text-[#D1FAE5] hover:text-[#F5A623] hover:border-[#F5A623]/60 flex items-center justify-center transition-all hover:-translate-y-0.5"
        >
          <Mail className="w-4 h-4" />
        </a>
        <a
          href={youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="YouTube MPM KM UNAND"
          className="w-9 h-9 rounded-full bg-[#0E2B1E]/80 border border-[#1E4D37] text-[#D1FAE5] hover:text-[#F5A623] hover:border-[#F5A623]/60 flex items-center justify-center transition-all hover:-translate-y-0.5"
        >
          <YoutubeIcon className="w-4 h-4" />
        </a>
        <a
          href={tiktokUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="TikTok Resmi MPM KM UNAND"
          className="w-9 h-9 rounded-full bg-[#0E2B1E]/80 border border-[#1E4D37] text-[#D1FAE5] hover:text-[#F5A623] hover:border-[#F5A623]/60 flex items-center justify-center transition-all hover:-translate-y-0.5"
        >
          <TikTokIcon className="w-4 h-4" />
        </a>
        <span className="w-px h-12 bg-gradient-to-t from-transparent to-emerald-400/50" />
      </div>

      {/* Konten Utama Hero */}
      <div className="relative z-10 w-full pt-24 pb-16 sm:pt-36 sm:pb-20 text-center flex flex-col items-center">
        {/* Headline 3 Baris: Kombinasi Bold Sans + Italic Playfair Display Emas */}
        <h1 className="px-4 sm:px-6 lg:px-8 font-display text-[2rem] sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.14] text-balance text-white max-w-4xl hero-stagger-1">
          <span className="block">{line1}</span>
          <span className="block font-serif italic font-bold text-[#F5A623] my-1 sm:my-1.5">
            {accentWord}
          </span>
          <span className="block">{line3}</span>
        </h1>

        {/* Marquee Editorial Besar Transparan: PARLEMEN ARUNIKA MANDALA */}
        <div
          aria-hidden="true"
          className="mt-14 sm:mt-24 lg:mt-32 w-full overflow-hidden select-none pointer-events-none [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)] hero-stagger-2"
        >
          <div className="arunika-marquee-track items-center py-1">
            {[0, 1].map((loopIdx) => (
              <div
                key={loopIdx}
                className="flex items-center shrink-0 gap-8 sm:gap-12 pr-8 sm:pr-12"
              >
                <span className="font-display text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-[0.22em] text-white/25 whitespace-nowrap">
                  {marqueeText}
                </span>
                <span className="text-[#F5A623]/60 text-xl sm:text-2xl">✦</span>
                <span className="font-display text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-[0.22em] arunika-marquee-stroke whitespace-nowrap">
                  {marqueeText}
                </span>
                <span className="text-[#34D399]/60 text-xl sm:text-2xl">✦</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Curved Wave Divider SVG menyatu ke latar #071A12 dengan aksen garis tipis #F5A623 */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 inset-x-0 z-10 pointer-events-none leading-none"
      >
        <svg
          viewBox="0 0 1440 96"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          className="w-full h-12 sm:h-16 lg:h-20 block"
        >
          <path
            d="M0 32C360 96 1080 96 1440 32V96H0V32Z"
            fill="#071A12"
          />
          <path
            d="M0 32C360 96 1080 96 1440 32"
            stroke="#F5A623"
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
        </svg>
      </div>
    </section>
  );
}

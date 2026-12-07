import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Mail,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { InstagramIcon, YoutubeIcon } from './SocialIcons';
import bgUnand from '../../pages/public/bgunand.jpg';
import {
  parseKontak,
  parseParagraphs,
  resolveMediaUrl,
} from '../../utils/berandaParser';

function splitEditorialHeadline(judul) {
  const words = String(judul || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length <= 2) {
    return {
      line1: words[0] || 'Parlemen',
      accentWord: words[1] || 'Berintegritas',
      line3: 'Mahasiswa Universitas Andalas',
    };
  }

  if (words.length <= 4) {
    return {
      line1: words[0],
      accentWord: words.slice(1, 2).join(' '),
      line3: words.slice(2).join(' '),
    };
  }

  const splitPoint = Math.min(2, words.length - 3);
  return {
    line1: words.slice(0, splitPoint).join(' '),
    accentWord: words.slice(splitPoint, splitPoint + 2).join(' '),
    line3: words.slice(splitPoint + 2).join(' '),
  };
}

export default function HeroSection({ beranda }) {
  const heroBg = resolveMediaUrl(beranda?.gambar_utama) || bgUnand;
  const paragraphs = parseParagraphs(beranda?.deskripsi_mpm);
  const introText =
    paragraphs[0] ||
    'Lembaga legislatif tertinggi mahasiswa Universitas Andalas yang mengemban fungsi legislasi, pengawasan, dan penyaluran aspirasi secara transparan dan berintegritas.';
  const kontak = parseKontak(beranda?.kontak);
  const { line1, accentWord, line3 } = splitEditorialHeadline(beranda?.judul);

  const handleScrollToAbout = (e) => {
    e.preventDefault();
    const target = document.getElementById('tentang');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section className="relative min-h-[90vh] w-full flex flex-col justify-center overflow-hidden bg-[#071A12] text-white">
      {/* Latar foto utama (tanpa lazy agar LCP cepat) */}
      <img
        src={heroBg}
        alt={beranda?.judul || 'MPM KM Universitas Andalas'}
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

      {/* Watermark teks samar di latar belakang */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-center pointer-events-none select-none overflow-hidden px-4"
      >
        <span className="font-display text-5xl sm:text-7xl lg:text-[110px] font-black uppercase tracking-[0.18em] text-white/[0.035] whitespace-nowrap">
          MPM KM UNIVERSITAS ANDALAS
        </span>
      </div>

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
          href="https://www.youtube.com"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="YouTube MPM KM UNAND"
          className="w-9 h-9 rounded-full bg-[#0E2B1E]/80 border border-[#1E4D37] text-[#D1FAE5] hover:text-[#F5A623] hover:border-[#F5A623]/60 flex items-center justify-center transition-all hover:-translate-y-0.5"
        >
          <YoutubeIcon className="w-4 h-4" />
        </a>
        <span className="w-px h-12 bg-gradient-to-t from-transparent to-emerald-400/50" />
      </div>

      {/* Konten Utama Hero */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-28 sm:pt-36 sm:pb-32 text-center flex flex-col items-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0E2B1E]/80 backdrop-blur-md border border-[#1E4D37] text-[#D1FAE5] text-xs font-semibold uppercase tracking-[0.14em] mb-6 hero-stagger-1">
          <span className="w-2 h-2 rounded-full bg-[#F5A623]" />
          <span>Majelis Permusyawaratan Mahasiswa • KM UNAND</span>
        </div>

        {/* Headline 3 Baris: Kombinasi Bold Sans + Italic Playfair Display Emas */}
        <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.14] text-white max-w-4xl hero-stagger-1">
          <span className="block">{line1}</span>
          <span className="block font-serif italic font-bold text-[#F5A623] my-1 sm:my-1.5">
            {accentWord}
          </span>
          <span className="block">{line3}</span>
        </h1>

        <p className="mt-6 text-sm sm:text-base lg:text-lg text-[#D1FAE5]/90 leading-relaxed max-w-2xl line-clamp-3 hero-stagger-2">
          {introText}
        </p>

        {/* 2 Tombol CTA */}
        <div className="mt-9 flex flex-wrap items-center justify-center gap-4 hero-stagger-2">
          <Link
            to="/aspirasi"
            className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#F5A623] hover:bg-[#FFB400] text-[#061A11] text-sm sm:text-base font-bold shadow-lg shadow-[#F5A623]/25 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Sampaikan Aspirasi</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <a
            href="#tentang"
            onClick={handleScrollToAbout}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl border border-emerald-300/40 bg-[#0E2B1E]/50 backdrop-blur-md text-white hover:border-[#F5A623]/70 hover:bg-[#0E2B1E]/85 text-sm sm:text-base font-semibold hover:-translate-y-0.5 transition-all duration-200"
          >
            <span>Pelajari Profil</span>
            <ChevronDown className="w-4 h-4 text-[#34D399]" />
          </a>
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

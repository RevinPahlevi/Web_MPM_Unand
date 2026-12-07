import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Megaphone } from 'lucide-react';
import AboutVisionSection from '../../components/beranda/AboutVisionSection';
import AspirationBanner from '../../components/beranda/AspirationBanner';
import FeaturedProgramsSection from '../../components/beranda/FeaturedProgramsSection';
import HeroSection from '../../components/beranda/HeroSection';
import InstagramSection from '../../components/beranda/InstagramSection';
import LatestNewsSection from '../../components/beranda/LatestNewsSection';
import LeadershipSection from '../../components/beranda/LeadershipSection';
import { useBeranda } from '../../context/BerandaContext';
import {
  MOCK_BERANDA,
  MOCK_BERITA,
  MOCK_PIMPINAN,
  MOCK_PROKER_UNGGULAN,
} from '../../data/berandaMockData';
import api from '../../services/api';

function extractTopLeadership(pengurusList) {
  if (!Array.isArray(pengurusList) || pengurusList.length === 0) return [];

  const ketum = pengurusList.find((p) =>
    /ketua\s*umum|^ketua$/i.test(String(p.jabatan || '').trim())
  );
  const wakilList = pengurusList.filter((p) =>
    /wakil\s*ketua/i.test(String(p.jabatan || '').trim())
  );

  const selected = [];
  if (wakilList[0]) selected.push(wakilList[0]);
  if (ketum) selected.push(ketum);
  if (wakilList[1]) selected.push(wakilList[1]);

  if (selected.length === 3) return selected;

  // Jika data pimpinan inti di DB belum lengkap 3 orang, gabungkan secara rapi
  const fallback = [...MOCK_PIMPINAN];
  if (wakilList[0]) fallback[0] = wakilList[0];
  if (ketum) fallback[1] = ketum;
  if (wakilList[1]) fallback[2] = wakilList[1];

  return ketum || wakilList.length > 0 ? fallback : [];
}

export default function HomePage() {
  const { beranda } = useBeranda();

  const [pimpinan, setPimpinan] = useState(MOCK_PIMPINAN);
  const [berita, setBerita] = useState([]);
  const [loadingBerita, setLoadingBerita] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadHomeSections() {
      const [kepengurusanRes, beritaRes] = await Promise.allSettled([
        api.get('/public/kepengurusan'),
        api.get('/public/berita', { params: { limit: 3 } }),
      ]);

      if (!active) return;

      if (kepengurusanRes.status === 'fulfilled') {
        const rawList =
          kepengurusanRes.value?.data?.data?.items ||
          kepengurusanRes.value?.data?.data ||
          [];
        const top3 = extractTopLeadership(rawList);
        if (top3.length > 0) {
          setPimpinan(top3);
        }
      }

      if (beritaRes.status === 'fulfilled') {
        const rawBerita =
          beritaRes.value?.data?.data?.items ||
          beritaRes.value?.data?.data ||
          [];
        // Urutkan berita berdasarkan tanggal_publikasi terbaru lalu ambil tepat 3
        const sortedNewest3 = Array.isArray(rawBerita)
          ? [...rawBerita]
              .sort((a, b) => {
                const timeA = new Date(a?.tanggal_publikasi || 0).getTime();
                const timeB = new Date(b?.tanggal_publikasi || 0).getTime();
                return timeB - timeA;
              })
              .slice(0, 3)
          : [];
        setBerita(sortedNewest3);
      } else {
        // Fallback mock data hanya jika API lokal belum aktif
        setBerita(MOCK_BERITA.slice(0, 3));
      }

      setLoadingBerita(false);
    }

    loadHomeSections();
    return () => {
      active = false;
    };
  }, []);

  const mergedBeranda = useMemo(() => {
    if (!beranda) return MOCK_BERANDA;
    const prokerList =
      Array.isArray(beranda.proker_unggulan) && beranda.proker_unggulan.length > 0
        ? beranda.proker_unggulan
        : MOCK_PROKER_UNGGULAN;

    return {
      ...MOCK_BERANDA,
      ...beranda,
      proker_unggulan: prokerList,
    };
  }, [beranda]);

  const activePimpinan = useMemo(() => {
    if (
      Array.isArray(beranda?.pimpinan_beranda) &&
      beranda.pimpinan_beranda.length > 0 &&
      beranda.pimpinan_beranda.some((p) => p?.nama_lengkap?.trim())
    ) {
      return beranda.pimpinan_beranda;
    }
    return pimpinan;
  }, [beranda, pimpinan]);

  // Animasi muncul dari bawah ke atas (scroll-reveal) untuk seluruh elemen & card di Beranda
  useEffect(() => {
    const elements = document.querySelectorAll('.reveal-card:not(.revealed)');
    if (elements.length === 0) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      elements.forEach((el) => el.classList.add('revealed'));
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
      { rootMargin: '0px 0px -40px 0px', threshold: 0.08 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [mergedBeranda, pimpinan, berita, loadingBerita]);

  return (
    <div className="flex flex-col w-full bg-[#071A12] text-white overflow-x-clip">
      <HeroSection beranda={mergedBeranda} />
      <AboutVisionSection beranda={mergedBeranda} />
      <LeadershipSection pimpinan={activePimpinan} />
      <FeaturedProgramsSection prokerUnggulan={mergedBeranda.proker_unggulan} />
      <LatestNewsSection berita={berita} loading={loadingBerita} />
      <InstagramSection beranda={mergedBeranda} />
      <AspirationBanner beranda={mergedBeranda} />

      {/* FLOATING ICON: SAMPAIKAN ASPIRASIMU (Icon-only, melebar saat hover) */}
      {createPortal(
        <Link
          to="/aspirasi"
          aria-label="Sampaikan Aspirasimu"
          className="fixed bottom-6 right-6 z-40 group inline-flex items-center p-3.5 rounded-full bg-[#F5A623] hover:bg-[#FFB400] text-[#061A11] shadow-xl shadow-[#F5A623]/30 border border-[#FFB400]/50 hover:shadow-2xl hover:shadow-[#F5A623]/40 hover:-translate-y-0.5 active:scale-95 transition-all duration-300 ease-out"
        >
          <span className="relative flex h-6 w-6 shrink-0 items-center justify-center">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#061A11]/25" />
            <Megaphone className="relative w-5 h-5 group-hover:rotate-12 transition-transform duration-300" />
          </span>
          <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 ml-0 pr-0 group-hover:max-w-[200px] group-hover:opacity-100 group-hover:ml-2.5 group-hover:pr-1.5 group-focus-visible:max-w-[200px] group-focus-visible:opacity-100 group-focus-visible:ml-2.5 group-focus-visible:pr-1.5 text-sm font-extrabold tracking-wide transition-all duration-300 ease-out">
            Sampaikan Aspirasimu
          </span>
        </Link>,
        document.body
      )}
    </div>
  );
}

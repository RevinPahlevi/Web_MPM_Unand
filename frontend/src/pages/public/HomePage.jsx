import { useEffect, useMemo, useState } from 'react';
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
        setBerita(Array.isArray(rawBerita) ? rawBerita.slice(0, 3) : []);
      } else {
        // Fallback mock data hanya jika API lokal belum aktif
        setBerita(MOCK_BERITA);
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

  return (
    <div className="flex flex-col w-full bg-[#071A12] text-white overflow-x-clip">
      <HeroSection beranda={mergedBeranda} />
      <AboutVisionSection beranda={mergedBeranda} />
      <LeadershipSection pimpinan={pimpinan} />
      <FeaturedProgramsSection prokerUnggulan={mergedBeranda.proker_unggulan} />
      <LatestNewsSection berita={berita} loading={loadingBerita} />
      <InstagramSection beranda={mergedBeranda} />
      <AspirationBanner />
    </div>
  );
}

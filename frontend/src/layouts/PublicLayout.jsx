import { Outlet, useLocation } from 'react-router-dom';
import Footer from '../components/beranda/Footer';
import Navbar from '../components/beranda/Navbar';
import { useBeranda } from '../context/BerandaContext';
import { MOCK_BERANDA } from '../data/berandaMockData';

export default function PublicLayout() {
  const { beranda } = useBeranda();
  const location = useLocation();

  const activeBeranda = beranda || MOCK_BERANDA;

  return (
    <div className="min-h-screen min-h-[100dvh] flex flex-col bg-[#071A12] text-white overflow-x-clip">
      <Navbar periodeAktif={activeBeranda.periode_aktif} />

      <main className="flex-1 w-full pt-safe bg-[#071A12] text-white">
        <div key={location.pathname} className="route-page-enter">
          <Outlet />
        </div>
      </main>

      <Footer beranda={activeBeranda} />
    </div>
  );
}

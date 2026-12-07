import { Outlet, useLocation } from 'react-router-dom';
import BackToTopButton from '../components/beranda/BackToTopButton';
import Footer from '../components/beranda/Footer';
import Navbar from '../components/beranda/Navbar';
import { useBeranda } from '../context/BerandaContext';
import { MOCK_BERANDA } from '../data/berandaMockData';

export default function PublicLayout() {
  const { beranda } = useBeranda();
  const location = useLocation();
  const isHomePage = location.pathname === '/';

  const activeBeranda = beranda || MOCK_BERANDA;

  return (
    <div className="min-h-screen flex flex-col bg-[#071A12] text-white overflow-x-clip">
      <Navbar periodeAktif={activeBeranda.periode_aktif} />

      <main
        className={`flex-1 w-full ${
          isHomePage ? 'bg-[#071A12]' : 'pt-20 bg-white text-on-surface'
        }`}
      >
        <div key={location.pathname} className="route-page-enter">
          <Outlet />
        </div>
      </main>

      <Footer beranda={activeBeranda} />
      <BackToTopButton />
    </div>
  );
}

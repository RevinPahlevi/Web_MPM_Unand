import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import InstitutionalLogo from '../common/InstitutionalLogo';

export const PUBLIC_NAV_ITEMS = [
  { label: 'Beranda', to: '/', end: true },
  { label: 'Undang-Undang', to: '/undang-undang' },
  { label: 'Berita', to: '/berita' },
  { label: 'Kepengurusan', to: '/kepengurusan' },
  { label: 'Aspirasi', to: '/aspirasi' },
];

export default function Navbar({ periodeAktif = 'Periode 2025/2026' }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  const isHomePage = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => {
      setScrolled((window.scrollY || 0) > 24);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  useEffect(() => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  const showSolidSurface = !isHomePage || scrolled || mobileMenuOpen;

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        showSolidSurface
          ? 'bg-[#071A12]/90 backdrop-blur-md border-b border-[#1E4D37] shadow-lg shadow-black/25'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="h-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Kiri: Logo MPM + MPM KM UNAND + Periode Aktif */}
        <Link
          to="/"
          className="flex items-center gap-3 min-w-0 group shrink-0"
          onClick={() => setMobileMenuOpen(false)}
        >
          <InstitutionalLogo
            inverted
            className="w-10 h-10 sm:w-11 sm:h-11 transition-transform duration-300 group-hover:scale-105"
          />
          <div className="flex flex-col min-w-0">
            <span className="font-display text-sm sm:text-base font-extrabold tracking-tight text-white leading-tight truncate">
              MPM KM <span className="text-[#F5A623]">UNAND</span>
            </span>
            <span className="text-[11px] font-medium text-[#D1FAE5]/80 tracking-wide truncate">
              {periodeAktif}
            </span>
          </div>
        </Link>

        {/* Tengah/Kanan: Tepat 5 Menu Navigasi */}
        <nav
          aria-label="Navigasi Utama"
          className="hidden md:flex items-center gap-1 lg:gap-2"
        >
          {PUBLIC_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `relative px-3.5 lg:px-4 py-2 rounded-lg text-sm font-semibold transition-colors duration-200 ${
                  isActive
                    ? 'text-[#F5A623]'
                    : 'text-[#D1FAE5]/90 hover:text-[#34D399]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute left-3.5 right-3.5 -bottom-0.5 h-[2px] rounded-full bg-[#F5A623] transition-all duration-300 ${
                      isActive ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                    }`}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Mobile Hamburger (< 768px) */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          className="md:hidden w-10 h-10 rounded-xl border border-[#1E4D37] bg-[#0E2B1E]/80 text-white hover:border-[#F5A623]/60 hover:text-[#F5A623] flex items-center justify-center transition-colors"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer berlatar #071A12 */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-300 ease-out bg-[#071A12] border-b border-[#1E4D37] ${
          mobileMenuOpen
            ? 'max-h-96 opacity-100 py-3'
            : 'max-h-0 opacity-0 py-0 border-b-0'
        }`}
      >
        <nav aria-label="Navigasi Mobile" className="px-4 flex flex-col gap-1">
          {PUBLIC_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#0E2B1E] text-[#F5A623] border border-[#F5A623]/30'
                    : 'text-[#D1FAE5] hover:bg-[#0E2B1E]/70 hover:text-[#34D399]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}

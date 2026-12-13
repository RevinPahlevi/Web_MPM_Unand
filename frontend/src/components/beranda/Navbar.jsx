import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronRight, Home, Megaphone, Menu, Newspaper, Scale, Users, X } from 'lucide-react';
import InstitutionalLogo from '../common/InstitutionalLogo';

export const PUBLIC_NAV_ITEMS = [
  { label: 'Beranda', to: '/', end: true, icon: Home },
  { label: 'Undang-Undang', to: '/undang-undang', icon: Scale },
  { label: 'Berita', to: '/berita', icon: Newspaper },
  { label: 'Kepengurusan', to: '/kepengurusan', icon: Users },
  { label: 'Aspirasi', to: '/aspirasi', icon: Megaphone },
];

export default function Navbar({ periodeAktif = 'Periode 2025/2026' }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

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

  // Kunci scroll halaman saat menu mobile terbuka & tutup dengan tombol Escape
  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileMenuOpen]);

  const showSolidSurface = scrolled || mobileMenuOpen;

  return (
    <>
    {/* Backdrop gelap saat menu mobile terbuka */}
    <div
      aria-hidden="true"
      onClick={() => setMobileMenuOpen(false)}
      className={`md:hidden fixed inset-0 z-[45] bg-black/55 backdrop-blur-[2px] transition-opacity duration-300 ${
        mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    />
    <header
      className={`fixed top-0 inset-x-0 z-50 pt-safe transition-all duration-300 ${
        showSolidSurface
          ? 'bg-[#071A12]/90 backdrop-blur-md border-b border-[#1E4D37] shadow-lg shadow-black/25'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="h-16 sm:h-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Kiri: Logo MPM + MPM KM UNAND + Periode Aktif */}
        <Link
          to="/"
          className="flex items-center gap-3 min-w-0 group shrink-0"
          onClick={() => setMobileMenuOpen(false)}
        >
          <InstitutionalLogo
            inverted
            className="w-9 h-9 sm:w-11 sm:h-11 transition-transform duration-300 group-hover:scale-105"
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
          className="md:hidden w-11 h-11 -mr-1 rounded-xl border border-[#1E4D37] bg-[#0E2B1E]/80 text-white active:scale-95 hover:border-[#F5A623]/60 hover:text-[#F5A623] flex items-center justify-center transition-all"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer berlatar #071A12 */}
      <div
        className={`md:hidden grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          mobileMenuOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <nav
            aria-label="Navigasi Mobile"
            className="px-4 pt-2 pb-5 flex flex-col gap-1.5 max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain"
          >
            {PUBLIC_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3.5 px-3.5 py-3 rounded-2xl text-[15px] font-semibold transition-colors active:scale-[0.99] ${
                      isActive
                        ? 'bg-[#0E2B1E] text-[#F5A623] border border-[#F5A623]/30'
                        : 'text-[#D1FAE5] border border-transparent hover:bg-[#0E2B1E]/70 active:bg-[#0E2B1E]/70'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isActive
                            ? 'bg-[#F5A623]/15 text-[#F5A623]'
                            : 'bg-[#0E2B1E] text-[#34D399] border border-[#1E4D37]'
                        }`}
                      >
                        <Icon className="w-[18px] h-[18px]" />
                      </span>
                      <span className="flex-1">{item.label}</span>
                      <ChevronRight
                        className={`w-4 h-4 ${isActive ? 'text-[#F5A623]' : 'text-[#D1FAE5]/40'}`}
                      />
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
    </>
  );
}

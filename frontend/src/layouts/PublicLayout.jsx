import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import InstitutionalLogo from '../components/common/InstitutionalLogo';
import InstagramLink from '../components/common/InstagramLink';
import { useBeranda } from '../context/BerandaContext';
import { parseKontak } from '../utils/berandaParser';

const PUBLIC_NAV_ITEMS = [
  { label: 'Beranda', to: '/', end: true },
  { label: 'Produk Hukum', to: '/undang-undang' },
  { label: 'Berita', to: '/berita' },
  { label: 'Kepengurusan', to: '/kepengurusan' },
  { label: 'Aspirasi', to: '/aspirasi' },
];

export default function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { beranda } = useBeranda();
  const location = useLocation();

  const isHomePage = location.pathname === '/';
  const [navTheme, setNavTheme] = useState(() =>
    location.pathname === '/' ? 'dark-top' : 'light-scrolled'
  );

  const navContainerRef = useRef(null);
  const itemRefs = useRef([]);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });
  const [hoverIndicator, setHoverIndicator] = useState({
    left: 0,
    width: 0,
    visible: false,
  });

  const activeIndex = PUBLIC_NAV_ITEMS.findIndex((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );

  const updateIndicator = useCallback(() => {
    const idx = activeIndex >= 0 ? activeIndex : 0;
    const activeEl = itemRefs.current[idx];
    const containerEl = navContainerRef.current;

    if (activeEl && containerEl) {
      setIndicator({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
        ready: true,
      });
    }
  }, [activeIndex]);

  useLayoutEffect(() => {
    updateIndicator();
  }, [updateIndicator]);

  useEffect(() => {
    window.addEventListener('resize', updateIndicator);
    document.fonts?.ready?.then(updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [updateIndicator]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  const evaluateNavbarTheme = useCallback(() => {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const probeY = 44; // Titik tengah vertikal navbar (h-20 = 80px)
    const darkSections = document.querySelectorAll('[data-navbar-theme="dark"]');

    let overDarkSection = false;
    for (const section of darkSections) {
      const rect = section.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom >= probeY) {
        overDarkSection = true;
        break;
      }
    }

    if (overDarkSection) {
      setNavTheme(scrollY <= 16 ? 'dark-top' : 'dark-scrolled');
    } else {
      setNavTheme('light-scrolled');
    }
  }, []);

  useLayoutEffect(() => {
    evaluateNavbarTheme();
  }, [evaluateNavbarTheme, location.pathname]);

  useEffect(() => {
    let ticking = false;
    const onScrollOrResize = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          evaluateNavbarTheme();
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [evaluateNavbarTheme]);

  const handleNavMouseEnter = (idx) => {
    const el = itemRefs.current[idx];
    if (el) {
      setHoverIndicator({
        left: el.offsetLeft,
        width: el.offsetWidth,
        visible: true,
      });
    }
  };

  const handleNavMouseLeave = () => {
    setHoverIndicator((prev) => ({ ...prev, visible: false }));
  };

  const kontak = parseKontak(beranda?.kontak);
  const alamatFooter =
    kontak.alamat ||
    'Gedung Pusat Kegiatan Mahasiswa Lt. 2, Kampus Limau Manis, Padang, Sumatera Barat 25163';
  const emailFooter = kontak.email || 'mpm@km.unand.ac.id';
  const teleponFooter = kontak.telepon || '+62 812-6789-0123';

  const isDarkBg = navTheme === 'dark-top' || navTheme === 'dark-scrolled';

  const headerSurfaceClass =
    navTheme === 'dark-top'
      ? 'bg-transparent border-b border-transparent shadow-none'
      : navTheme === 'dark-scrolled'
        ? 'bg-[#00281d]/75 backdrop-blur-xl border-b border-white/15 shadow-lg shadow-black/15'
        : 'bg-white/80 backdrop-blur-xl border-b border-slate-200/75 shadow-sm';

  return (
    <div className="min-h-screen flex flex-col bg-white text-on-surface">
      {/* NAVBAR ADAPTIF: Menyatu di atas Hero hijau, transparan saat scroll, & kontras otomatis sesuai background */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ease-out ${headerSurfaceClass}`}
      >
        <div className="h-20 max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="flex items-center gap-3.5 min-w-0 group shrink-0"
            onClick={() => setMobileMenuOpen(false)}
          >
            <InstitutionalLogo
              inverted={isDarkBg}
              className="w-11 h-11 transition-all duration-300 group-hover:scale-105"
            />
            <div className="flex flex-col min-w-0">
              <span
                className={`font-title-lg text-base sm:text-lg tracking-tight font-bold leading-tight truncate transition-colors duration-300 ${
                  isDarkBg ? 'text-white' : 'text-primary'
                }`}
              >
                MPM KM Universitas Andalas
              </span>
              <span
                className={`font-label-sm text-[10px] sm:text-[11px] uppercase tracking-wider transition-colors duration-300 ${
                  isDarkBg ? 'text-emerald-200/85' : 'text-outline'
                }`}
              >
                Lembaga Legislatif Mahasiswa
              </span>
            </div>
          </Link>

          {/* Menu Desktop: Langsung di Navbar dengan Jarak Proporsional & Kontras Otomatis */}
          <nav
            ref={navContainerRef}
            aria-label="Navigasi Utama"
            onMouseLeave={handleNavMouseLeave}
            className="hidden md:flex items-center relative gap-2 lg:gap-5 py-1"
          >
            {/* Magnetic Hover Spotlight */}
            <span
              aria-hidden="true"
              className={`absolute top-1 bottom-1 rounded-lg pointer-events-none transition-all duration-200 ease-out ${
                isDarkBg ? 'bg-white/10' : 'bg-emerald-900/[0.07]'
              } ${
                hoverIndicator.visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
              }`}
              style={{
                left: `${hoverIndicator.left}px`,
                width: `${hoverIndicator.width}px`,
              }}
            />

            {/* Spring Sliding Active Pill (Kontras terhadap background hijau maupun putih) */}
            <span
              aria-hidden="true"
              className={`absolute top-1 bottom-1 rounded-lg pointer-events-none transition-all duration-[380ms] ease-[cubic-bezier(0.34,1.35,0.64,1)] ${
                isDarkBg
                  ? 'bg-secondary-container shadow-lg shadow-black/20'
                  : 'bg-gradient-to-r from-primary to-primary-container shadow-md shadow-primary/25'
              } ${indicator.ready ? 'opacity-100' : 'opacity-0'}`}
              style={{
                left: `${indicator.left}px`,
                width: `${indicator.width}px`,
              }}
            />

            {PUBLIC_NAV_ITEMS.map((item, idx) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onMouseEnter={() => handleNavMouseEnter(idx)}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                className={({ isActive }) =>
                  `relative z-10 px-4 py-2 rounded-lg font-title-md text-sm tracking-tight transition-colors duration-300 select-none active:scale-95 ${
                    isActive
                      ? isDarkBg
                        ? 'text-on-secondary-fixed font-bold'
                        : 'text-white font-semibold'
                      : isDarkBg
                        ? 'text-emerald-50/90 hover:text-white font-medium'
                        : 'text-slate-700 hover:text-primary font-medium'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Tombol Menu Mobile */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Buka menu navigasi"
            className={`md:hidden w-10 h-10 rounded-xl border flex items-center justify-center transition-colors duration-300 ${
              isDarkBg
                ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                : 'border-slate-200/80 bg-white/80 text-primary hover:bg-slate-50'
            }`}
          >
            <span className="material-symbols-outlined text-[22px] transition-transform duration-200">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>

        {/* Garis Aksen Animasi Transisi Rute di Bawah Navbar */}
        <div
          key={`bar-${location.pathname}`}
          aria-hidden="true"
          className={`absolute bottom-0 inset-x-0 h-[2.5px] nav-route-bar pointer-events-none ${
            isDarkBg
              ? 'bg-gradient-to-r from-secondary-fixed via-emerald-300 to-white'
              : 'bg-gradient-to-r from-primary via-emerald-500 to-secondary-fixed'
          }`}
        />

        {/* Drawer Menu Mobile/Tablet */}
        <div
          className={`md:hidden overflow-hidden transition-all duration-300 ease-out backdrop-blur-xl border-t shadow-lg ${
            isDarkBg
              ? 'bg-[#00281d]/95 border-white/15'
              : 'bg-white/95 border-slate-200/70'
          } ${
            mobileMenuOpen ? 'max-h-96 opacity-100 py-3' : 'max-h-0 opacity-0 py-0 border-t-0'
          }`}
        >
          <nav aria-label="Navigasi Mobile" className="px-5 flex flex-col gap-1.5">
            {PUBLIC_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `px-4 py-2.5 rounded-xl text-sm transition-all duration-200 ${
                    isActive
                      ? isDarkBg
                        ? 'bg-secondary-container text-on-secondary-fixed font-bold shadow-sm translate-x-1'
                        : 'bg-primary-container text-white font-semibold shadow-sm translate-x-1'
                      : isDarkBg
                        ? 'text-emerald-50/90 hover:bg-white/10 hover:text-white font-medium'
                        : 'text-slate-700 hover:bg-emerald-50 hover:text-primary font-medium'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <InstagramLink
              iconClassName="w-[18px] h-[18px]"
              className={`mt-1 px-4 py-2.5 rounded-xl text-sm font-medium inline-flex items-center gap-2 border-t transition-colors ${
                isDarkBg
                  ? 'border-white/10 text-emerald-50/90 hover:bg-white/10 hover:text-white'
                  : 'border-slate-200/70 text-slate-700 hover:bg-emerald-50 hover:text-primary'
              }`}
            />
          </nav>
        </div>
      </header>

      {/* KONTEN UTAMA (Di Beranda dimulai dari y=0 dengan backdrop hijau agar menyatu mulus di belakang navbar) */}
      <main
        className={`flex-1 w-full ${
          isHomePage ? 'bg-[#00281d]' : 'pt-20 bg-white'
        }`}
      >
        <div key={location.pathname} className="route-page-enter">
          <Outlet />
        </div>
      </main>

      {/* FOOTER DINAMIS DARI DATA BERANDA */}
      <footer
        data-navbar-theme="dark"
        className="w-full bg-primary text-on-primary pt-12 pb-8"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-primary-container">
            <div className="md:col-span-5 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <InstitutionalLogo inverted className="w-11 h-11" />
                <div className="flex flex-col">
                  <span className="font-headline-sm text-lg font-bold text-on-primary">
                    MPM KM Universitas Andalas
                  </span>
                  <span className="font-label-sm text-[11px] uppercase tracking-wider text-on-primary-container">
                    Lembaga Legislatif Mahasiswa
                  </span>
                </div>
              </div>
              <p className="font-body-md text-sm text-on-primary-container pr-4 leading-relaxed">
                Lembaga legislatif tertinggi di lingkungan Keluarga Mahasiswa
                Universitas Andalas yang menjalankan fungsi legislasi,
                pengawasan, dan penyaluran aspirasi mahasiswa.
              </p>
              <InstagramLink
                iconClassName="w-[18px] h-[18px]"
                className="mt-1 self-start inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-sm font-semibold text-on-primary transition-colors"
              />
            </div>

            <div className="md:col-span-3 flex flex-col gap-3">
              <h3 className="font-title-lg text-sm font-bold text-on-primary uppercase tracking-wider">
                Tautan Menu
              </h3>
              <ul className="flex flex-col gap-2 text-sm text-on-primary-container">
                {PUBLIC_NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="hover:text-on-primary transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4 flex flex-col gap-3">
              <h3 className="font-title-lg text-sm font-bold text-on-primary uppercase tracking-wider">
                Informasi Kontak Resmi
              </h3>
              <div className="flex flex-col gap-3 text-sm text-on-primary-container">
                <div className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-tertiary-fixed shrink-0 mt-0.5">
                    location_on
                  </span>
                  <span>{alamatFooter}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-tertiary-fixed shrink-0">
                    mail
                  </span>
                  <span>{emailFooter}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-tertiary-fixed shrink-0">
                    call
                  </span>
                  <span>{teleponFooter}</span>
                </div>
                <InstagramLink
                  iconClassName="w-5 h-5 text-tertiary-fixed shrink-0"
                  className="flex items-center gap-2.5 hover:text-on-primary transition-colors"
                />
                {kontak.lainnya.length > 0 && (
                  <div className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-[20px] text-tertiary-fixed shrink-0 mt-0.5">
                      info
                    </span>
                    <span>{kontak.lainnya.join(' • ')}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-on-primary-container">
            <p>
              © {new Date().getFullYear()} MPM KM Universitas Andalas. Hak Cipta
              Dilindungi Undang-Undang.
            </p>
            <div className="flex items-center gap-1.5 text-on-primary-container">
              <span className="material-symbols-outlined text-[16px] text-tertiary-fixed">
                balance
              </span>
              <span>Parlemen Mahasiswa Bermartabat</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

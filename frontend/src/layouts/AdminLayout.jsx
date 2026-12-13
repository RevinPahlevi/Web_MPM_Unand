import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import InstitutionalLogo from '../components/common/InstitutionalLogo';
import { useAuth } from '../context/AuthContext';

const ADMIN_NAV_ITEMS = [
  {
    label: 'Kelola Beranda',
    subtitle: 'Hero, Profil, Visi-Misi & Kontak',
    to: '/admin/beranda',
    icon: 'dashboard_customize',
  },
  {
    label: 'Kelola Produk Hukum',
    subtitle: 'UUD, UU, TAP & Keputusan',
    to: '/admin/undang-undang',
    icon: 'gavel',
  },
  {
    label: 'Kelola Berita',
    subtitle: 'Publikasi Warta & Sidang',
    to: '/admin/berita',
    icon: 'newspaper',
  },
  {
    label: 'Kelola Kepengurusan',
    subtitle: 'Struktur Pimpinan & Komisi',
    to: '/admin/kepengurusan',
    icon: 'groups',
  },
  {
    label: 'Kelola Aspirasi & Masukan',
    subtitle: 'Suara & Masukan Mahasiswa',
    to: '/admin/aspirasi',
    icon: 'forum',
  },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const { admin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isAccountPage = location.pathname.startsWith('/admin/akun');

  const activeNav = isAccountPage
    ? {
        label: 'Kelola Akun Admin',
        icon: 'manage_accounts',
      }
    : ADMIN_NAV_ITEMS.find((item) => location.pathname.startsWith(item.to)) ||
      ADMIN_NAV_ITEMS[0];

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/admin/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[#f6f9f8] flex text-slate-900 antialiased">
      {/* Overlay Mobile Sidebar */}
      <div
        className={`fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      {/* SIDEBAR ADMIN HIJAU MODERN (Collapsible di Mobile, Tepat 5 Menu) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[284px] bg-gradient-to-b from-[#002b20] via-[#003527] to-[#022017] text-white border-r border-emerald-950/40 shadow-[8px_0_32px_-12px_rgba(0,33,23,0.35)] flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] pt-safe pb-safe lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-grid-pattern-dark opacity-25 pointer-events-none"
        />

        {/* Brand Header — Tinggi h-[76px] sama rata presisi dengan Top Header */}
        <div className="relative z-10 h-[76px] px-5 border-b border-white/12 flex items-center justify-between gap-3 shrink-0">
          <Link
            to="/admin/beranda"
            className="flex items-center gap-3.5 min-w-0 group"
            onClick={() => setSidebarOpen(false)}
          >
            <InstitutionalLogo
              inverted
              className="w-11 h-11 transition-transform duration-300 group-hover:scale-105"
            />
            <div className="min-w-0">
              <p className="font-display text-[15px] font-extrabold text-white leading-tight truncate">
                Web Admin MPM
              </p>
              <p className="text-[11px] font-semibold text-emerald-200/85 tracking-wide truncate mt-0.5">
                KM Universitas Andalas
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Tutup menu sidebar"
            className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center text-emerald-100/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Daftar 5 Menu Utama */}
        <nav
          aria-label="Menu Admin"
          className="relative z-10 flex-1 px-3.5 py-5 flex flex-col gap-1.5 overflow-y-auto"
        >
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-emerald-200/65">
              Menu Pengelolaan
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-secondary-fixed" />
          </div>

          {ADMIN_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-all duration-200 ${
                  isActive
                    ? 'bg-white text-primary shadow-lg shadow-black/20'
                    : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200 ${
                      isActive
                        ? 'bg-emerald-100/90 text-primary'
                        : 'bg-white/10 text-emerald-200 group-hover:bg-white/15 group-hover:text-white'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {item.icon}
                    </span>
                  </span>

                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-[13px] leading-snug truncate ${
                        isActive ? 'font-extrabold text-primary' : 'font-semibold'
                      }`}
                    >
                      {item.label}
                    </p>
                    <p
                      className={`text-[11px] truncate transition-colors ${
                        isActive
                          ? 'text-emerald-800/75 font-medium'
                          : 'text-emerald-200/60 group-hover:text-emerald-100/80'
                      }`}
                    >
                      {item.subtitle}
                    </p>
                  </div>

                  <span
                    className={`material-symbols-outlined text-[16px] shrink-0 transition-all duration-200 ${
                      isActive
                        ? 'text-primary opacity-100 translate-x-0'
                        : 'opacity-0 -translate-x-1 group-hover:opacity-70 group-hover:translate-x-0'
                    }`}
                  >
                    chevron_right
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer Sidebar: Pintasan ke Website Publik */}
        <div className="relative z-10 p-4 border-t border-white/12">
          <Link
            to="/"
            className="group w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 backdrop-blur-sm transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-secondary-container text-on-secondary-fixed flex items-center justify-center shrink-0 shadow-sm">
                <span className="material-symbols-outlined text-[18px]">
                  public
                </span>
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">
                  Website Profil Publik
                </p>
                <p className="text-[10px] text-emerald-200/75 truncate">
                  Buka halaman utama
                </p>
              </div>
            </div>
            <span className="material-symbols-outlined text-[17px] text-emerald-200 group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0">
              open_in_new
            </span>
          </Link>
        </div>
      </aside>

      {/* AREA KONTEN KANAN */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* TOP HEADER — Tinggi h-[76px] sama rata presisi dengan header sidebar */}
        <header className="sticky top-0 z-30 h-[76px] box-content pt-safe bg-white/90 backdrop-blur-md border-b border-slate-200/85 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu sidebar"
              className="lg:hidden w-11 h-11 rounded-xl border border-slate-200 bg-white text-slate-700 flex items-center justify-center hover:bg-slate-50 shadow-sm transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-[21px]">menu</span>
            </button>

            {/* Shape w-11 h-11 rounded-xl seragam dengan tombol kanan & selaras tinggi logo */}
            <div className="hidden sm:flex w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/80 text-primary items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[21px]">
                {activeNav.icon}
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 leading-tight">
                <span>Panel Admin</span>
                <span>/</span>
                <span className="text-emerald-700 truncate">MPM KM UNAND</span>
              </div>
              <h1 className="font-display text-base sm:text-lg font-extrabold text-slate-900 tracking-tight leading-snug truncate mt-0.5">
                {activeNav.label}
              </h1>
            </div>
          </div>

          {/* Kanan: Tombol Profil Admin (Buka Kelola Akun) & Tombol Logout Merah (Icon Only) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/admin/akun"
              onClick={() => setSidebarOpen(false)}
              title="Kelola Akun Admin"
              className={`group flex items-center gap-2.5 h-11 pl-1.5 pr-2 sm:pr-3.5 rounded-xl border transition-all duration-200 ${
                isAccountPage
                  ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-500/15 shadow-sm'
                  : 'bg-slate-50/90 hover:bg-emerald-50/70 border-slate-200/90 hover:border-emerald-300'
              }`}
            >
              <div className="relative shrink-0">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-emerald-600 text-white flex items-center justify-center text-xs font-extrabold shadow-sm">
                  {(admin?.nama || 'A').charAt(0).toUpperCase()}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
              </div>

              <div className="hidden sm:block leading-tight text-left">
                <p className="text-xs font-bold text-slate-800 group-hover:text-primary max-w-[150px] truncate transition-colors">
                  {admin?.nama || 'Admin MPM'}
                </p>
                <p className="text-[10px] font-medium text-slate-500 max-w-[150px] truncate">
                  {admin?.username || 'Kelola Akun'}
                </p>
              </div>

              <span
                className={`material-symbols-outlined text-[18px] transition-colors ${
                  isAccountPage
                    ? 'text-emerald-700'
                    : 'text-slate-400 group-hover:text-emerald-700'
                }`}
              >
                manage_accounts
              </span>
            </Link>

            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
              className="w-11 h-11 rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/25 hover:shadow-lg hover:shadow-rose-600/30 flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 disabled:opacity-60 shrink-0"
            >
              {loggingOut ? (
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : (
                <span className="material-symbols-outlined text-[20px]">
                  logout
                </span>
              )}
            </button>
          </div>
        </header>

        {/* MAIN WORKSPACE */}
        <main className="relative z-10 flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <div key={location.pathname} className="route-page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

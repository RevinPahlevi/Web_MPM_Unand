import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import NotificationBanner from '../../components/common/NotificationBanner';
import { useAuth } from '../../context/AuthContext';
import { useBeranda } from '../../context/BerandaContext';
import { getErrorMessage } from '../../services/api';
import { resolveMediaUrl } from '../../utils/berandaParser';
import bgUnand from '../public/bgunand.webp';
import logoArunika from '../public/arunikamandala.webp';

function FloatingInput({
  id,
  label,
  icon,
  type = 'text',
  value,
  onChange,
  autoComplete,
  trailing,
}) {
  // readOnly sampai difokus: mencegah browser mengisi otomatis kolom input
  const [locked, setLocked] = useState(true);

  return (
    <div>
      <label
        htmlFor={id}
        className="block mb-1.5 text-xs font-semibold text-slate-700"
      >
        {label}
      </label>
      <div className="relative group">
        <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-slate-400 transition-colors duration-200 group-focus-within:text-emerald-600 pointer-events-none">
          {icon}
        </span>
        <input
          id={id}
          name={id}
          type={type}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          readOnly={locked}
          onFocus={() => setLocked(false)}
          data-lpignore="true"
          data-form-type="other"
          required
          className="login-input block w-full h-12 pl-12 pr-12 text-sm font-medium text-slate-900 bg-slate-50/80 border border-slate-200 rounded-2xl outline-none transition-all duration-200 hover:border-slate-300 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
        />
        {trailing}
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  const { isAuthenticated, loading: authLoading, login } = useAuth();
  const { beranda } = useBeranda();
  const navigate = useNavigate();
  const location = useLocation();
  const loginLogoSrc = resolveMediaUrl(beranda?.logo_kabinet) || logoArunika;

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notification, setNotification] = useState(null);
  const [showForgotModal, setShowForgotModal] = useState(false);

  const redirectTarget = location.state?.from || '/admin/beranda';

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(redirectTarget, { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate, redirectTarget]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setNotification(null);

    const trimmedUsername = username.trim();
    if (!trimmedUsername || !password) {
      setNotification({
        type: 'error',
        message: 'Username/email dan kata sandi tidak boleh kosong.',
      });
      return;
    }

    setSubmitting(true);
    try {
      await login({ username: trimmedUsername, password, rememberMe });
      setNotification({
        type: 'success',
        message: 'Autentikasi berhasil. Mengalihkan ke Web Admin...',
      });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setNotification({
        type: 'error',
        message: getErrorMessage(err, 'Username/email atau kata sandi tidak sesuai.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const Backdrop = (
    <>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center bg-no-repeat bg-slow-zoom"
        style={{ backgroundImage: `url(${bgUnand})` }}
      />
      {/* Layer hijau transparan tipis */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#002118]/55 via-[#064e3b]/35 to-[#001a12]/60"
      />
      {/* Vignette halus agar card lebih menonjol */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,20,14,0.45)_100%)]"
      />
    </>
  );

  if (authLoading) {
    return (
      <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center p-6">
        {Backdrop}
        <div className="relative z-10 flex items-center gap-3 bg-white/90 backdrop-blur-xl px-6 py-4 rounded-2xl shadow-2xl">
          <div className="w-6 h-6 rounded-full border-[3px] border-emerald-200 border-t-emerald-700 animate-spin" />
          <p className="text-sm font-medium text-slate-700">Memeriksa sesi...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex flex-col items-center justify-center px-4 py-10 antialiased">
      {Backdrop}

      {/* CARD LOGIN GLASSMORPHISM */}
      <main className="relative z-10 w-full max-w-[420px] login-card-in">
        {/* Glow ring dekoratif */}
        <div
          aria-hidden="true"
          className="absolute -inset-[1px] rounded-[28px] bg-gradient-to-b from-white/60 via-white/10 to-emerald-300/30 pointer-events-none"
        />

        <div className="relative rounded-[28px] bg-white/[0.92] backdrop-blur-2xl shadow-[0_30px_80px_-20px_rgba(0,30,20,0.55)] px-7 sm:px-9 pt-16 pb-8">
          {/* Logo mengambang di atas card */}
          <div className="absolute -top-11 left-1/2 -translate-x-1/2">
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-emerald-400/40 blur-xl" />
              <div className="relative w-[88px] h-[88px] rounded-full bg-white p-3 shadow-xl ring-4 ring-white/70 flex items-center justify-center">
                <img
                  src={loginLogoSrc}
                  alt={`Logo ${beranda?.nama_kabinet || 'Parlemen'} MPM KM Universitas Andalas`}
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>

          {/* Judul */}
          <div className="text-center mb-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-700">
              MPM KM Universitas Andalas
            </p>
            <h1 className="mt-2 font-display text-[26px] leading-tight font-extrabold text-slate-900 tracking-tight">
              Selamat Datang
            </h1>
            <p className="mt-1 text-sm text-slate-500">Masuk ke Web Admin</p>
          </div>

          {notification && (
            <NotificationBanner
              type={notification.type}
              message={notification.message}
              onClose={() => setNotification(null)}
              className="mb-5"
            />
          )}

          <form className="space-y-4" onSubmit={handleSubmit} noValidate autoComplete="off">
            <FloatingInput
              id="username"
              label="Email atau Nama Pengguna"
              icon="alternate_email"
              autoComplete="off"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />

            <FloatingInput
              id="password"
              label="Kata Sandi"
              icon="lock"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              trailing={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              }
            />

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none group">
                <span className="relative inline-flex">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="peer sr-only"
                  />
                  <span className="w-9 h-5 rounded-full bg-slate-200 transition-colors duration-200 peer-checked:bg-emerald-600 peer-focus-visible:ring-4 peer-focus-visible:ring-emerald-500/20" />
                  <span className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 peer-checked:translate-x-4" />
                </span>
                <span className="text-xs font-medium text-slate-600 group-hover:text-slate-800">
                  Ingat saya
                </span>
              </label>

              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 transition-colors"
              >
                Lupa kata sandi?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-shimmer relative overflow-hidden w-full h-[52px] mt-2 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#064e3b] via-emerald-700 to-[#0a6b4f] text-white font-semibold text-sm shadow-lg shadow-emerald-900/30 hover:shadow-xl hover:shadow-emerald-900/35 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all duration-200 disabled:opacity-75 disabled:cursor-not-allowed disabled:hover:translate-y-0 group"
            >
              {submitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <span>Masuk</span>
                  <span className="material-symbols-outlined text-[19px] transition-transform duration-200 group-hover:translate-x-1">
                    arrow_forward
                  </span>
                </>
              )}
            </button>
          </form>
        </div>
      </main>

      <p className="relative z-10 mt-8 text-[11px] text-white/75 text-center">
        © {new Date().getFullYear()} MPM KM Universitas Andalas
      </p>

      {/* Modal Lupa Kata Sandi */}
      {showForgotModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowForgotModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl login-card-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
              <span className="material-symbols-outlined text-[24px]">key</span>
            </div>
            <h3 className="text-base font-bold text-slate-900">Pemulihan Kata Sandi</h3>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Hubungi Kominfo MPM KM UNAND melalui{' '}
              <span className="font-semibold text-emerald-700">mpm@km.unand.ac.id</span>{' '}
              untuk mengatur ulang kata sandi akun admin.
            </p>
            <button
              type="button"
              onClick={() => setShowForgotModal(false)}
              className="mt-5 w-full h-11 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

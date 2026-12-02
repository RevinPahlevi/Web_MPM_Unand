import { Link } from 'react-router-dom';

export default function ModulePlaceholderPage({
  title,
  moduleCode,
  owner,
  isAdmin = false,
}) {
  return (
    <div
      className={
        isAdmin
          ? 'relative overflow-hidden bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-14 shadow-[0_8px_30px_-12px_rgba(0,53,39,0.08)] text-center max-w-2xl mx-auto my-6'
          : 'max-w-3xl mx-auto px-gutter py-24 text-center'
      }
    >
      {isAdmin && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-grid-pattern opacity-35 pointer-events-none"
        />
      )}

      <div className="relative z-10 flex flex-col items-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100/70 border border-emerald-200/80 text-primary flex items-center justify-center mb-5 shadow-sm">
          <span className="material-symbols-outlined text-[32px]">
            construction
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
          {moduleCode && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
              {moduleCode}
            </span>
          )}
          {owner && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
              Porsi {owner}
            </span>
          )}
        </div>

        <h1 className="font-display text-2xl text-primary font-extrabold tracking-tight">
          {title}
        </h1>

        <p className="mt-2 text-base font-bold text-slate-700">
          Modul dalam pengembangan
        </p>

        <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
          Kerangka rute, autentikasi, dan utilitas pendukung sudah siap. Halaman
          ini akan diimplementasikan pada cabang kerja masing-masing anggota tim.
        </p>

        <div className="mt-7">
          <Link
            to={isAdmin ? '/admin/beranda' : '/'}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#003527] to-emerald-700 text-white text-sm font-semibold hover:shadow-lg hover:shadow-emerald-900/20 hover:-translate-y-0.5 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">
              arrow_back
            </span>
            <span>
              {isAdmin ? 'Kembali ke Kelola Beranda' : 'Kembali ke Beranda'}
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}

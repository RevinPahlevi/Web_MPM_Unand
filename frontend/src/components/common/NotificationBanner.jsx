const LIGHT_STYLES = {
  success: {
    container: 'bg-emerald-50/90 border-emerald-200/90 text-emerald-950 shadow-sm shadow-emerald-900/5',
    badge: 'bg-emerald-100 text-emerald-700',
    icon: 'check_circle',
    titleDefault: 'Berhasil',
  },
  error: {
    container: 'bg-rose-50/90 border-rose-200/90 text-rose-950 shadow-sm shadow-rose-900/5',
    badge: 'bg-rose-100 text-rose-700',
    icon: 'error',
    titleDefault: 'Terjadi Kesalahan',
  },
  warning: {
    container: 'bg-amber-50/90 border-amber-200/90 text-amber-950 shadow-sm shadow-amber-900/5',
    badge: 'bg-amber-100 text-amber-700',
    icon: 'warning',
    titleDefault: 'Perhatian',
  },
  info: {
    container: 'bg-sky-50/90 border-sky-200/90 text-sky-950 shadow-sm shadow-sky-900/5',
    badge: 'bg-sky-100 text-sky-700',
    icon: 'info',
    titleDefault: 'Informasi',
  },
};

const DARK_STYLES = {
  success: {
    container: 'bg-[#0E2B1E]/90 border-[#34D399]/35 text-[#D1FAE5] shadow-lg shadow-black/25',
    badge: 'bg-emerald-500/15 text-[#34D399]',
    icon: 'check_circle',
    titleDefault: 'Berhasil',
  },
  error: {
    container: 'bg-rose-950/60 border-rose-400/35 text-rose-100 shadow-lg shadow-black/25',
    badge: 'bg-rose-500/20 text-rose-300',
    icon: 'error',
    titleDefault: 'Terjadi Kesalahan',
  },
  warning: {
    container: 'bg-[#F5A623]/12 border-[#F5A623]/40 text-amber-100 shadow-lg shadow-black/25',
    badge: 'bg-[#F5A623]/20 text-[#F5A623]',
    icon: 'warning',
    titleDefault: 'Perhatian',
  },
  info: {
    container: 'bg-[#0E2B1E]/90 border-[#F5A623]/35 text-[#D1FAE5] shadow-lg shadow-black/25',
    badge: 'bg-[#F5A623]/15 text-[#F5A623]',
    icon: 'info',
    titleDefault: 'Informasi',
  },
};

/**
 * Komponen notifikasi & pesan error standar Bahasa Indonesia (reusable untuk seluruh tim).
 */
export default function NotificationBanner({
  type = 'info',
  title,
  message,
  onClose,
  dark = false,
  className = '',
}) {
  if (!message) return null;

  const palette = dark ? DARK_STYLES : LIGHT_STYLES;
  const variant = palette[type] || palette.info;

  return (
    <div
      role="alert"
      className={`flex items-start gap-3.5 p-4 rounded-2xl border text-sm transition-all ${variant.container} ${className}`}
    >
      <span
        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${variant.badge}`}
        aria-hidden="true"
      >
        <span className="material-symbols-outlined text-[20px]">
          {variant.icon}
        </span>
      </span>

      <div className="flex-1 min-w-0 pt-0.5">
        {title && (
          <p className="font-bold leading-snug mb-0.5">
            {title || variant.titleDefault}
          </p>
        )}
        <p className="leading-relaxed text-[13px] opacity-90">{message}</p>
      </div>

      {typeof onClose === 'function' && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup notifikasi"
          className="w-8 h-8 rounded-xl flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-white/10 transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      )}
    </div>
  );
}

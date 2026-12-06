import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from '../../constants/socialMedia';

/** Logo Instagram (Material Symbols tidak menyediakan ikon merek). */
export function InstagramIcon({ className = 'w-5 h-5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Tautan ke akun Instagram resmi MPM KM UNAND, dibuka di tab baru. */
export default function InstagramLink({ className = '', iconClassName, showHandle = true }) {
  return (
    <a
      href={INSTAGRAM_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Instagram MPM KM UNAND (${INSTAGRAM_HANDLE})`}
      className={className}
    >
      <InstagramIcon className={iconClassName} />
      {showHandle && <span>{INSTAGRAM_HANDLE}</span>}
    </a>
  );
}

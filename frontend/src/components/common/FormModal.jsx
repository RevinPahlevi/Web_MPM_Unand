import { useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * Modal form tambah/ubah data (reusable). Konten form diberikan lewat children,
 * tombol aksi otomatis menggunakan atribut form={formId}.
 */
export default function FormModal({
  isOpen,
  title,
  subtitle,
  icon = 'edit_note',
  formId,
  submitLabel = 'Simpan',
  saving = false,
  onClose,
  children,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  // Dirender ke document.body agar tidak terkurung oleh elemen induk yang memakai
  // transform/animasi (mis. .route-page-enter), sehingga overlay benar-benar fullscreen.
  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="form-modal-title"
    >
      <div className="w-full sm:max-w-xl max-h-[92vh] max-h-[92dvh] pb-safe sm:pb-0 flex flex-col bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200/80 login-card-in">
        <div className="flex items-start gap-3.5 p-5 sm:p-6 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">{icon}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h3
              id="form-modal-title"
              className="font-display text-base font-bold text-slate-900"
            >
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">{children}</div>

        <div className="p-4 sm:p-5 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-sm font-semibold transition-colors disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="submit"
            form={formId}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#003527] to-emerald-700 text-white text-sm font-semibold shadow-md shadow-emerald-900/20 active:scale-95 transition-all disabled:opacity-60"
          >
            {saving && (
              <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            )}
            <span>{saving ? 'Menyimpan...' : submitLabel}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function FieldLabel({ htmlFor, children, required = false }) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
    >
      {children}
      {required && <span className="text-rose-600 ml-0.5">*</span>}
    </label>
  );
}

export function FieldError({ message }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs font-medium text-rose-600">{message}</p>;
}

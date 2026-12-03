import { useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * Komponen Modal Konfirmasi Hapus standar (reusable untuk Anggota 1, 2, dan 3).
 */
export default function ConfirmDeleteModal({
  isOpen,
  title = 'Konfirmasi Hapus Data',
  message,
  itemName = '',
  confirmLabel = 'Ya, Hapus',
  cancelLabel = 'Batal',
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !loading) {
        onCancel?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onCancel]);

  if (!isOpen) return null;

  // Portal ke document.body agar overlay tidak terkurung elemen induk ber-transform
  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      onClick={() => {
        if (!loading) onCancel?.();
      }}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200/80 p-6 sm:p-7 login-card-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 ring-4 ring-rose-50/70 border border-rose-100">
            <span className="material-symbols-outlined text-[24px]">
              delete_forever
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <h3
              id="confirm-delete-title"
              className="font-display text-base font-bold text-slate-900"
            >
              {title}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              {message || (
                <>
                  Apakah Anda yakin ingin menghapus{' '}
                  {itemName ? (
                    <span className="font-semibold text-slate-900">
                      &ldquo;{itemName}&rdquo;
                    </span>
                  ) : (
                    'data ini'
                  )}
                  ? Tindakan ini bersifat permanen dan tidak dapat dibatalkan.
                </>
              )}
            </p>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition-all shadow-md shadow-rose-600/20 active:scale-95 disabled:opacity-60"
          >
            {loading && (
              <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            )}
            <span>{loading ? 'Menghapus...' : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

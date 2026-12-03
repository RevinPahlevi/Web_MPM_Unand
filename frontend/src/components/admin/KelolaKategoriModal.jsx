import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import NotificationBanner from '../common/NotificationBanner';
import { getErrorMessage } from '../../services/api';
import {
  createKategori,
  deleteKategori,
  updateKategori,
} from '../../services/undangUndangService';
import { inputClass } from '../../utils/formStyles';

// Kelola kategori produk hukum (folder pada halaman Undang-Undang) — Anggota 2

const EMPTY = { nama: '', deskripsi: '' };

export default function KelolaKategoriModal({ isOpen, kategoriList, onClose, onChanged }) {
  const [editingId, setEditingId] = useState(null); // null = tidak mengedit, 'baru' = tambah
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    setEditingId(null);
    setForm(EMPTY);
    setMessage(null);
    setConfirmDeleteId(null);
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const startEdit = (k) => {
    setEditingId(k.id);
    setForm({ nama: k.nama, deskripsi: k.deskripsi || '' });
    setMessage(null);
  };

  const run = async (fn, successFallback) => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fn();
      setMessage({ type: 'success', text: res?.message || successFallback });
      setEditingId(null);
      setForm(EMPTY);
      setConfirmDeleteId(null);
      await onChanged?.();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Terjadi kesalahan.') });
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!form.nama.trim()) {
      setMessage({ type: 'error', text: 'Nama kategori wajib diisi.' });
      return;
    }
    const payload = { nama: form.nama.trim(), deskripsi: form.deskripsi.trim() };
    if (editingId === 'baru') {
      run(() => createKategori(payload), 'Kategori berhasil ditambahkan.');
    } else {
      const current = kategoriList.find((k) => k.id === editingId);
      run(
        () => updateKategori(editingId, { ...payload, urutan: current?.urutan }),
        'Perubahan kategori berhasil disimpan.'
      );
    }
  };

  const move = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= kategoriList.length) return;
    const reordered = [...kategoriList];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    run(async () => {
      for (const [i, k] of reordered.entries()) {
        if (k.urutan !== i + 1) {
          await updateKategori(k.id, { nama: k.nama, deskripsi: k.deskripsi, urutan: i + 1 });
        }
      }
      return { message: 'Urutan kategori diperbarui.' };
    });
  };

  const formRow = (
    <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-3">
      <input
        value={form.nama}
        onChange={(e) => setForm((p) => ({ ...p, nama: e.target.value }))}
        maxLength={150}
        placeholder="Nama kategori, mis. TAP MPM KM UNAND"
        className={inputClass(false)}
        autoFocus
      />
      <input
        value={form.deskripsi}
        onChange={(e) => setForm((p) => ({ ...p, deskripsi: e.target.value }))}
        maxLength={255}
        placeholder="Deskripsi singkat (opsional)"
        className={inputClass(false)}
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setEditingId(null)}
          disabled={busy}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#003527] to-emerald-700 text-white text-xs font-semibold disabled:opacity-60"
        >
          {busy ? 'Menyimpan...' : 'Simpan'}
        </button>
      </div>
    </div>
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kategori-modal-title"
    >
      <div className="w-full sm:max-w-xl max-h-[92vh] flex flex-col bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200/80">
        <div className="flex items-start gap-3.5 p-5 sm:p-6 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">folder_managed</span>
          </div>
          <div className="flex-1 min-w-0">
            <h3 id="kategori-modal-title" className="font-display text-base font-bold text-slate-900">
              Kelola Kategori
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Kategori tampil sebagai folder di halaman Produk Hukum.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3">
          {message && (
            <NotificationBanner
              type={message.type}
              message={message.text}
              onClose={() => setMessage(null)}
            />
          )}

          <ul className={`space-y-2 ${busy ? 'opacity-60 pointer-events-none' : ''}`}>
            {kategoriList.map((k, index) =>
              editingId === k.id ? (
                <li key={k.id}>{formRow}</li>
              ) : (
                <li
                  key={k.id}
                  className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200/80"
                >
                  <span className="material-symbols-outlined text-[22px] text-amber-500">folder</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">{k.nama}</p>
                    <p className="text-[11px] text-slate-400">{k.jumlah} dokumen</p>
                  </div>
                  {confirmDeleteId === k.id ? (
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-rose-700 font-semibold">Hapus?</span>
                      <button
                        type="button"
                        onClick={() => run(() => deleteKategori(k.id), 'Kategori dihapus.')}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                      >
                        Ya
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      <SmallButton icon="arrow_upward" label="Naikkan" disabled={index === 0} onClick={() => move(index, -1)} />
                      <SmallButton
                        icon="arrow_downward"
                        label="Turunkan"
                        disabled={index === kategoriList.length - 1}
                        onClick={() => move(index, 1)}
                      />
                      <SmallButton icon="edit" label={`Ubah ${k.nama}`} tone="emerald" onClick={() => startEdit(k)} />
                      <SmallButton
                        icon="delete"
                        label={`Hapus ${k.nama}`}
                        tone="rose"
                        onClick={() => setConfirmDeleteId(k.id)}
                      />
                    </div>
                  )}
                </li>
              )
            )}
          </ul>

          {editingId === 'baru' ? (
            formRow
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditingId('baru');
                setForm(EMPTY);
                setMessage(null);
              }}
              className="w-full inline-flex items-center justify-center gap-2 p-3 rounded-2xl border-2 border-dashed border-slate-200 text-sm font-semibold text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <span className="material-symbols-outlined text-[20px]">create_new_folder</span>
              Tambah Kategori
            </button>
          )}

          <p className="text-[11px] text-slate-400">
            Kategori yang masih berisi dokumen tidak dapat dihapus. Pindahkan dokumennya
            ke kategori lain terlebih dahulu melalui tombol Ubah.
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}

function SmallButton({ icon, label, onClick, disabled = false, tone = 'slate' }) {
  const tones = {
    slate: 'text-slate-600 bg-slate-100 hover:bg-slate-200',
    emerald: 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100',
    rose: 'text-rose-700 bg-rose-50 hover:bg-rose-100',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`w-8 h-8 rounded-lg flex items-center justify-center disabled:opacity-30 disabled:pointer-events-none ${tones[tone]}`}
    >
      <span className="material-symbols-outlined text-[17px]">{icon}</span>
    </button>
  );
}

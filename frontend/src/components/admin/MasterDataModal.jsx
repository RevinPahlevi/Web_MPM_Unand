import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import NotificationBanner from '../common/NotificationBanner';
import { getErrorMessage } from '../../services/api';
import { inputClass } from '../../utils/formStyles';

/**
 * Modal kelola data master sederhana (bentuk peraturan, lingkup/fakultas, periode).
 *
 * @param {object}   props
 * @param {string}   props.title
 * @param {string}   props.subtitle
 * @param {string}   props.icon           Ikon Material Symbols.
 * @param {Array}    props.items          Data yang ditampilkan.
 * @param {Array}    props.fields         [{ key, label, type: text|number|select|checkbox, placeholder, options, required, max, width }]
 * @param {Function} props.describe       (item) => teks kecil di bawah nama.
 * @param {Function} props.badge          (item) => label lencana opsional.
 * @param {boolean}  props.sortable       Tampilkan tombol naik/turun (memakai kolom urutan).
 * @param {object}   props.api            { create(payload), update(id, payload), remove(id) }
 * @param {Function} props.onChanged      Dipanggil setelah data berubah.
 * @param {string}   props.addLabel       Teks tombol tambah.
 * @param {string}   props.note           Catatan kaki.
 */
export default function MasterDataModal({
  isOpen,
  title,
  subtitle,
  icon = 'tune',
  items = [],
  fields = [],
  describe,
  badge,
  sortable = false,
  api,
  onChanged,
  onClose,
  addLabel = 'Tambah',
  note,
}) {
  const emptyForm = () =>
    Object.fromEntries(fields.map((f) => [f.key, f.type === 'checkbox' ? false : f.default ?? '']));

  const [editingId, setEditingId] = useState(null); // null | 'baru' | id
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    setEditingId(null);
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

  const startCreate = () => {
    setEditingId('baru');
    setForm(emptyForm());
    setMessage(null);
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setForm(
      Object.fromEntries(
        fields.map((f) => [
          f.key,
          f.type === 'checkbox' ? Boolean(item[f.key]) : item[f.key] ?? '',
        ])
      )
    );
    setMessage(null);
  };

  const run = async (fn, fallback) => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fn();
      setMessage({ type: 'success', text: res?.message || fallback });
      setEditingId(null);
      setConfirmDeleteId(null);
      await onChanged?.();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Terjadi kesalahan.') });
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    const missing = fields.find(
      (f) => f.required && f.type !== 'checkbox' && !String(form[f.key] ?? '').trim()
    );
    if (missing) {
      setMessage({ type: 'error', text: `${missing.label} wajib diisi.` });
      return;
    }
    const payload = Object.fromEntries(
      fields.map((f) => [
        f.key,
        f.type === 'checkbox'
          ? Boolean(form[f.key])
          : f.type === 'number'
          ? form[f.key] === ''
            ? null
            : Number(form[f.key])
          : String(form[f.key] ?? '').trim(),
      ])
    );
    if (editingId === 'baru') {
      run(() => api.create(payload), 'Data berhasil ditambahkan.');
    } else {
      const current = items.find((x) => x.id === editingId);
      if (sortable) payload.urutan = current?.urutan;
      run(() => api.update(editingId, payload), 'Perubahan berhasil disimpan.');
    }
  };

  const move = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const reordered = [...items];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    run(async () => {
      for (const [i, item] of reordered.entries()) {
        if (item.urutan !== i + 1) {
          const payload = Object.fromEntries(fields.map((f) => [f.key, item[f.key]]));
          await api.update(item.id, { ...payload, urutan: i + 1 });
        }
      }
      return { message: 'Urutan diperbarui.' };
    });
  };

  const formRow = (
    <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {fields.map((f, i) => (
          <div key={f.key} className={f.width === 'half' ? 'col-span-1' : 'col-span-2'}>
            {f.type === 'checkbox' ? (
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form[f.key])}
                  onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.checked }))}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                {f.label}
              </label>
            ) : (
              <>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                  {f.label}
                  {f.required && <span className="text-rose-600 ml-0.5">*</span>}
                </label>
                {f.type === 'select' ? (
                  <select
                    value={form[f.key]}
                    onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                    className={inputClass(false)}
                  >
                    {f.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={f.type === 'number' ? 'number' : 'text'}
                    value={form[f.key]}
                    onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                    maxLength={f.max}
                    placeholder={f.placeholder}
                    autoFocus={i === 0}
                    className={inputClass(false)}
                  />
                )}
              </>
            )}
          </div>
        ))}
      </div>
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
      aria-labelledby="master-modal-title"
    >
      <div className="w-full sm:max-w-xl max-h-[92vh] max-h-[92dvh] pb-safe sm:pb-0 flex flex-col bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200/80">
        <div className="flex items-start gap-3.5 p-5 sm:p-6 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">{icon}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h3 id="master-modal-title" className="font-display text-base font-bold text-slate-900">
              {title}
            </h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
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
            {items.map((item, index) =>
              editingId === item.id ? (
                <li key={item.id}>{formRow}</li>
              ) : (
                <li
                  key={item.id}
                  className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200/80"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {item.nama}
                      {badge?.(item) && (
                        <span className="ml-2 inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 align-middle">
                          {badge(item)}
                        </span>
                      )}
                    </p>
                    {describe && <p className="text-[11px] text-slate-400 truncate">{describe(item)}</p>}
                  </div>
                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-rose-700 font-semibold">Hapus?</span>
                      <button
                        type="button"
                        onClick={() => run(() => api.remove(item.id), 'Data dihapus.')}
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
                      {sortable && (
                        <>
                          <SmallButton icon="arrow_upward" label="Naikkan" disabled={index === 0} onClick={() => move(index, -1)} />
                          <SmallButton
                            icon="arrow_downward"
                            label="Turunkan"
                            disabled={index === items.length - 1}
                            onClick={() => move(index, 1)}
                          />
                        </>
                      )}
                      <SmallButton icon="edit" label={`Ubah ${item.nama}`} tone="emerald" onClick={() => startEdit(item)} />
                      <SmallButton
                        icon="delete"
                        label={`Hapus ${item.nama}`}
                        tone="rose"
                        onClick={() => setConfirmDeleteId(item.id)}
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
              onClick={startCreate}
              className="w-full inline-flex items-center justify-center gap-2 p-3 rounded-2xl border-2 border-dashed border-slate-200 text-sm font-semibold text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              {addLabel}
            </button>
          )}

          {note && <p className="text-[11px] text-slate-400">{note}</p>}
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

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmDeleteModal from '../../components/common/ConfirmDeleteModal';
import FormModal, { FieldError, FieldLabel } from '../../components/common/FormModal';
import NotificationBanner from '../../components/common/NotificationBanner';
import { getErrorMessage } from '../../services/api';
import {
  createUnit,
  deleteUnit,
  getAdminUnits,
  updateUnit,
} from '../../services/kepengurusanService';
import { resolveMediaUrl } from '../../utils/berandaParser';
import { inputClass } from '../../utils/formStyles';
import {
  flattenStruktur,
  MAX_DEPTH,
  susunStruktur,
} from '../../utils/strukturKepengurusan';

// FR-ADM-05 — Kelola Unit / Struktur Kepengurusan (Anggota 2)

const FORM_ID = 'form-unit';
const EMPTY_FORM = {
  nama: '',
  singkatan: '',
  keterangan: '',
  deskripsi: '',
  parent_id: '',
  urutan: '',
};
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB, selaras dengan backend
const MAX_DESKRIPSI = 5000;
const INDENT = '    ';

function collectDescendants(node, set = new Set()) {
  for (const c of node.children) {
    set.add(c.id);
    collectDescendants(c, set);
  }
  return set;
}

function subtreeHeight(node) {
  if (node.children.length === 0) return 1;
  return 1 + Math.max(...node.children.map(subtreeHeight));
}

export default function KelolaUnitPage() {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notification, setNotification] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [foto, setFoto] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [hapusFoto, setHapusFoto] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const resetFoto = () => {
    setFoto(null);
    setPreviewUrl('');
    setHapusFoto(false);
  };

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadUnits = useCallback(async () => {
    try {
      setUnits(await getAdminUnits());
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Memuat Data',
        message: getErrorMessage(err, 'Tidak dapat memuat daftar unit.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUnits();
  }, [loadUnits]);

  const { roots, flat, nodeById } = useMemo(() => {
    const { roots: r } = susunStruktur(units);
    const f = flattenStruktur(r);
    const map = new Map();
    const walk = (list) =>
      list.forEach((n) => {
        map.set(n.id, n);
        walk(n.children);
      });
    walk(r);
    return { roots: r, flat: f, nodeById: map };
  }, [units]);

  // Pilihan induk yang sah: kedalaman induk + tinggi subtree unit <= MAX_DEPTH
  const parentOptions = useMemo(() => {
    const editingNode = editing ? nodeById.get(editing.id) : null;
    const excluded = editingNode ? collectDescendants(editingNode, new Set([editingNode.id])) : new Set();
    const height = editingNode ? subtreeHeight(editingNode) : 1;
    return flat.filter((u) => !excluded.has(u.id) && u.depth + 1 + height <= MAX_DEPTH);
  }, [flat, editing, nodeById]);

  const openCreate = (parentId = '') => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, parent_id: parentId ? String(parentId) : '' });
    resetFoto();
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEdit = (unit) => {
    setEditing(unit);
    setForm({
      nama: unit.nama,
      singkatan: unit.singkatan || '',
      keterangan: unit.keterangan || '',
      deskripsi: unit.deskripsi || '',
      parent_id: unit.parent_id ? String(unit.parent_id) : '',
      urutan: String(unit.urutan ?? ''),
    });
    resetFoto();
    setFieldErrors({});
    setModalOpen(true);
  };

  const closeModal = useCallback(() => {
    if (!saving) setModalOpen(false);
  }, [saving]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleFotoChange = (e) => {
    const selected = e.target.files?.[0];
    setFieldErrors((prev) => ({ ...prev, foto: '' }));
    if (!selected) return;
    if (!ALLOWED_IMAGE_TYPES.includes(selected.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        foto: 'Format gambar tidak didukung. Pilih file JPG, PNG, atau WebP.',
      }));
      e.target.value = '';
      return;
    }
    if (selected.size > MAX_IMAGE_SIZE_BYTES) {
      setFieldErrors((prev) => ({ ...prev, foto: 'Ukuran foto melebihi batas maksimal 5 MB.' }));
      e.target.value = '';
      return;
    }
    setFoto(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setHapusFoto(false);
    e.target.value = '';
  };

  const currentFotoUrl =
    previewUrl || (editing && !hapusFoto ? resolveMediaUrl(editing.foto_url) : '');

  const validate = () => {
    const errors = {};
    if (!form.nama.trim()) errors.nama = 'Nama unit wajib diisi.';
    else if (form.nama.trim().length > 150) errors.nama = 'Nama unit maksimal 150 karakter.';
    if (form.singkatan.trim().length > 60) errors.singkatan = 'Nama singkat maksimal 60 karakter.';
    if (form.keterangan.trim().length > 255) errors.keterangan = 'Keterangan maksimal 255 karakter.';
    if (form.deskripsi.trim().length > MAX_DESKRIPSI) {
      errors.deskripsi = `Deskripsi maksimal ${MAX_DESKRIPSI} karakter.`;
    }
    if (form.urutan !== '') {
      const n = Number(form.urutan);
      if (!Number.isInteger(n) || n < 0 || n > 999) errors.urutan = 'Urutan harus angka 0–999.';
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const payload = {
      nama: form.nama.trim(),
      singkatan: form.singkatan.trim(),
      keterangan: form.keterangan.trim(),
      deskripsi: form.deskripsi.trim(),
      parent_id: form.parent_id ? Number(form.parent_id) : null,
      urutan: form.urutan === '' ? null : Number(form.urutan),
      foto,
      hapus_foto: hapusFoto,
    };

    setSaving(true);
    try {
      const response = editing
        ? await updateUnit(editing.id, payload)
        : await createUnit(payload);
      setModalOpen(false);
      setNotification({
        type: 'success',
        title: 'Berhasil',
        message: response?.message || 'Unit berhasil disimpan.',
      });
      await loadUnits();
    } catch (err) {
      setFieldErrors((prev) => ({
        ...prev,
        _form: getErrorMessage(err, 'Gagal menyimpan unit.'),
      }));
    } finally {
      setSaving(false);
    }
  };

  // Geser urutan unit di antara saudara satu induk
  const moveUnit = async (node, direction) => {
    const siblings = node.parent_id
      ? nodeById.get(node.parent_id)?.children || []
      : roots;
    const index = siblings.findIndex((s) => s.id === node.id);
    const target = index + direction;
    if (target < 0 || target >= siblings.length) return;

    const reordered = [...siblings];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

    setBusy(true);
    try {
      for (const [i, s] of reordered.entries()) {
        if (s.urutan !== i + 1) {
          await updateUnit(s.id, {
            nama: s.nama,
            singkatan: s.singkatan,
            keterangan: s.keterangan,
            parent_id: s.parent_id,
            urutan: i + 1,
          });
        }
      }
      await loadUnits();
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Mengubah Urutan',
        message: getErrorMessage(err, 'Tidak dapat mengubah urutan unit.'),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await deleteUnit(deleteTarget.id);
      setNotification({
        type: 'success',
        title: 'Berhasil',
        message: response?.message || 'Unit berhasil dihapus.',
      });
      await loadUnits();
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Menghapus',
        message: getErrorMessage(err, 'Gagal menghapus unit.'),
      });
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="relative overflow-hidden bg-white rounded-3xl border border-emerald-900/10 p-6 sm:p-7 shadow-[0_8px_30px_-12px_rgba(0,53,39,0.08)]">
        <div
          aria-hidden="true"
          className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-gradient-to-br from-emerald-100/70 via-emerald-50/40 to-transparent blur-2xl pointer-events-none"
        />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <Link
              to="/admin/kepengurusan"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              Kembali ke Kelola Kepengurusan
            </Link>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight pt-1">
              Kelola Unit &amp; Struktur
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              Atur daftar lembaga, komisi, dan biro yang tampil pada bagan
              kepengurusan. Struktur maksimal {MAX_DEPTH} tingkat (contoh: MPM KM
              UNAND → DPM KM UNAND → Komisi 1). Unit yang masih memiliki sub-unit
              atau pengurus tidak dapat dihapus.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openCreate()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#003527] to-emerald-700 text-white text-sm font-semibold shadow-md shadow-emerald-900/20 hover:-translate-y-0.5 transition-all shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Tambah Unit
          </button>
        </div>
      </div>

      {notification && (
        <NotificationBanner
          type={notification.type}
          title={notification.title}
          message={notification.message}
          onClose={() => setNotification(null)}
        />
      )}

      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3 animate-pulse">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 bg-slate-100 rounded-2xl" />
            ))}
          </div>
        ) : flat.length === 0 ? (
          <div className="p-10 text-center">
            <span className="material-symbols-outlined text-[40px] text-slate-300">
              account_tree
            </span>
            <p className="mt-2 text-sm font-semibold text-slate-600">
              Belum ada unit. Klik &ldquo;Tambah Unit&rdquo; untuk membuat unit puncak
              (misalnya MPM KM UNAND).
            </p>
          </div>
        ) : (
          <ul className={`divide-y divide-slate-100 ${busy ? 'opacity-60 pointer-events-none' : ''}`}>
            {flat.map((u) => {
              const node = nodeById.get(u.id);
              const siblings = u.parent_id
                ? nodeById.get(u.parent_id)?.children || []
                : roots;
              const index = siblings.findIndex((s) => s.id === u.id);
              return (
                <li
                  key={u.id}
                  className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3"
                >
                  <div
                    className="flex items-start gap-3 min-w-0 flex-1"
                    style={{ paddingLeft: `${u.depth * 1.75}rem` }}
                  >
                    <button
                      type="button"
                      onClick={() => openEdit(u)}
                      title={u.foto_url ? `Ganti foto ${u.nama}` : `Tambah foto ${u.nama}`}
                      className={`group relative mt-0.5 w-24 sm:w-28 aspect-[16/9] rounded-xl overflow-hidden shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        u.foto_url
                          ? 'bg-slate-100'
                          : 'border-2 border-dashed border-emerald-200 bg-emerald-50/60 hover:border-emerald-400 hover:bg-emerald-50'
                      }`}
                    >
                      {u.foto_url ? (
                        <>
                          <img
                            src={resolveMediaUrl(u.foto_url)}
                            alt={`Foto ${u.nama}`}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="material-symbols-outlined text-[20px]">photo_camera</span>
                          </span>
                        </>
                      ) : (
                        <span className="flex flex-col items-center justify-center h-full text-emerald-700">
                          <span className="material-symbols-outlined text-[20px]">add_photo_alternate</span>
                          <span className="text-[10px] font-semibold">Tambah foto</span>
                        </span>
                      )}
                    </button>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-900 break-words">
                        {u.nama}
                        {u.singkatan && u.singkatan !== u.nama && (
                          <span className="ml-2 text-xs font-medium text-slate-400">
                            ({u.singkatan})
                          </span>
                        )}
                      </p>
                      {u.keterangan && (
                        <p className="text-xs text-slate-500 break-words">{u.keterangan}</p>
                      )}
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {u.jumlah_pengurus ?? 0} pengurus · {node.children.length} sub-unit
                        {!u.deskripsi?.trim() && (
                          <span className="ml-1 text-amber-600">· belum ada deskripsi</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 self-end sm:self-auto">
                    <IconButton
                      icon="arrow_upward"
                      label={`Naikkan ${u.nama}`}
                      disabled={index <= 0}
                      onClick={() => moveUnit(node, -1)}
                    />
                    <IconButton
                      icon="arrow_downward"
                      label={`Turunkan ${u.nama}`}
                      disabled={index >= siblings.length - 1}
                      onClick={() => moveUnit(node, 1)}
                    />
                    {u.depth < MAX_DEPTH - 1 && (
                      <IconButton
                        icon="add"
                        label={`Tambah sub-unit ${u.nama}`}
                        onClick={() => openCreate(u.id)}
                        tone="emerald"
                      />
                    )}
                    <IconButton
                      icon="edit"
                      label={`Ubah ${u.nama}`}
                      onClick={() => openEdit(u)}
                      tone="emerald"
                    />
                    <IconButton
                      icon="delete"
                      label={`Hapus ${u.nama}`}
                      onClick={() => setDeleteTarget(u)}
                      tone="rose"
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* MODAL FORM */}
      <FormModal
        isOpen={modalOpen}
        title={editing ? 'Ubah Unit' : 'Tambah Unit'}
        subtitle="Unit tampil sebagai kartu pada halaman kepengurusan; klik kartu membuka detail unit."
        icon="account_tree"
        formId={FORM_ID}
        saving={saving}
        onClose={closeModal}
      >
        <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="space-y-5">
          {fieldErrors._form && (
            <NotificationBanner type="error" message={fieldErrors._form} />
          )}

          <div>
            <FieldLabel htmlFor="unit-foto">Foto Sampul</FieldLabel>
            <div className="mt-1 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-full sm:w-48 aspect-[16/9] rounded-2xl overflow-hidden bg-gradient-to-br from-emerald-50 to-emerald-100 flex items-center justify-center shrink-0">
                {currentFotoUrl ? (
                  <img src={currentFotoUrl} alt="Pratinjau foto unit" className="w-full h-full object-cover" />
                ) : (
                  <span className="material-symbols-outlined text-[32px] text-emerald-800/40">
                    image
                  </span>
                )}
              </div>
              <div className="space-y-2 min-w-0">
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="unit-foto"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold cursor-pointer hover:bg-emerald-100"
                  >
                    <span className="material-symbols-outlined text-[16px]">upload</span>
                    {currentFotoUrl ? 'Ganti Foto' : 'Unggah Foto'}
                  </label>
                  {currentFotoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setFoto(null);
                        setPreviewUrl('');
                        if (editing?.foto_url) setHapusFoto(true);
                      }}
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Hapus foto
                    </button>
                  )}
                </div>
                <input
                  id="unit-foto"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFotoChange}
                  className="sr-only"
                />
                <p className="text-[11px] text-slate-400">
                  Opsional. Foto bersama anggota unit, JPG/PNG/WebP maks. 5 MB.
                  Disarankan lanskap (16:9).
                </p>
                <FieldError message={fieldErrors.foto} />
              </div>
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="unit-nama" required>
              Nama Unit
            </FieldLabel>
            <input
              id="unit-nama"
              name="nama"
              value={form.nama}
              onChange={handleChange}
              maxLength={150}
              placeholder="Komisi 4 DPM KM UNAND"
              className={inputClass(fieldErrors.nama)}
            />
            <FieldError message={fieldErrors.nama} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="unit-singkatan">Nama Singkat (Bagan)</FieldLabel>
              <input
                id="unit-singkatan"
                name="singkatan"
                value={form.singkatan}
                onChange={handleChange}
                maxLength={60}
                placeholder="Komisi 4"
                className={inputClass(fieldErrors.singkatan)}
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Opsional. Dipakai pada kotak kecil di bagan.
              </p>
              <FieldError message={fieldErrors.singkatan} />
            </div>
            <div>
              <FieldLabel htmlFor="unit-urutan">Urutan</FieldLabel>
              <input
                id="unit-urutan"
                name="urutan"
                type="number"
                min={0}
                max={999}
                value={form.urutan}
                onChange={handleChange}
                placeholder="Otomatis"
                className={inputClass(fieldErrors.urutan)}
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Kosongkan agar ditaruh paling akhir.
              </p>
              <FieldError message={fieldErrors.urutan} />
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="unit-parent">Unit Induk</FieldLabel>
            <select
              id="unit-parent"
              name="parent_id"
              value={form.parent_id}
              onChange={handleChange}
              className={inputClass(fieldErrors.parent_id)}
            >
              <option value="">— Tidak ada (unit puncak) —</option>
              {parentOptions.map((u) => (
                <option key={u.id} value={String(u.id)}>
                  {INDENT.repeat(u.depth)}
                  {u.depth > 0 ? '↳ ' : ''}
                  {u.nama}
                </option>
              ))}
            </select>
            <FieldError message={fieldErrors.parent_id} />
          </div>

          <div>
            <FieldLabel htmlFor="unit-keterangan">Keterangan</FieldLabel>
            <textarea
              id="unit-keterangan"
              name="keterangan"
              rows={2}
              value={form.keterangan}
              onChange={handleChange}
              maxLength={255}
              placeholder="Satu kalimat ringkas tentang unit (opsional)"
              className={inputClass(fieldErrors.keterangan)}
            />
            <FieldError message={fieldErrors.keterangan} />
          </div>

          <div>
            <FieldLabel htmlFor="unit-deskripsi">Deskripsi Lengkap</FieldLabel>
            <textarea
              id="unit-deskripsi"
              name="deskripsi"
              rows={6}
              value={form.deskripsi}
              onChange={handleChange}
              maxLength={MAX_DESKRIPSI}
              placeholder="Tugas, fungsi, dan peran unit. Tampil di kartu (dipotong) dan utuh di halaman detail unit. Pisahkan paragraf dengan baris kosong."
              className={inputClass(fieldErrors.deskripsi)}
            />
            <p className="mt-1 text-[11px] text-slate-400 text-right">
              {form.deskripsi.length}/{MAX_DESKRIPSI}
            </p>
            <FieldError message={fieldErrors.deskripsi} />
          </div>
        </form>
      </FormModal>

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        itemName={deleteTarget?.nama}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function IconButton({ icon, label, onClick, disabled = false, tone = 'slate' }) {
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
      className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors disabled:opacity-30 disabled:pointer-events-none ${tones[tone]}`}
    >
      <span className="material-symbols-outlined text-[18px]">{icon}</span>
    </button>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmDeleteModal from '../../components/common/ConfirmDeleteModal';
import FormModal, {
  FieldError,
  FieldLabel,
} from '../../components/common/FormModal';
import NotificationBanner from '../../components/common/NotificationBanner';
import LatarBaganCard from '../../components/admin/LatarBaganCard';
import MasterDataModal from '../../components/admin/MasterDataModal';
import { getErrorMessage } from '../../services/api';
import {
  createKepengurusan,
  createPeriode,
  deleteKepengurusan,
  deletePeriode,
  getAdminKepengurusan,
  getAdminPeriode,
  getAdminUnits,
  labelPeriode,
  updateKepengurusan,
  updatePeriode,
} from '../../services/kepengurusanService';
import { resolveMediaUrl } from '../../utils/berandaParser';
import { inputClass } from '../../utils/formStyles';
import {
  flattenStruktur,
  susunStruktur,
} from '../../utils/strukturKepengurusan';

// FR-ADM-05 — Kelola Kepengurusan (Anggota 2)

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB, selaras dengan backend
const FORM_ID = 'form-kepengurusan';
const EMPTY_FORM = { nama_lengkap: '', jabatan: '', unit_id: '', periode_id: '' };
const INDENT = '    ';

function getInitials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function Avatar({ src, name, size = 'w-12 h-12' }) {
  return src ? (
    <img
      src={src}
      alt={`Foto ${name}`}
      className={`${size} rounded-2xl object-cover border border-slate-200 shrink-0`}
    />
  ) : (
    <div
      className={`${size} rounded-2xl bg-emerald-50 border border-emerald-200/70 text-emerald-800 font-bold flex items-center justify-center shrink-0`}
    >
      {getInitials(name || '?')}
    </div>
  );
}

export default function KelolaKepengurusanPage() {
  const [list, setList] = useState([]);
  const [units, setUnits] = useState([]);
  const [periodeList, setPeriodeList] = useState([]);
  const [periodeId, setPeriodeId] = useState(null);
  const [periodeModalOpen, setPeriodeModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [foto, setFoto] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [hapusFoto, setHapusFoto] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadPeriode = useCallback(async () => {
    const data = await getAdminPeriode();
    setPeriodeList(data);
    // Pertahankan pilihan bila masih ada; jika tidak, pilih periode aktif/terbaru
    setPeriodeId((current) =>
      data.some((p) => p.id === current) ? current : (data.find((p) => p.aktif) || data[0])?.id ?? null
    );
    return data;
  }, []);

  const loadList = useCallback(async () => {
    if (!periodeId) return;
    setLoading(true);
    try {
      const [pengurusData, unitData] = await Promise.all([
        getAdminKepengurusan(periodeId),
        getAdminUnits(),
      ]);
      setList(pengurusData);
      setUnits(unitData);
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Memuat Data',
        message: getErrorMessage(err, 'Tidak dapat memuat data kepengurusan.'),
      });
    } finally {
      setLoading(false);
    }
  }, [periodeId]);

  useEffect(() => {
    loadPeriode()
      .then((data) => {
        if (data.length === 0) setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        setNotification({
          type: 'error',
          title: 'Gagal Memuat Data',
          message: getErrorMessage(err, 'Tidak dapat memuat daftar periode.'),
        });
      });
  }, [loadPeriode]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const periode = periodeList.find((p) => p.id === periodeId) || null;

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Seluruh unit (termasuk yang masih kosong) berurutan sesuai pohon struktur
  const { groups, unitOptions } = useMemo(() => {
    const { roots, tanpaUnit } = susunStruktur(units, list);
    const flat = flattenStruktur(roots);
    const g = flat.map((u) => ({ ...u, key: u.id }));
    if (tanpaUnit.length > 0) {
      g.push({
        key: 'tanpa-unit',
        id: null,
        nama: 'Belum memiliki unit',
        parentNama: 'Perlu diperbarui',
        members: tanpaUnit,
        nonBaku: true,
      });
    }
    return { groups: g, unitOptions: flat };
  }, [units, list]);

  const resetFoto = () => {
    setFoto(null);
    setPreviewUrl('');
    setHapusFoto(false);
  };

  const openCreate = (unitId) => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      unit_id: typeof unitId === 'number' ? String(unitId) : '',
      periode_id: periodeId ? String(periodeId) : '',
    });
    resetFoto();
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      nama_lengkap: item.nama_lengkap,
      jabatan: item.jabatan,
      unit_id: item.unit_id ? String(item.unit_id) : '',
      periode_id: item.periode_id ? String(item.periode_id) : '',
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
      setFieldErrors((prev) => ({
        ...prev,
        foto: 'Ukuran foto melebihi batas maksimal 5 MB.',
      }));
      e.target.value = '';
      return;
    }

    setFoto(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setHapusFoto(false);
  };

  const validate = () => {
    const errors = {};
    if (!form.nama_lengkap.trim()) errors.nama_lengkap = 'Nama lengkap wajib diisi.';
    if (!form.jabatan.trim()) errors.jabatan = 'Jabatan wajib diisi.';
    if (!form.unit_id) errors.unit_id = 'Unit/komisi wajib dipilih.';
    if (!form.periode_id) errors.periode_id = 'Periode wajib dipilih.';
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSaving(true);
    try {
      const payload = { ...form, foto, hapus_foto: hapusFoto };
      const response = editing
        ? await updateKepengurusan(editing.id, payload)
        : await createKepengurusan(payload);

      setModalOpen(false);
      setNotification({
        type: 'success',
        title: 'Berhasil',
        message: response?.message || 'Data berhasil disimpan.',
      });
      await loadList();
    } catch (err) {
      setFieldErrors((prev) => ({
        ...prev,
        _form: getErrorMessage(err, 'Gagal menyimpan data pengurus.'),
      }));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await deleteKepengurusan(deleteTarget.id);
      setNotification({
        type: 'success',
        title: 'Berhasil',
        message: response?.message || 'Data berhasil dihapus.',
      });
      setDeleteTarget(null);
      await loadList();
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Menghapus',
        message: getErrorMessage(err, 'Gagal menghapus data pengurus.'),
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const currentFotoUrl =
    previewUrl || (editing && !hapusFoto ? resolveMediaUrl(editing.foto_url) : '');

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
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200/80">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              Struktur Lembaga
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight pt-1">
              Kelola Kepengurusan
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              Kelola pengurus per periode kepengurusan dan per unit/komisi. Urutan
              dalam tiap unit otomatis berdasarkan jabatan. Periode sebelumnya tetap
              tersimpan sebagai arsip dan dapat dilihat publik.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setPeriodeModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 text-sm font-semibold transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">date_range</span>
              Kelola Periode
            </button>
            <Link
              to="/admin/kepengurusan/unit"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 text-sm font-semibold transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">account_tree</span>
              Kelola Unit
            </Link>
            <button
              type="button"
              onClick={() => openCreate()}
              disabled={!periodeId}
              className="disabled:opacity-50 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#003527] to-emerald-700 text-white text-sm font-semibold shadow-md shadow-emerald-900/20 hover:-translate-y-0.5 transition-all"
            >
              <span className="material-symbols-outlined text-[20px]">person_add</span>
              Tambah Pengurus
            </button>
          </div>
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

      {/* PEMILIH PERIODE */}
      {periodeList.length === 0 && !loading ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-8 text-center">
          <span className="material-symbols-outlined text-[40px] text-slate-300">date_range</span>
          <p className="mt-2 text-sm font-semibold text-slate-600">
            Belum ada periode kepengurusan. Klik &ldquo;Kelola Periode&rdquo; untuk menambahkan.
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">
            Periode
          </span>
          {periodeList.map((p) => {
            const active = p.id === periodeId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriodeId(p.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                }`}
              >
                {p.nama}
                {p.aktif && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase ${
                      active ? 'bg-emerald-400/30 text-white' : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    Aktif
                  </span>
                )}
                <span className={active ? 'text-emerald-100' : 'text-slate-400'}>
                  {p.jumlah_pengurus}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {periode && !periode.aktif && (
        <NotificationBanner
          type="info"
          title={`Mengelola arsip ${labelPeriode(periode)}`}
          message="Periode ini bukan periode aktif. Perubahan tetap tampil di halaman publik saat pengunjung memilih periode ini."
        />
      )}

      {periode && (
        <LatarBaganCard periode={periode} onSaved={loadPeriode} onNotify={setNotification} />
      )}

      {periodeList.length === 0 ? null : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-3xl" />
          ))}
        </div>
      ) : (
        groups.map((group) => (
          <section
            key={group.key}
            className={`bg-white rounded-3xl border shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] overflow-hidden ${
              group.nonBaku ? 'border-amber-300' : 'border-slate-200/80'
            }`}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p
                  className={`text-[10px] font-extrabold uppercase tracking-[0.14em] ${
                    group.nonBaku ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {group.parentNama || 'Unit Puncak'}
                </p>
                <h3 className="font-display text-base font-bold text-slate-900 truncate">
                  {group.children?.length > 0 ? `Pimpinan ${group.nama}` : group.nama}
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-semibold text-slate-400">
                  {group.members.length} orang
                </span>
                {!group.nonBaku && (
                  <button
                    type="button"
                    onClick={() => openCreate(group.id)}
                    aria-label={`Tambah pengurus ${group.nama}`}
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-emerald-800 bg-emerald-50 hover:bg-emerald-100"
                  >
                    <span className="material-symbols-outlined text-[18px]">add</span>
                  </button>
                )}
              </div>
            </div>
            {group.nonBaku && (
              <p className="px-5 pt-3 text-xs text-amber-700">
                Pengurus berikut belum terhubung ke unit mana pun. Klik ubah lalu pilih
                unit yang sesuai.
              </p>
            )}
            {group.members.length === 0 && (
              <p className="px-5 py-4 text-xs text-slate-400">Belum ada pengurus.</p>
            )}
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-slate-100">
              {group.members.map((p) => (
                <li key={p.id} className="bg-white p-4 flex items-center gap-3.5">
                  <Avatar src={resolveMediaUrl(p.foto_url)} name={p.nama_lengkap} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm text-slate-900 truncate">
                      {p.nama_lengkap}
                    </p>
                    <p className="text-xs text-emerald-700 font-medium truncate">
                      {p.jabatan}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      aria-label={`Ubah ${p.nama_lengkap}`}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-emerald-800 bg-emerald-50 hover:bg-emerald-100"
                    >
                      <span className="material-symbols-outlined text-[18px]">edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      aria-label={`Hapus ${p.nama_lengkap}`}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-rose-700 bg-rose-50 hover:bg-rose-100"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {/* MODAL FORM */}
      <FormModal
        isOpen={modalOpen}
        title={editing ? 'Ubah Data Pengurus' : 'Tambah Pengurus'}
        subtitle="Nama, jabatan, bidang/komisi, dan foto pengurus."
        icon="badge"
        formId={FORM_ID}
        saving={saving}
        onClose={closeModal}
      >
        <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="space-y-5">
          {fieldErrors._form && (
            <NotificationBanner type="error" message={fieldErrors._form} />
          )}

          <div className="flex items-center gap-4">
            <Avatar
              src={currentFotoUrl}
              name={form.nama_lengkap || '?'}
              size="w-20 h-20"
            />
            <div className="flex-1 min-w-0 space-y-2">
              <label
                htmlFor="pengurus-foto"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold cursor-pointer hover:bg-emerald-100"
              >
                <span className="material-symbols-outlined text-[16px]">upload</span>
                {currentFotoUrl ? 'Ganti Foto' : 'Unggah Foto'}
              </label>
              <input
                id="pengurus-foto"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFotoChange}
                className="sr-only"
              />
              {currentFotoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setFoto(null);
                    setPreviewUrl('');
                    if (editing?.foto_url) setHapusFoto(true);
                  }}
                  className="ml-2 text-xs font-semibold text-rose-600 hover:underline"
                >
                  Hapus foto
                </button>
              )}
              <p className="text-[11px] text-slate-400">
                Opsional. JPG, PNG, atau WebP, maksimal 5 MB. Disarankan rasio 4:5.
              </p>
              <FieldError message={fieldErrors.foto} />
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="pengurus-periode" required>
              Periode
            </FieldLabel>
            <select
              id="pengurus-periode"
              name="periode_id"
              value={form.periode_id}
              onChange={handleChange}
              className={inputClass(fieldErrors.periode_id)}
            >
              <option value="">Pilih periode...</option>
              {periodeList.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {labelPeriode(p)}
                  {p.aktif ? ' (aktif)' : ''}
                </option>
              ))}
            </select>
            <FieldError message={fieldErrors.periode_id} />
          </div>

          <div>
            <FieldLabel htmlFor="pengurus-nama" required>
              Nama Lengkap
            </FieldLabel>
            <input
              id="pengurus-nama"
              name="nama_lengkap"
              value={form.nama_lengkap}
              onChange={handleChange}
              maxLength={150}
              className={inputClass(fieldErrors.nama_lengkap)}
            />
            <FieldError message={fieldErrors.nama_lengkap} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="pengurus-jabatan" required>
                Jabatan
              </FieldLabel>
              <input
                id="pengurus-jabatan"
                name="jabatan"
                value={form.jabatan}
                onChange={handleChange}
                maxLength={150}
                autoComplete="off"
                placeholder="Contoh: Ketua, Wakil Ketua, Anggota"
                className={inputClass(fieldErrors.jabatan)}
              />
              <FieldError message={fieldErrors.jabatan} />
            </div>
            <div>
              <FieldLabel htmlFor="pengurus-divisi" required>
                Unit / Komisi
              </FieldLabel>
              <select
                id="pengurus-divisi"
                name="unit_id"
                value={form.unit_id}
                onChange={handleChange}
                className={inputClass(fieldErrors.unit_id)}
              >
                <option value="">Pilih unit...</option>
                {unitOptions.map((u) => (
                  <option key={u.id} value={String(u.id)}>
                    {INDENT.repeat(u.depth)}
                    {u.depth > 0 ? '↳ ' : ''}
                    {u.nama}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-400">
                Unit tidak ada?{' '}
                <Link
                  to="/admin/kepengurusan/unit"
                  className="font-semibold text-emerald-700 hover:underline"
                >
                  Kelola daftar unit
                </Link>
              </p>
              <FieldError message={fieldErrors.unit_id} />
            </div>
          </div>
        </form>
      </FormModal>

      <MasterDataModal
        isOpen={periodeModalOpen}
        title="Kelola Periode Kepengurusan"
        subtitle="Tandai satu periode sebagai aktif; periode lain menjadi arsip."
        icon="date_range"
        items={periodeList}
        fields={[
          { key: 'nama', label: 'Nama periode', required: true, max: 60, placeholder: 'mis. 2026 atau 2025/2026' },
          { key: 'tahun_mulai', label: 'Tahun mulai', type: 'number', required: true, width: 'half', placeholder: '2026' },
          { key: 'tahun_selesai', label: 'Tahun selesai', type: 'number', width: 'half', placeholder: 'Opsional' },
          { key: 'keterangan', label: 'Keterangan', max: 255, placeholder: 'Opsional, mis. Kabinet …' },
          { key: 'aktif', label: 'Jadikan periode aktif (tampil default di website)', type: 'checkbox' },
        ]}
        badge={(p) => (p.aktif ? 'Aktif' : '')}
        describe={(p) =>
          `${p.tahun_mulai}${p.tahun_selesai && p.tahun_selesai !== p.tahun_mulai ? `–${p.tahun_selesai}` : ''} · ${p.jumlah_pengurus} pengurus`
        }
        api={{ create: createPeriode, update: updatePeriode, remove: deletePeriode }}
        addLabel="Tambah Periode"
        note="Periode yang masih memiliki pengurus tidak dapat dihapus."
        onClose={() => setPeriodeModalOpen(false)}
        onChanged={async () => {
          await loadPeriode();
          await loadList();
        }}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        itemName={deleteTarget?.nama_lengkap}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

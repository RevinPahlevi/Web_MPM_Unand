import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ConfirmDeleteModal from '../../components/common/ConfirmDeleteModal';
import FormModal, {
  FieldError,
  FieldLabel,
} from '../../components/common/FormModal';
import NotificationBanner from '../../components/common/NotificationBanner';
import PdfViewerModal from '../../components/common/PdfViewerModal';
import MasterDataModal from '../../components/admin/MasterDataModal';
import { getErrorMessage } from '../../services/api';
import {
  createUndangUndang,
  deleteUndangUndang,
  createKategori,
  createLingkup,
  deleteKategori,
  deleteLingkup,
  getAdminKategori,
  getAdminLingkup,
  tebakLingkup,
  updateKategori,
  updateLingkup,
  getAdminUndangUndang,
  tebakKategori,
  updateUndangUndang,
} from '../../services/undangUndangService';
import { extractPdfText } from '../../services/pdfTextExtractor';
import { resolveMediaUrl } from '../../utils/berandaParser';
import { inputClass } from '../../utils/formStyles';
import { parseUndangUndang } from '../../utils/parseUndangUndang';

// FR-ADM-03 — Kelola Undang-Undang (Anggota 2)

const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB, selaras dengan backend
const FORM_ID = 'form-undang-undang';
const EMPTY_FORM = {
  judul: '',
  nomor_peraturan: '',
  tahun: '',
  deskripsi: '',
  kategori_id: '',
  lingkup_id: '',
  dicabut: false,
};
const FIELD_LABELS = {
  judul: 'Judul',
  nomor_peraturan: 'Nomor Peraturan',
  tahun: 'Tahun',
  deskripsi: 'Deskripsi',
};

function AutoBadge({ show }) {
  if (!show) return null;
  return (
    <span className="ml-2 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[10px] font-bold normal-case tracking-normal text-sky-700 align-middle">
      <span className="material-symbols-outlined text-[12px]">auto_awesome</span>
      Otomatis
    </span>
  );
}

function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('id-ID', { dateStyle: 'medium' });
}

export default function KelolaUndangUndangPage() {
  const fileInputRef = useRef(null);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [kategoriList, setKategoriList] = useState([]);
  const [lingkupList, setLingkupList] = useState([]);
  const [kategoriFilter, setKategoriFilter] = useState('');
  const [lingkupFilter, setLingkupFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [masterModal, setMasterModal] = useState(null); // 'bentuk' | 'lingkup' | null
  const [notification, setNotification] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [file, setFile] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [autoInfo, setAutoInfo] = useState(null);
  const [autoFilled, setAutoFilled] = useState(() => new Set());
  const [dragActive, setDragActive] = useState(false);

  const [viewing, setViewing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const [{ items: list }, kategori, lingkup] = await Promise.all([
        getAdminUndangUndang(),
        getAdminKategori(),
        getAdminLingkup(),
      ]);
      setItems(list);
      setKategoriList(kategori);
      setLingkupList(lingkup);
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Memuat Data',
        message: getErrorMessage(err, 'Tidak dapat memuat data undang-undang.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(
      (item) =>
        (!kategoriFilter || String(item.kategori_id) === kategoriFilter) &&
        (!lingkupFilter || String(item.lingkup_id) === lingkupFilter) &&
        (!statusFilter || (statusFilter === 'dicabut') === Boolean(item.dicabut)) &&
        (!q ||
          [item.judul, item.nomor_peraturan, String(item.tahun)]
            .join(' ')
            .toLowerCase()
            .includes(q))
    );
  }, [items, search, kategoriFilter, lingkupFilter, statusFilter]);

  const kmUnand = lingkupList.find((l) => l.jenis === 'universitas');
  const fakultasList = lingkupList.filter((l) => l.jenis === 'fakultas');

  const resetAuto = () => {
    setParsing(false);
    setAutoInfo(null);
    setAutoFilled(new Set());
    setDragActive(false);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      kategori_id: kategoriFilter,
      lingkup_id: lingkupFilter || (kmUnand ? String(kmUnand.id) : ''),
      dicabut: statusFilter === 'dicabut',
    });
    setFile(null);
    setFieldErrors({});
    resetAuto();
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      judul: item.judul,
      nomor_peraturan: item.nomor_peraturan,
      tahun: String(item.tahun),
      deskripsi: item.deskripsi,
      kategori_id: item.kategori_id ? String(item.kategori_id) : '',
      lingkup_id: item.lingkup_id ? String(item.lingkup_id) : '',
      dicabut: Boolean(item.dicabut),
    });
    setFile(null);
    setFieldErrors({});
    resetAuto();
    setModalOpen(true);
  };

  const closeModal = useCallback(() => {
    if (!saving) setModalOpen(false);
  }, [saving]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    if (autoFilled.has(name)) {
      setAutoFilled((prev) => {
        const next = new Set(prev);
        next.delete(name);
        return next;
      });
    }
  };

  /** Membaca PDF lalu mengisi form secara otomatis; admin tetap dapat mengoreksi. */
  const autofillFromPdf = async (pdfFile) => {
    setParsing(true);
    setAutoInfo(null);
    try {
      const { text } = await extractPdfText(pdfFile);
      const hasText = text.replace(/\s+/g, '').length >= 50;
      const result = parseUndangUndang(text, pdfFile.name);
      const keys = Object.keys(FIELD_LABELS).filter((k) => result[k]);

      if (keys.length > 0) {
        setForm((prev) => {
          const next = { ...prev };
          for (const k of keys) next[k] = String(result[k]);
          return next;
        });
        setFieldErrors((prev) => {
          const next = { ...prev };
          for (const k of keys) delete next[k];
          return next;
        });
      }
      // Sarankan kategori dari jenis dokumen (UUD/UU, TAP, Keputusan)
      const tebakan = tebakKategori(result.jenis, kategoriList);
      const filledKeys = [...keys];
      if (tebakan && (!editing || !form.kategori_id)) {
        setForm((prev) => ({ ...prev, kategori_id: String(tebakan.id) }));
        filledKeys.push('kategori_id');
      }
      // Sarankan lingkup: fakultas yang disebut di kepala dokumen, atau KM UNAND
      const lingkupTebakan = tebakLingkup(result.fakultas, lingkupList);
      if (lingkupTebakan && (!editing || result.fakultas)) {
        setForm((prev) => ({ ...prev, lingkup_id: String(lingkupTebakan.id) }));
        filledKeys.push('lingkup_id');
      }
      setAutoFilled(new Set(filledKeys));

      const missing = Object.keys(FIELD_LABELS)
        .filter((k) => !result[k])
        .map((k) => FIELD_LABELS[k]);

      if (!hasText) {
        setAutoInfo({
          type: 'warning',
          title: 'Teks PDF tidak dapat dibaca',
          message:
            'Dokumen tampaknya hasil scan (gambar). ' +
            (keys.length
              ? 'Sebagian isian diambil dari nama file; lengkapi sisanya secara manual.'
              : 'Silakan isi form secara manual.'),
        });
      } else {
        setAutoInfo({
          type: missing.length ? 'warning' : 'info',
          title: 'Form diisi otomatis dari PDF',
          message:
            'Periksa kembali isian bertanda "Otomatis" sebelum menyimpan.' +
            (missing.length ? ` Belum ditemukan: ${missing.join(', ')} — mohon isi manual.` : ''),
        });
      }
    } catch {
      setAutoInfo({
        type: 'warning',
        title: 'Gagal membaca PDF',
        message: 'Dokumen tidak dapat dibaca otomatis. Silakan isi form secara manual.',
      });
    } finally {
      setParsing(false);
    }
  };

  const applySelectedFile = async (selected) => {
    setFieldErrors((prev) => ({ ...prev, file: '' }));
    if (!selected) return false;

    const isPdf =
      selected.type === 'application/pdf' ||
      selected.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setFieldErrors((prev) => ({
        ...prev,
        file: 'Format dokumen tidak didukung. Hanya file PDF yang diperbolehkan.',
      }));
      return false;
    }
    if (selected.size > MAX_PDF_SIZE_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        file: 'Ukuran dokumen melebihi batas maksimal 10 MB.',
      }));
      return false;
    }
    // Salin isi file ke memori sekarang. Di HP (Chrome Android), file yang dipilih
    // dari WhatsApp/Drive bisa kehilangan izin akses beberapa saat kemudian, sehingga
    // upload saat "Simpan" gagal sebelum terkirim dan tampil sebagai error jaringan.
    let pdfFile;
    try {
      const bytes = await selected.arrayBuffer();
      pdfFile = new File([bytes], selected.name, {
        type: 'application/pdf',
        lastModified: selected.lastModified,
      });
    } catch {
      setFieldErrors((prev) => ({
        ...prev,
        file:
          'File tidak dapat dibaca. Unduh dulu PDF ke penyimpanan perangkat, lalu pilih ulang dari folder tersebut.',
      }));
      return false;
    }

    setFile(pdfFile);
    // Mode tambah: langsung isi otomatis. Mode ubah: admin memilih lewat tombol.
    if (!editing) autofillFromPdf(pdfFile);
    return true;
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    applySelectedFile(e.dataTransfer?.files?.[0]);
  };

  const handleFileChange = async (e) => {
    const input = e.target;
    if (!(await applySelectedFile(input.files?.[0]))) input.value = '';
  };

  const validate = () => {
    const errors = {};
    const tahunNum = Number(form.tahun);
    if (!form.judul.trim()) errors.judul = 'Judul wajib diisi.';
    else if (form.judul.trim().length > 255) errors.judul = 'Judul maksimal 255 karakter.';
    if (!form.nomor_peraturan.trim()) errors.nomor_peraturan = 'Nomor peraturan wajib diisi.';
    else if (form.nomor_peraturan.trim().length > 120)
      errors.nomor_peraturan = 'Nomor peraturan maksimal 120 karakter.';
    if (!Number.isInteger(tahunNum) || tahunNum < 1950 || tahunNum > 2100)
      errors.tahun = 'Tahun harus antara 1950 dan 2100.';
    if (!form.deskripsi.trim()) errors.deskripsi = 'Deskripsi wajib diisi.';
    if (!form.kategori_id) errors.kategori_id = 'Bentuk peraturan wajib dipilih.';
    if (!form.lingkup_id) errors.lingkup_id = 'Lingkup wajib dipilih.';
    if (!editing && !file) errors.file = 'Dokumen PDF wajib diunggah.';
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
      const payload = { ...form, tahun: Number(form.tahun), file };
      const response = editing
        ? await updateUndangUndang(editing.id, payload)
        : await createUndangUndang(payload);

      setModalOpen(false);
      setNotification({
        type: 'success',
        title: 'Berhasil',
        message: response?.message || 'Data berhasil disimpan.',
      });
      await loadItems();
    } catch (err) {
      setFieldErrors((prev) => ({
        ...prev,
        _form: getErrorMessage(err, 'Gagal menyimpan data undang-undang.'),
      }));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await deleteUndangUndang(deleteTarget.id);
      setNotification({
        type: 'success',
        title: 'Berhasil',
        message: response?.message || 'Data berhasil dihapus.',
      });
      setDeleteTarget(null);
      await loadItems();
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Menghapus',
        message: getErrorMessage(err, 'Gagal menghapus undang-undang.'),
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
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
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200/80">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              Arsip Produk Hukum
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight pt-1">
              Kelola Produk Hukum
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              Tambah, ubah, dan hapus produk hukum beserta PDF-nya. Setiap dokumen
              memiliki bentuk (UUD, UU, TAP MPM, Keputusan MPM), lingkup (KM UNAND
              atau fakultas), dan status berlaku/dicabut.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMasterModal('bentuk')}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 text-sm font-semibold transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">category</span>
              Kelola Bentuk
            </button>
            <button
              type="button"
              onClick={() => setMasterModal('lingkup')}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 text-sm font-semibold transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">school</span>
              Kelola Lingkup/Fakultas
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#003527] to-emerald-700 text-white text-sm font-semibold shadow-md shadow-emerald-900/20 hover:-translate-y-0.5 transition-all"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              Tambah Dokumen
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

      {/* FILTER BENTUK, LINGKUP, STATUS */}
      <div className="space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {[{ id: '', nama: 'Semua bentuk' }, ...kategoriList].map((k) => {
            const active = kategoriFilter === String(k.id);
            const n = items.filter(
              (it) =>
                (!k.id || it.kategori_id === k.id) &&
                (!lingkupFilter || String(it.lingkup_id) === lingkupFilter) &&
                (!statusFilter || (statusFilter === 'dicabut') === Boolean(it.dicabut))
            ).length;
            return (
              <button
                key={k.id || 'semua'}
                type="button"
                onClick={() => setKategoriFilter(String(k.id))}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                }`}
              >
                {k.nama}
                <span className={active ? 'text-emerald-100' : 'text-slate-400'}>{n}</span>
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:max-w-xl">
          <select
            value={lingkupFilter}
            onChange={(e) => setLingkupFilter(e.target.value)}
            aria-label="Filter lingkup"
            className="w-full py-2 rounded-xl border-slate-200 bg-white text-sm focus:border-emerald-500 focus:ring-emerald-500"
          >
            <option value="">Semua lingkup</option>
            {kmUnand && <option value={String(kmUnand.id)}>{kmUnand.nama}</option>}
            <optgroup label="Fakultas">
              {fakultasList.map((f) => (
                <option key={f.id} value={String(f.id)}>
                  {f.singkatan ? `${f.singkatan} — ${f.nama}` : f.nama}
                </option>
              ))}
            </optgroup>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter status"
            className="w-full py-2 rounded-xl border-slate-200 bg-white text-sm focus:border-emerald-500 focus:ring-emerald-500"
          >
            <option value="">Semua status</option>
            <option value="berlaku">Berlaku</option>
            <option value="dicabut">Dicabut</option>
          </select>
        </div>
      </div>

      {/* DAFTAR */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <p className="text-sm font-semibold text-slate-700">
            {loading ? 'Memuat...' : `${filteredItems.length} dari ${items.length} dokumen`}
          </p>
          <label className="relative sm:w-72">
            <span className="sr-only">Cari</span>
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-slate-400 pointer-events-none">
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul, nomor, tahun..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
            />
          </label>
        </div>

        {loading ? (
          <div className="p-5 space-y-3 animate-pulse">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 bg-slate-100 rounded-2xl" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 text-center">
            <span className="material-symbols-outlined text-[40px] text-slate-300">
              folder_off
            </span>
            <p className="mt-2 text-sm font-semibold text-slate-600">
              {items.length === 0
                ? 'Belum ada dokumen. Klik "Tambah Dokumen" untuk memulai.'
                : 'Tidak ada dokumen pada filter/pencarian ini.'}
            </p>
          </div>
        ) : (
          <>
            {/* Tabel desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-bold">Judul</th>
                    <th className="px-5 py-3 font-bold">Nomor</th>
                    <th className="px-5 py-3 font-bold">Tahun</th>
                    <th className="px-5 py-3 font-bold">Bentuk</th>
                    <th className="px-5 py-3 font-bold">Lingkup</th>
                    <th className="px-5 py-3 font-bold">Ditambahkan</th>
                    <th className="px-5 py-3 font-bold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4 max-w-sm">
                        <p className="font-semibold text-slate-900 line-clamp-2">
                          {item.dicabut && (
                            <span className="mr-1.5 inline-flex px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold align-middle">
                              DICABUT
                            </span>
                          )}
                          {item.judul}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-slate-600 whitespace-nowrap">
                        {item.nomor_peraturan}
                      </td>
                      <td className="px-5 py-4 text-slate-600">{item.tahun}</td>
                      <td className="px-5 py-4 text-slate-600 whitespace-nowrap">
                        {item.kategori_nama || (
                          <span className="text-amber-700 font-semibold">Belum diisi</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-slate-600 whitespace-nowrap" title={item.lingkup_nama}>
                        {item.lingkup_singkatan || item.lingkup_nama || '-'}
                      </td>
                      <td className="px-5 py-4 text-slate-500 whitespace-nowrap">
                        {formatDate(item.created_at)}
                      </td>
                      <td className="px-5 py-4">
                        <RowActions
                          item={item}
                          onEdit={openEdit}
                          onDelete={setDeleteTarget}
                          onView={setViewing}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Kartu mobile */}
            <ul className="md:hidden divide-y divide-slate-100">
              {filteredItems.map((item) => (
                <li key={item.id} className="p-4 space-y-2">
                  <p className="font-semibold text-slate-900 leading-snug">
                    {item.judul}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.nomor_peraturan} · Tahun {item.tahun}
                    {item.kategori_nama ? ` · ${item.kategori_nama}` : ''}
                    {item.lingkup_singkatan ? ` · ${item.lingkup_singkatan}` : ''}
                    {item.dicabut ? ' · DICABUT' : ''}
                  </p>
                  <RowActions
                    item={item}
                    onEdit={openEdit}
                    onDelete={setDeleteTarget}
                    onView={setViewing}
                    align="start"
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* MODAL FORM */}
      <FormModal
        isOpen={modalOpen}
        title={editing ? 'Ubah Dokumen' : 'Tambah Dokumen'}
        subtitle={
          editing
            ? 'Unggah PDF baru hanya jika ingin mengganti dokumen.'
            : 'Unggah PDF terlebih dahulu, form akan terisi otomatis.'
        }
        icon="gavel"
        formId={FORM_ID}
        saving={saving}
        onClose={closeModal}
      >
        <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="space-y-5">
          {fieldErrors._form && (
            <NotificationBanner type="error" message={fieldErrors._form} />
          )}

          {/* DOKUMEN PDF (di atas agar form dapat terisi otomatis) */}
          <div>
            <FieldLabel htmlFor="uu-file" required={!editing}>
              Dokumen PDF
            </FieldLabel>
            <label
              htmlFor="uu-file"
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`flex items-center gap-3.5 p-4 rounded-2xl border-2 border-dashed cursor-pointer transition-colors ${
                dragActive
                  ? 'border-emerald-500 bg-emerald-50'
                  : fieldErrors.file
                  ? 'border-rose-300 bg-rose-50/40'
                  : 'border-slate-200 bg-slate-50/60 hover:border-emerald-300 hover:bg-emerald-50/40'
              }`}
            >
              <span className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">
                  {parsing ? 'hourglass_top' : 'picture_as_pdf'}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                {file ? (
                  <>
                    <span className="block text-sm font-semibold text-slate-800 truncate">
                      {file.name}
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      {(file.size / 1024 / 1024).toFixed(2)} MB · klik untuk mengganti
                    </span>
                  </>
                ) : (
                  <>
                    <span className="block text-sm font-semibold text-slate-800">
                      Klik atau seret file PDF ke sini
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      Format PDF, maksimal 10 MB
                      {editing ? ' · kosongkan jika tidak mengganti dokumen' : ''}
                    </span>
                  </>
                )}
              </span>
              <input
                id="uu-file"
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
              {editing && !file && (
                <button
                  type="button"
                  onClick={() => setViewing(editing)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  <span className="material-symbols-outlined text-[16px]">visibility</span>
                  Lihat dokumen saat ini
                </button>
              )}
              {file && !parsing && (
                <button
                  type="button"
                  onClick={() => autofillFromPdf(file)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline"
                >
                  <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
                  {editing || autoInfo ? 'Isi ulang form dari PDF ini' : 'Isi form dari PDF ini'}
                </button>
              )}
            </div>
            <FieldError message={fieldErrors.file} />
          </div>

          {parsing && (
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-sm text-sky-900">
              <span className="w-4 h-4 border-2 border-sky-300 border-t-sky-700 rounded-full animate-spin shrink-0" />
              Membaca isi PDF dan mengisi form…
            </div>
          )}
          {!parsing && autoInfo && (
            <NotificationBanner
              type={autoInfo.type}
              title={autoInfo.title}
              message={autoInfo.message}
              onClose={() => setAutoInfo(null)}
            />
          )}

          <fieldset disabled={parsing} className="space-y-5 disabled:opacity-60">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="uu-kategori" required>
                  Bentuk Peraturan
                  <AutoBadge show={autoFilled.has('kategori_id')} />
                </FieldLabel>
                <select
                  id="uu-kategori"
                  name="kategori_id"
                  value={form.kategori_id}
                  onChange={handleChange}
                  className={inputClass(fieldErrors.kategori_id)}
                >
                  <option value="">Pilih bentuk...</option>
                  {kategoriList.map((k) => (
                    <option key={k.id} value={String(k.id)}>
                      {k.nama}
                    </option>
                  ))}
                </select>
                <FieldError message={fieldErrors.kategori_id} />
              </div>
              <div>
                <FieldLabel htmlFor="uu-lingkup" required>
                  Lingkup
                  <AutoBadge show={autoFilled.has('lingkup_id')} />
                </FieldLabel>
                <select
                  id="uu-lingkup"
                  name="lingkup_id"
                  value={form.lingkup_id}
                  onChange={handleChange}
                  className={inputClass(fieldErrors.lingkup_id)}
                >
                  <option value="">Pilih lingkup...</option>
                  {kmUnand && <option value={String(kmUnand.id)}>{kmUnand.nama}</option>}
                  <optgroup label="Fakultas">
                    {fakultasList.map((f) => (
                      <option key={f.id} value={String(f.id)}>
                        {f.singkatan ? `${f.singkatan} — ${f.nama}` : f.nama}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <FieldError message={fieldErrors.lingkup_id} />
              </div>
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200 bg-slate-50/60 cursor-pointer">
              <input
                type="checkbox"
                checked={form.dicabut}
                onChange={(e) => setForm((prev) => ({ ...prev, dicabut: e.target.checked }))}
                className="mt-0.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              <span>
                <span className="block text-sm font-semibold text-slate-800">
                  Sudah dicabut / tidak berlaku
                </span>
                <span className="block text-xs text-slate-500">
                  Dokumen tetap tampil sebagai arsip dengan label &ldquo;Dicabut&rdquo;.
                </span>
              </span>
            </label>

            <div>
              <FieldLabel htmlFor="uu-judul" required>
                Judul
                <AutoBadge show={autoFilled.has('judul')} />
              </FieldLabel>
              <input
                id="uu-judul"
                name="judul"
                value={form.judul}
                onChange={handleChange}
                maxLength={255}
                className={inputClass(fieldErrors.judul)}
                placeholder="Undang-Undang tentang ..."
              />
              <FieldError message={fieldErrors.judul} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="uu-nomor" required>
                  Nomor Peraturan
                  <AutoBadge show={autoFilled.has('nomor_peraturan')} />
                </FieldLabel>
                <input
                  id="uu-nomor"
                  name="nomor_peraturan"
                  value={form.nomor_peraturan}
                  onChange={handleChange}
                  maxLength={120}
                  className={inputClass(fieldErrors.nomor_peraturan)}
                  placeholder="UU No. 01 Tahun 2025"
                />
                <FieldError message={fieldErrors.nomor_peraturan} />
              </div>
              <div>
                <FieldLabel htmlFor="uu-tahun" required>
                  Tahun
                  <AutoBadge show={autoFilled.has('tahun')} />
                </FieldLabel>
                <input
                  id="uu-tahun"
                  name="tahun"
                  type="number"
                  min={1950}
                  max={2100}
                  value={form.tahun}
                  onChange={handleChange}
                  placeholder="2025"
                  className={inputClass(fieldErrors.tahun)}
                />
                <FieldError message={fieldErrors.tahun} />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="uu-deskripsi" required>
                Deskripsi
                <AutoBadge show={autoFilled.has('deskripsi')} />
              </FieldLabel>
              <textarea
                id="uu-deskripsi"
                name="deskripsi"
                rows={5}
                value={form.deskripsi}
                onChange={handleChange}
                className={inputClass(fieldErrors.deskripsi)}
                placeholder="Ringkasan isi produk hukum..."
              />
              <FieldError message={fieldErrors.deskripsi} />
            </div>
          </fieldset>
        </form>
      </FormModal>

      <PdfViewerModal
        isOpen={Boolean(viewing)}
        url={viewing ? resolveMediaUrl(viewing.file_url) : ''}
        title={viewing?.judul}
        subtitle={viewing?.nomor_peraturan}
        onClose={() => setViewing(null)}
      />

      <MasterDataModal
        isOpen={masterModal === 'bentuk'}
        title="Kelola Bentuk Peraturan"
        subtitle="Contoh: UUD, UU, TAP MPM, Keputusan MPM."
        icon="category"
        items={kategoriList}
        sortable
        fields={[
          { key: 'nama', label: 'Nama bentuk', required: true, max: 150, placeholder: 'mis. Peraturan MPM' },
          { key: 'deskripsi', label: 'Keterangan', max: 255, placeholder: 'Opsional' },
        ]}
        describe={(k) => `${k.jumlah} dokumen${k.deskripsi ? ` · ${k.deskripsi}` : ''}`}
        api={{ create: createKategori, update: updateKategori, remove: deleteKategori }}
        addLabel="Tambah Bentuk"
        note="Bentuk yang masih dipakai dokumen tidak dapat dihapus."
        onClose={() => setMasterModal(null)}
        onChanged={loadItems}
      />

      <MasterDataModal
        isOpen={masterModal === 'lingkup'}
        title="Kelola Lingkup / Fakultas"
        subtitle="KM UNAND (tingkat universitas) dan fakultas/negara bagian."
        icon="school"
        items={lingkupList}
        sortable
        fields={[
          { key: 'nama', label: 'Nama', required: true, max: 150, placeholder: 'mis. Fakultas Peternakan' },
          { key: 'singkatan', label: 'Singkatan', max: 30, placeholder: 'mis. FAPET', width: 'half' },
          {
            key: 'jenis',
            label: 'Tingkat',
            type: 'select',
            default: 'fakultas',
            width: 'half',
            options: [
              { value: 'fakultas', label: 'Fakultas' },
              { value: 'universitas', label: 'Universitas' },
            ],
          },
        ]}
        badge={(l) => l.singkatan}
        describe={(l) => `${l.jenis === 'universitas' ? 'Universitas' : 'Fakultas'} · ${l.jumlah} dokumen`}
        api={{ create: createLingkup, update: updateLingkup, remove: deleteLingkup }}
        addLabel="Tambah Lingkup"
        note="Lingkup yang masih dipakai dokumen tidak dapat dihapus."
        onClose={() => setMasterModal(null)}
        onChanged={loadItems}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        itemName={deleteTarget?.judul}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function RowActions({ item, onEdit, onDelete, onView, align = 'end' }) {
  return (
    <div
      className={`flex items-center gap-1.5 ${
        align === 'end' ? 'justify-end' : 'justify-start'
      }`}
    >
      <button
        type="button"
        onClick={() => onView(item)}
        title="Lihat PDF"
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200"
      >
        <span className="material-symbols-outlined text-[16px]">visibility</span>
        PDF
      </button>
      <button
        type="button"
        onClick={() => onEdit(item)}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100"
      >
        <span className="material-symbols-outlined text-[16px]">edit</span>
        Ubah
      </button>
      <button
        type="button"
        onClick={() => onDelete(item)}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100"
      >
        <span className="material-symbols-outlined text-[16px]">delete</span>
        Hapus
      </button>
    </div>
  );
}

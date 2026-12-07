import { useRef, useState } from 'react';
import bgBawaan from '../../pages/public/bg-kepengurusan.jpg';
import { getErrorMessage } from '../../services/api';
import { labelPeriode, updateLatarBagan } from '../../services/kepengurusanService';
import { resolveMediaUrl } from '../../utils/berandaParser';

// Pengaturan foto latar bagan organisasi di halaman Kepengurusan publik,
// per periode (FR-ADM-05, Anggota 2).

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB, selaras dengan backend

export default function LatarBaganCard({ periode, onSaved, onNotify }) {
  const inputRef = useRef(null);
  const [saving, setSaving] = useState(false);

  const customUrl = resolveMediaUrl(periode.latar_bagan_url);

  const simpan = async (file) => {
    setSaving(true);
    try {
      const response = await updateLatarBagan(periode.id, file);
      onNotify({
        type: 'success',
        title: 'Berhasil',
        message: response?.message || 'Foto latar bagan berhasil disimpan.',
      });
      await onSaved();
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'Gagal Menyimpan',
        message: getErrorMessage(err, 'Gagal menyimpan foto latar bagan.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      onNotify({
        type: 'error',
        title: 'Format Tidak Didukung',
        message: 'Pilih file JPG, PNG, atau WebP.',
      });
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      onNotify({
        type: 'error',
        title: 'File Terlalu Besar',
        message: 'Ukuran foto melebihi batas maksimal 5 MB.',
      });
      return;
    }
    simpan(file);
  };

  return (
    <section className="bg-white rounded-3xl border border-slate-200 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] p-5 sm:p-6 flex flex-col sm:flex-row gap-5 sm:items-center">
      <div className="relative w-full sm:w-64 aspect-[16/7] rounded-2xl overflow-hidden bg-emerald-900 shrink-0">
        <img
          src={customUrl || bgBawaan}
          alt={`Latar bagan ${labelPeriode(periode)}`}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#003527]/85 via-[#064e3b]/70 to-[#003527]/85" />
        <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-[11px] font-bold text-white/90 px-3">
          Pratinjau latar bagan
        </span>
      </div>

      <div className="flex-1 min-w-0 space-y-1">
        <h3 className="font-display text-base font-bold text-slate-900">
          Latar Bagan Organisasi
        </h3>
        <p className="text-sm text-slate-500 leading-relaxed">
          Foto bersama pengurus yang tampil di belakang bagan pada halaman Kepengurusan untuk{' '}
          <span className="font-semibold text-slate-700">{labelPeriode(periode)}</span>.{' '}
          {customUrl
            ? 'Saat ini memakai foto unggahan.'
            : 'Saat ini memakai gambar bawaan.'}{' '}
          Disarankan foto lanskap (mis. 1600×700 px), maks. 5 MB.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 shrink-0">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFile}
        />
        <button
          type="button"
          disabled={saving}
          onClick={() => inputRef.current?.click()}
          className="disabled:opacity-50 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#003527] to-emerald-700 text-white text-sm font-semibold shadow-md shadow-emerald-900/20 transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">
            {saving ? 'progress_activity' : 'add_photo_alternate'}
          </span>
          {saving ? 'Menyimpan...' : 'Ganti Foto'}
        </button>
        {customUrl && (
          <button
            type="button"
            disabled={saving}
            onClick={() => simpan(null)}
            className="disabled:opacity-50 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">restart_alt</span>
            Pakai Bawaan
          </button>
        )}
      </div>
    </section>
  );
}

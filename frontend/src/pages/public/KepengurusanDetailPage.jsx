import { Link, useParams } from 'react-router-dom';
import NotificationBanner from '../../components/common/NotificationBanner';
import {
  PengurusGrid,
  UnitCover,
  UnitGrid,
} from '../../components/kepengurusan/KepengurusanCards';
import useStrukturKepengurusan from '../../hooks/useStrukturKepengurusan';
import { labelPeriode } from '../../services/kepengurusanService';
import { deskripsiUnit } from '../../utils/strukturKepengurusan';

// FR-PUB-04 — Detail Unit Kepengurusan (Anggota 2)
// Foto sampul, deskripsi lengkap, pengurus unit, dan kartu sub-unit (komisi/biro).

function jalurUnit(unit) {
  const path = [];
  for (let u = unit; u; u = u.parent) path.unshift(u);
  return path;
}

export default function KepengurusanDetailPage() {
  const { id } = useParams();
  const { nodeById, periodeList, periodeId, periode, pilihPeriode, periodeQuery, loading, error } =
    useStrukturKepengurusan();

  const unit = nodeById.get(Number(id)) || null;
  const linkFor = (u) => `/kepengurusan/${u.id}${periodeQuery}`;
  const backTo = unit?.parent ? linkFor(unit.parent) : `/kepengurusan${periodeQuery}`;

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 animate-pulse space-y-6">
        <div className="h-8 w-64 rounded-xl bg-slate-200" />
        <div className="h-[420px] rounded-3xl bg-slate-100" />
      </div>
    );
  }

  if (!unit) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        {error && <NotificationBanner type="error" message={error} />}
        <span className="material-symbols-outlined text-[48px] text-slate-300">search_off</span>
        <p className="font-semibold text-slate-700">Unit kepengurusan tidak ditemukan.</p>
        <Link
          to={`/kepengurusan${periodeQuery}`}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:underline"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Kembali ke Kepengurusan
        </Link>
      </div>
    );
  }

  const deskripsi = deskripsiUnit(unit);
  const jalur = jalurUnit(unit);
  const judulPengurus = unit.children.length > 0 ? `Pimpinan ${unit.nama}` : `Pengurus ${unit.nama}`;

  return (
    <div className="bg-slate-50/60 min-h-[70vh]">
      {/* HEADER */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#003527] via-[#064e3b] to-emerald-800 text-white">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-emerald-50/80">
            <Link to={`/kepengurusan${periodeQuery}`} className="hover:text-white hover:underline">
              Kepengurusan
            </Link>
            {jalur.slice(0, -1).map((u) => (
              <span key={u.id} className="inline-flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                <Link to={linkFor(u)} className="hover:text-white hover:underline">
                  {u.singkatan?.trim() || u.nama}
                </Link>
              </span>
            ))}
            <span className="inline-flex items-center gap-1 text-white font-semibold">
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              {unit.singkatan?.trim() || unit.nama}
            </span>
          </nav>

          <h1 className="mt-4 font-display text-headline-md sm:text-display-mobile font-extrabold">
            {unit.nama}
          </h1>
          {periode && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {periodeList.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => pilihPeriode(p)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                    p.id === periodeId
                      ? 'bg-white text-primary border-white'
                      : 'bg-white/10 text-white border-white/25 hover:bg-white/20'
                  }`}
                >
                  {labelPeriode(p)}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* KONTEN */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
        <article className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_50px_-24px_rgba(0,53,39,0.35)] p-5 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-6 lg:gap-10">
            <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-slate-100 shadow-[0_14px_34px_-18px_rgba(0,0,0,0.45)]">
              <UnitCover unit={unit} />
            </div>
            <div>
              <p className="text-xs font-bold tracking-[0.18em] uppercase text-emerald-700">
                Tentang {unit.singkatan?.trim() || 'Unit'}
              </p>
              {deskripsi ? (
                <div className="mt-4 space-y-3 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                  {deskripsi.split(/\n\s*\n/).map((para, i) => (
                    <p key={i} className="whitespace-pre-line">
                      {para}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-400 italic">
                  Deskripsi {unit.nama} belum tersedia.
                </p>
              )}
              <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800">
                  <span className="material-symbols-outlined text-[16px]">groups</span>
                  {unit.total} pengurus
                </span>
                {unit.children.length > 0 && (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 text-slate-600">
                    <span className="material-symbols-outlined text-[16px]">account_tree</span>
                    {unit.children.length} sub-unit
                  </span>
                )}
              </div>
            </div>
          </div>

          {unit.members.length > 0 && (
            <>
              <hr className="my-8 sm:my-10 border-slate-100" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 text-center mb-6 sm:mb-8">
                {judulPengurus}
              </h2>
              <PengurusGrid members={unit.members} />
            </>
          )}

          {unit.members.length === 0 && unit.children.length === 0 && (
            <>
              <hr className="my-8 border-slate-100" />
              <p className="text-center text-sm text-slate-400">
                Data pengurus {unit.nama} {periode ? `untuk ${labelPeriode(periode)} ` : ''}belum
                tersedia.
              </p>
            </>
          )}
        </article>

        {unit.children.length > 0 && (
          <section>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 text-center mb-6 sm:mb-8">
              Bagian dari {unit.singkatan?.trim() || unit.nama}
            </h2>
            <UnitGrid units={unit.children} linkFor={linkFor} />
          </section>
        )}

        <div className="text-center">
          <Link
            to={backTo}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white border border-slate-200 text-sm font-bold text-emerald-800 hover:bg-emerald-50"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            Kembali ke {unit.parent ? unit.parent.singkatan?.trim() || unit.parent.nama : 'Kepengurusan'}
          </Link>
        </div>
      </div>
    </div>
  );
}

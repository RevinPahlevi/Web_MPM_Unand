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
      <div className="bg-[#071A12] min-h-[75vh]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-28 pb-12 animate-pulse space-y-6">
          <div className="h-8 w-64 rounded-xl bg-white/10" />
          <div className="h-[420px] rounded-3xl bg-[#0E2B1E] border border-[#1E4D37]" />
        </div>
      </div>
    );
  }

  if (!unit) {
    return (
      <div className="bg-[#071A12] min-h-[75vh] pt-32 pb-16 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto bg-[#0E2B1E]/85 border border-[#1E4D37] rounded-2xl p-10 text-center space-y-4">
          {error && <NotificationBanner dark type="error" message={error} />}
          <span className="material-symbols-outlined text-[48px] text-[#F5A623]">search_off</span>
          <p className="font-semibold text-white">Unit kepengurusan tidak ditemukan.</p>
          <Link
            to={`/kepengurusan${periodeQuery}`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#F5A623] hover:text-[#FFB400] hover:underline"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            Kembali ke Kepengurusan
          </Link>
        </div>
      </div>
    );
  }

  const deskripsi = deskripsiUnit(unit);
  const jalur = jalurUnit(unit);
  const judulPengurus = unit.children.length > 0 ? `Pimpinan ${unit.nama}` : `Pengurus ${unit.nama}`;

  return (
    <div className="bg-[#071A12] text-white min-h-[75vh]">
      {/* HEADER */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#0E3A26] via-[#0B2419] to-[#071A12] border-b border-[#1E4D37]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-dot-grid-dark opacity-45 pointer-events-none"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-10 sm:pt-32 sm:pb-12">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-[#D1FAE5]/80">
            <Link to={`/kepengurusan${periodeQuery}`} className="hover:text-[#F5A623] transition-colors">
              Kepengurusan
            </Link>
            {jalur.slice(0, -1).map((u) => (
              <span key={u.id} className="inline-flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px] opacity-60">chevron_right</span>
                <Link to={linkFor(u)} className="hover:text-[#F5A623] transition-colors">
                  {u.singkatan?.trim() || u.nama}
                </Link>
              </span>
            ))}
            <span className="inline-flex items-center gap-1 text-[#F5A623] font-semibold">
              <span className="material-symbols-outlined text-[14px] opacity-60">chevron_right</span>
              {unit.singkatan?.trim() || unit.nama}
            </span>
          </nav>

          <h1 className="mt-4 font-display text-2xl sm:text-4xl font-extrabold text-white">
            {unit.nama}
          </h1>
          <div className="mt-3 h-[3px] w-12 rounded-full bg-gradient-to-r from-[#F5A623] to-[#34D399]" />

          {periode && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {periodeList.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => pilihPeriode(p)}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold border transition-colors ${
                    p.id === periodeId
                      ? 'bg-[#F5A623] text-[#061A11] border-[#F5A623]'
                      : 'bg-[#0E2B1E]/80 text-[#D1FAE5] border-[#1E4D37] hover:border-[#F5A623]/60 hover:text-[#F5A623]'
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
        <article className="bg-[#0E2B1E]/85 backdrop-blur-md rounded-3xl border border-[#1E4D37] shadow-2xl shadow-black/35 p-5 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-6 lg:gap-10">
            <div className="flex items-center justify-center">
              <div className="w-full max-w-[22rem] aspect-square rounded-full overflow-hidden bg-[#071A12] ring-4 ring-[#F5A623]/30 ring-offset-4 ring-offset-[#0E2B1E] shadow-2xl shadow-black/40">
                <UnitCover unit={unit} contain />
              </div>
            </div>
            <div>
              <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#34D399]">
                Tentang {unit.singkatan?.trim() || 'Unit'}
              </p>
              {deskripsi ? (
                <div className="mt-4 space-y-3 text-sm sm:text-[15px] text-[#D1FAE5]/90 leading-relaxed">
                  {deskripsi.split(/\n\s*\n/).map((para, i) => (
                    <p key={i} className="whitespace-pre-line">
                      {para}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-[#CBD5E1]/60 italic">
                  Deskripsi {unit.nama} belum tersedia.
                </p>
              )}
              <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F5A623]/15 border border-[#F5A623]/30 text-[#F5A623]">
                  <span className="material-symbols-outlined text-[16px]">groups</span>
                  {unit.total} pengurus
                </span>
                {unit.children.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-[#34D399]">
                    <span className="material-symbols-outlined text-[16px]">account_tree</span>
                    {unit.children.length} sub-unit
                  </span>
                )}
              </div>
            </div>
          </div>

          {unit.members.length > 0 && (
            <>
              <hr className="my-8 sm:my-10 border-[#1E4D37]" />
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white text-center mb-6 sm:mb-8">
                {judulPengurus}
              </h2>
              <PengurusGrid members={unit.members} />
            </>
          )}

          {unit.members.length === 0 && unit.children.length === 0 && (
            <>
              <hr className="my-8 border-[#1E4D37]" />
              <p className="text-center text-sm text-[#CBD5E1]/70">
                Data pengurus {unit.nama} {periode ? `untuk ${labelPeriode(periode)} ` : ''}belum
                tersedia.
              </p>
            </>
          )}
        </article>

        {unit.children.length > 0 && (
          <section>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white text-center mb-6 sm:mb-8">
              Bagian dari <span className="text-[#F5A623]">{unit.singkatan?.trim() || unit.nama}</span>
            </h2>
            <UnitGrid units={unit.children} linkFor={linkFor} />
          </section>
        )}

        <div className="text-center">
          <Link
            to={backTo}
            className="inline-flex items-center gap-1.5 px-6 py-3 rounded-xl bg-[#0E2B1E] hover:bg-[#145335] border border-[#1E4D37] hover:border-[#F5A623]/60 text-sm font-bold text-[#D1FAE5] hover:text-[#F5A623] transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            Kembali ke {unit.parent ? unit.parent.singkatan?.trim() || unit.parent.nama : 'Kepengurusan'}
          </Link>
        </div>
      </div>
    </div>
  );
}

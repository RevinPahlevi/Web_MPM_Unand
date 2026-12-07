import NotificationBanner from '../../components/common/NotificationBanner';
import BaganOrganisasi from '../../components/kepengurusan/BaganOrganisasi';
import {
  PengurusGrid,
  PeriodeChips,
  UnitCard,
  UnitGrid,
} from '../../components/kepengurusan/KepengurusanCards';
import useStrukturKepengurusan from '../../hooks/useStrukturKepengurusan';
import { labelPeriode } from '../../services/kepengurusanService';
import { resolveMediaUrl } from '../../utils/berandaParser';

// FR-PUB-04 — Halaman Kepengurusan (Anggota 2)
// Unit tampil sebagai kartu berjenjang (puncak di atas, lembaga di bawahnya).
// Klik kartu membuka halaman detail unit: deskripsi lengkap, pengurus, dan sub-unit.

export default function KepengurusanPage() {
  const {
    roots,
    tanpaUnit,
    list,
    periodeList,
    periodeId,
    periode,
    pilihPeriode,
    periodeQuery,
    loading,
    error,
  } = useStrukturKepengurusan();

  const linkFor = (unit) => `/kepengurusan/${unit.id}${periodeQuery}`;

  return (
    <div className="bg-[#071A12] text-white min-h-[75vh]">
      <section className="relative overflow-hidden bg-gradient-to-b from-[#0E3A26] via-[#0B2419] to-[#071A12] border-b border-[#1E4D37]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-dot-grid-dark opacity-50 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -left-24 -bottom-24 w-80 h-80 rounded-full bg-[#F5A623]/12 blur-3xl pointer-events-none"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-12 sm:pt-36 sm:pb-16">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-[0.14em] bg-emerald-400/10 border border-emerald-400/25 text-[#34D399]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F5A623]" />
            Struktur Lembaga
          </span>
          <h1 className="mt-4 font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Struktur <span className="text-[#F5A623]">Kepengurusan</span>
          </h1>
          <div className="mt-4 h-[3px] w-12 rounded-full bg-gradient-to-r from-[#F5A623] to-[#34D399]" />
          <p className="mt-4 max-w-2xl text-sm sm:text-base text-[#D1FAE5]/90 leading-relaxed">
            Susunan pimpinan, alat kelengkapan, dan pengurus Majelis Permusyawaratan Mahasiswa KM
            Universitas Andalas dari periode ke periode.
          </p>
          <PeriodeChips periodeList={periodeList} periodeId={periodeId} onSelect={pilihPeriode} />
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
        {error && <NotificationBanner dark type="error" message={error} />}

        {periode && !periode.aktif && (
          <NotificationBanner
            dark
            type="info"
            title={`Arsip ${labelPeriode(periode)}`}
            message={`Anda sedang melihat susunan kepengurusan ${labelPeriode(periode)}${
              periode.tahun_selesai && periode.tahun_selesai !== periode.tahun_mulai
                ? ` (${periode.tahun_mulai}–${periode.tahun_selesai})`
                : ''
            }. Pilih periode aktif untuk melihat pengurus saat ini.`}
          />
        )}

        {loading ? (
          <div className="space-y-10 animate-pulse">
            <div className="h-72 rounded-3xl bg-[#0E2B1E] border border-[#1E4D37]" />
            <div className="mx-auto max-w-md h-96 rounded-2xl bg-[#0E2B1E] border border-[#1E4D37]" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-96 rounded-2xl bg-[#0E2B1E] border border-[#1E4D37]" />
              ))}
            </div>
          </div>
        ) : !error && list.length === 0 && roots.length === 0 ? (
          <div className="bg-[#0E2B1E]/60 rounded-2xl border border-dashed border-[#1E4D37] p-10 text-center">
            <span className="material-symbols-outlined text-[40px] text-[#34D399]/60">group_off</span>
            <p className="mt-2 font-semibold text-white">
              Data kepengurusan {periode ? labelPeriode(periode) : ''} belum tersedia.
            </p>
          </div>
        ) : (
          <>
            {roots.map((root) => (
              <section key={root.id} className="space-y-12">
                <BaganOrganisasi
                  root={root}
                  linkFor={linkFor}
                  latarUrl={resolveMediaUrl(periode?.latar_bagan_url)}
                />
                <div>
                  <div className="mx-auto w-full max-w-md">
                    <UnitCard unit={root} to={linkFor(root)} />
                  </div>

                  {root.children.length > 0 && (
                    <>
                      {/* Garis penghubung puncak -> lembaga */}
                      <div aria-hidden="true" className="flex justify-center">
                        <span className="block w-px h-10 bg-gradient-to-b from-[#F5A623]/70 to-[#1E4D37]" />
                      </div>
                      <UnitGrid units={root.children} linkFor={linkFor} />
                    </>
                  )}
                </div>
              </section>
            ))}

            {tanpaUnit.length > 0 && (
              <section>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white text-center mb-6">
                  Pengurus <span className="text-[#F5A623]">Lainnya</span>
                </h2>
                <PengurusGrid members={tanpaUnit} />
              </section>
            )}

            <p className="text-center text-xs text-[#CBD5E1]/70">
              Klik salah satu kartu untuk melihat deskripsi dan daftar pengurusnya.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

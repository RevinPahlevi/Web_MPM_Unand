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
    <div className="bg-slate-50/60 min-h-[70vh]">
      <section className="relative overflow-hidden bg-gradient-to-br from-[#003527] via-[#064e3b] to-emerald-800 text-white">
        <div
          aria-hidden="true"
          className="absolute -left-24 -bottom-24 w-80 h-80 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/10 border border-white/20">
            <span className="material-symbols-outlined text-[14px]">groups</span>
            Struktur Lembaga
          </span>
          <h1 className="mt-3 font-display text-display-mobile sm:text-display">Kepengurusan</h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-emerald-50/85 leading-relaxed">
            Susunan pimpinan, alat kelengkapan, dan pengurus Majelis Permusyawaratan Mahasiswa KM
            Universitas Andalas dari periode ke periode.
          </p>
          <PeriodeChips periodeList={periodeList} periodeId={periodeId} onSelect={pilihPeriode} />
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
        {error && <NotificationBanner type="error" message={error} />}

        {periode && !periode.aktif && (
          <NotificationBanner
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
            <div className="h-72 rounded-3xl bg-emerald-100" />
            <div className="mx-auto max-w-md h-96 rounded-2xl bg-slate-200/70" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-96 rounded-2xl bg-slate-200/60" />
              ))}
            </div>
          </div>
        ) : !error && list.length === 0 && roots.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center">
            <span className="material-symbols-outlined text-[40px] text-slate-300">group_off</span>
            <p className="mt-2 font-semibold text-slate-700">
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
                        <span className="block w-px h-10 bg-gradient-to-b from-emerald-600/70 to-emerald-600/10" />
                      </div>
                      <UnitGrid units={root.children} linkFor={linkFor} />
                    </>
                  )}
                </div>
              </section>
            ))}

            {tanpaUnit.length > 0 && (
              <section>
                <h2 className="font-display text-title-lg text-primary text-center mb-6">
                  Pengurus Lainnya
                </h2>
                <PengurusGrid members={tanpaUnit} />
              </section>
            )}

            <p className="text-center text-xs text-slate-400">
              Klik salah satu kartu untuk melihat deskripsi dan daftar pengurusnya.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

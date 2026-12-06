import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import NotificationBanner from '../../components/common/NotificationBanner';
import { getErrorMessage } from '../../services/api';
import {
  getPublicKepengurusan,
  getPublicPeriode,
  getPublicUnits,
  labelPeriode,
} from '../../services/kepengurusanService';
import { resolveMediaUrl } from '../../utils/berandaParser';
import { labelSingkat, susunStruktur } from '../../utils/strukturKepengurusan';

// FR-PUB-04 — Halaman Kepengurusan (Anggota 2)
// Bagan & daftar dibangun dari unit yang dikelola admin (tabel unit_kepengurusan).

const anchorId = (unit) => `unit-${unit.id}`;

function scrollToUnit(unit) {
  document
    .getElementById(anchorId(unit))
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function getInitials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

/* ---------------- BAGAN ORGANISASI ---------------- */

function ChartNode({ unit, variant = 'branch' }) {
  const styles = {
    root: 'px-6 py-4 text-base sm:text-lg font-extrabold',
    branch: 'px-4 py-3 text-sm sm:text-base font-bold',
    leaf: 'px-2 py-2.5 text-xs sm:text-[13px] font-bold',
  };
  return (
    <button
      type="button"
      onClick={() => scrollToUnit(unit)}
      title={unit.nama}
      className={`w-full bg-white rounded-xl border border-emerald-100 shadow-[0_6px_18px_-8px_rgba(0,53,39,0.35)] text-primary leading-tight break-words hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-[0_10px_24px_-8px_rgba(0,53,39,0.45)] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${styles[variant]}`}
    >
      {variant === 'leaf' ? labelSingkat(unit) : unit.nama}
    </button>
  );
}

const Line = ({ className = '' }) => (
  <div aria-hidden="true" className={`bg-white/80 ${className}`} />
);

function BaganCabang({ node }) {
  const children = node.children;
  return (
    <div className="flex flex-col items-center min-w-0">
      <div className="w-40 sm:w-44 max-w-full">
        <ChartNode unit={node} />
      </div>
      {children.length > 0 && (
        <>
          <Line className="h-4 w-px" />
          {children.length > 1 && (
            <div
              aria-hidden="true"
              className="h-px bg-white/80"
              style={{ width: `${(100 * (children.length - 1)) / children.length}%` }}
            />
          )}
          <div
            className="grid w-full gap-2"
            style={{ gridTemplateColumns: `repeat(${children.length}, minmax(0, 1fr))` }}
          >
            {children.map((c) => (
              <div key={c.id} className="flex flex-col items-center min-w-0">
                <Line className="h-4 w-px" />
                <ChartNode unit={c} variant="leaf" />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function BaganOrganisasi({ root }) {
  const branches = root.children;
  const cols = Math.min(Math.max(branches.length, 1), 3);
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-emerald-800 p-5 sm:p-8 shadow-[0_20px_50px_-20px_rgba(0,53,39,0.6)]">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_20%_20%,white,transparent_40%),radial-gradient(circle_at_80%_80%,white,transparent_35%)] pointer-events-none"
      />
      <div className="relative">
        <p className="text-center text-xs sm:text-sm font-semibold tracking-[0.25em] text-emerald-50/90 uppercase">
          Part of
        </p>
        <h2 className="text-center font-display text-xl sm:text-3xl font-extrabold text-white mb-6 sm:mb-8">
          {root.nama}
        </h2>

        <div className="flex justify-center">
          <div className="w-44 sm:w-52">
            <ChartNode unit={root} variant="root" />
          </div>
        </div>

        {branches.length > 0 && (
          <>
            {/* Penghubung desktop */}
            <div aria-hidden="true" className="hidden md:block">
              <Line className="mx-auto h-6 w-px" />
              {cols > 1 && (
                <div
                  className="h-px bg-white/80 mx-auto"
                  style={{ width: `${(100 * (cols - 1)) / cols}%` }}
                />
              )}
              <div
                className="grid"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
              >
                {branches.slice(0, cols).map((b) => (
                  <Line key={b.id} className="mx-auto h-6 w-px" />
                ))}
              </div>
            </div>
            <Line className="md:hidden mx-auto h-5 w-px" />

            <div
              className="grid grid-cols-1 gap-6 md:gap-4 md:[grid-template-columns:var(--cols)]"
              style={{ '--cols': `repeat(${cols}, minmax(0, 1fr))` }}
            >
              {branches.map((b) => (
                <BaganCabang key={b.id} node={b} />
              ))}
            </div>
          </>
        )}

        <p className="mt-6 text-center text-[11px] text-emerald-50/80">
          Klik salah satu kotak untuk melihat daftar pengurusnya.
        </p>
      </div>
    </div>
  );
}

/* ---------------- DAFTAR PENGURUS ---------------- */

function PengurusCard({ pengurus }) {
  const fotoUrl = resolveMediaUrl(pengurus.foto_url);

  return (
    <article className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-[0_6px_24px_-12px_rgba(0,53,39,0.08)] hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-12px_rgba(0,53,39,0.18)] transition-all">
      <div className="aspect-[4/5] bg-gradient-to-br from-emerald-50 to-emerald-100/70 flex items-center justify-center">
        {fotoUrl ? (
          <img
            src={fotoUrl}
            alt={`Foto ${pengurus.nama_lengkap}`}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="font-display text-3xl font-extrabold text-emerald-800/60">
            {getInitials(pengurus.nama_lengkap)}
          </span>
        )}
      </div>
      <div className="p-3 sm:p-4 text-center">
        <h4 className="font-display text-sm sm:text-base font-bold text-slate-900 leading-snug break-words">
          {pengurus.nama_lengkap}
        </h4>
        <p className="mt-1 text-xs sm:text-sm font-semibold text-emerald-700 break-words">
          {pengurus.jabatan}
        </p>
      </div>
    </article>
  );
}

function MemberGroup({ id, title, members, big = false }) {
  if (members.length === 0) return null;
  return (
    <section id={id} className="scroll-mt-28">
      <div className="flex items-center gap-3 mb-4">
        <span className={`rounded-full bg-emerald-600 ${big ? 'w-1.5 h-8' : 'w-1 h-6'}`} />
        <h3
          className={`font-display text-primary ${
            big ? 'text-headline-sm sm:text-headline-md' : 'text-title-lg'
          }`}
        >
          {title}
        </h3>
        <span className="text-xs font-semibold text-slate-400">
          {members.length} orang
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
        {members.map((p) => (
          <PengurusCard key={p.id} pengurus={p} />
        ))}
      </div>
    </section>
  );
}

function LembagaCard({ node }) {
  return (
    <div
      id={anchorId(node)}
      className="scroll-mt-28 bg-white/70 rounded-3xl border border-slate-200/80 p-5 sm:p-8 space-y-10"
    >
      <div className="border-b border-slate-100 pb-4">
        <h2 className="font-display text-headline-sm sm:text-headline-md text-primary">
          {node.nama}
        </h2>
        {node.keterangan && (
          <p className="mt-1 text-sm text-slate-500">{node.keterangan}</p>
        )}
      </div>
      {node.total === 0 ? (
        <p className="text-sm text-slate-400">Data pengurus {node.nama} belum tersedia.</p>
      ) : (
        <>
          <MemberGroup
            title={node.children.length > 0 ? `Pimpinan ${node.nama}` : node.nama}
            members={node.members}
          />
          {node.children.map((c) => (
            <div key={c.id} id={anchorId(c)} className="scroll-mt-28 space-y-8">
              <MemberGroup title={c.nama} members={c.members} />
              {c.children.map((g) => (
                <MemberGroup key={g.id} id={anchorId(g)} title={g.nama} members={g.members} />
              ))}
            </div>
          ))}
        </>
      )}
    </div>
  );
}

export default function KepengurusanPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [units, setUnits] = useState([]);
  const [periodeList, setPeriodeList] = useState([]);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Periode terpilih: ?periode=id, atau periode aktif / terbaru
  const periodeAktif = periodeList.find((p) => p.aktif) || periodeList[0] || null;
  const periodeId = Number(searchParams.get('periode')) || periodeAktif?.id || null;
  const periode = periodeList.find((p) => p.id === periodeId) || null;

  useEffect(() => {
    Promise.all([getPublicUnits(), getPublicPeriode()])
      .then(([unitData, periodeData]) => {
        setUnits(unitData);
        setPeriodeList(periodeData);
        if (periodeData.length === 0) setLoading(false);
      })
      .catch((err) => {
        setError(getErrorMessage(err, 'Gagal memuat data kepengurusan.'));
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!periodeId) return undefined;
    let cancelled = false;
    setLoading(true);
    getPublicKepengurusan(periodeId)
      .then((data) => {
        if (!cancelled) setList(data);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Gagal memuat data kepengurusan.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [periodeId]);

  const { roots, tanpaUnit } = useMemo(() => susunStruktur(units, list), [units, list]);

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
          <h1 className="mt-3 font-display text-display-mobile sm:text-display">
            Kepengurusan
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-emerald-50/85 leading-relaxed">
            Susunan pimpinan, alat kelengkapan, dan pengurus Majelis
            Permusyawaratan Mahasiswa KM Universitas Andalas dari periode ke periode.
          </p>

          {periodeList.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-emerald-100/80 mr-1">Periode:</span>
              {periodeList.map((p) => {
                const active = p.id === periodeId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      setSearchParams(p.id === periodeAktif?.id ? {} : { periode: String(p.id) })
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                      active
                        ? 'bg-white text-primary border-white'
                        : 'bg-white/10 text-white border-white/25 hover:bg-white/20'
                    }`}
                  >
                    {p.nama}
                    {p.aktif && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[9px] uppercase tracking-wide ${
                          active ? 'bg-emerald-100 text-emerald-800' : 'bg-emerald-400/30 text-white'
                        }`}
                      >
                        Aktif
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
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
          <div className="space-y-8 animate-pulse">
            <div className="h-72 rounded-3xl bg-emerald-100" />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="aspect-[4/5] rounded-2xl bg-slate-100" />
              ))}
            </div>
          </div>
        ) : !error && list.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center">
            <span className="material-symbols-outlined text-[40px] text-slate-300">
              group_off
            </span>
            <p className="mt-2 font-semibold text-slate-700">
              Data kepengurusan {periode ? labelPeriode(periode) : ''} belum tersedia.
            </p>
          </div>
        ) : (
          <>
            {roots.map((root) => (
              <div key={root.id} className="space-y-12">
                <BaganOrganisasi root={root} />
                <MemberGroup
                  id={anchorId(root)}
                  title={`Pimpinan ${root.nama}`}
                  members={root.members}
                  big
                />
                {root.children.map((c) => (
                  <LembagaCard key={c.id} node={c} />
                ))}
              </div>
            ))}

            <MemberGroup title="Pengurus Lainnya" members={tanpaUnit} />
          </>
        )}
      </div>
    </div>
  );
}

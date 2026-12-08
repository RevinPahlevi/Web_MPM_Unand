import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveMediaUrl } from '../../utils/berandaParser';
import {
  deskripsiUnit,
  getInitials,
  isPucukPimpinan,
} from '../../utils/strukturKepengurusan';

// Komponen tampilan kepengurusan publik (FR-PUB-04, Anggota 2).

export function UnitCover({ unit, className = '', contain = false }) {
  const fotoUrl = resolveMediaUrl(unit.foto_url);
  if (fotoUrl && contain) {
    // Tampilkan foto utuh; ruang kosong diisi versi blur dari foto yang sama.
    return (
      <div className={`relative w-full h-full overflow-hidden ${className}`}>
        <img
          src={fotoUrl}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-60"
        />
        <img
          src={fotoUrl}
          alt={`Foto ${unit.nama}`}
          loading="lazy"
          className="relative w-full h-full object-contain"
        />
      </div>
    );
  }
  if (fotoUrl) {
    return (
      <img
        src={fotoUrl}
        alt={`Foto ${unit.nama}`}
        loading="lazy"
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }
  return (
    <div
      className={`w-full h-full flex items-center justify-center bg-gradient-to-br from-[#145335] via-[#0E3A26] to-[#071A12] ${className}`}
    >
      <span className="font-display text-3xl sm:text-4xl font-extrabold text-[#F5A623] tracking-tight px-4 text-center">
        {unit.singkatan?.trim() || getInitials(unit.nama)}
      </span>
    </div>
  );
}

/** Kartu unit: foto, nama, potongan deskripsi, dan tautan "Selengkapnya". */
export function UnitCard({ unit, to }) {
  const deskripsi = deskripsiUnit(unit);
  return (
    <Link
      to={to}
      className="group flex flex-col h-full bg-[#0E2B1E]/85 backdrop-blur-md rounded-2xl border border-[#1E4D37] overflow-hidden shadow-xl shadow-black/25 hover:-translate-y-1.5 hover:border-[#F5A623]/60 hover:shadow-2xl hover:shadow-black/35 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623]"
    >
      <div className="pt-7 sm:pt-8 flex justify-center">
        <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-full overflow-hidden ring-4 ring-[#F5A623]/25 bg-[#071A12] shadow-xl shadow-black/35 shrink-0">
          <UnitCover
            unit={unit}
            className="group-hover:scale-[1.05] transition-transform duration-500"
          />
        </div>
      </div>
      <div className="flex flex-col flex-1 items-center text-center p-5 sm:p-6">
        <h3 className="font-display text-lg font-bold text-white group-hover:text-[#F5A623] transition-colors leading-snug">
          {unit.nama}
        </h3>
        {deskripsi ? (
          <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed line-clamp-3">{deskripsi}</p>
        ) : (
          <p className="mt-2 text-sm text-[#CBD5E1]/60 italic">
            {unit.total > 0 ? `${unit.total} pengurus` : 'Deskripsi belum tersedia.'}
          </p>
        )}
        <span className="mt-auto pt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#34D399] group-hover:text-[#F5A623] transition-colors">
          Selengkapnya
          <span className="material-symbols-outlined text-[18px] transition-transform group-hover:translate-x-1">
            arrow_forward
          </span>
        </span>
      </div>
    </Link>
  );
}

/** Kartu pengurus: foto bulat, nama, dan jabatan. */
export function PengurusCard({ pengurus }) {
  const fotoUrl = resolveMediaUrl(pengurus.foto_url);
  return (
    <article className="h-full bg-[#0E2B1E]/85 backdrop-blur-md rounded-2xl border border-[#1E4D37] px-4 py-6 flex flex-col items-center text-center hover:-translate-y-1 hover:border-[#F5A623]/60 hover:shadow-xl hover:shadow-black/30 transition-all duration-300">
      <div className="w-24 h-24 rounded-full overflow-hidden ring-2 ring-[#F5A623]/35 bg-gradient-to-br from-[#145335] to-[#071A12] flex items-center justify-center shrink-0">
        {fotoUrl ? (
          <img
            src={fotoUrl}
            alt={`Foto ${pengurus.nama_lengkap}`}
            loading="lazy"
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <span className="font-display text-2xl font-extrabold text-[#F5A623]">
            {getInitials(pengurus.nama_lengkap)}
          </span>
        )}
      </div>
      <h4 className="mt-4 font-display text-sm sm:text-base font-bold text-white leading-snug break-words">
        {pengurus.nama_lengkap}
      </h4>
      <p className="mt-1 text-xs sm:text-sm font-semibold text-[#F5A623] break-words">
        {pengurus.jabatan}
      </p>
    </article>
  );
}

const LEBAR_KARTU =
  'w-[calc((100%-1rem)/2)] sm:w-[calc((100%-2.5rem)/3)] lg:w-[calc((100%-5rem)/5)]';

function BarisPengurus({ members }) {
  // flex-wrap + justify-center: baris yang tidak penuh tetap rata tengah
  return (
    <div className="flex flex-wrap justify-center gap-4 sm:gap-5">
      {members.map((p) => (
        <div key={p.id} className={LEBAR_KARTU}>
          <PengurusCard pengurus={p} />
        </div>
      ))}
    </div>
  );
}

/** Ketua/Kepala di baris sendiri (tengah atas), pengurus lain di bawahnya. */
export function PengurusGrid({ members }) {
  const pucuk = members.filter((p) => isPucukPimpinan(p.jabatan));
  const lainnya = members.filter((p) => !isPucukPimpinan(p.jabatan));
  if (pucuk.length === 0 || lainnya.length === 0) return <BarisPengurus members={members} />;
  return (
    <div className="space-y-4 sm:space-y-5">
      <BarisPengurus members={pucuk} />
      <BarisPengurus members={lainnya} />
    </div>
  );
}

/** Grid kartu unit dengan jumlah kolom menyesuaikan banyaknya unit. */
export function UnitGrid({ units, linkFor }) {
  const lg =
    units.length >= 4 ? 'lg:grid-cols-4' : units.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2';
  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-2 ${lg} gap-5 sm:gap-6 ${
        units.length < 3 ? 'max-w-4xl mx-auto' : ''
      }`}
    >
      {units.map((u) => (
        <UnitCard key={u.id} unit={u} to={linkFor(u)} />
      ))}
    </div>
  );
}

function BadgeAktif({ dark = false }) {
  return (
    <span
      className={`px-1.5 py-0.5 rounded-full text-[9px] uppercase tracking-wide ${
        dark ? 'bg-[#061A11]/15 text-[#061A11]' : 'bg-emerald-400/20 text-[#34D399]'
      }`}
    >
      Aktif
    </span>
  );
}

export function PeriodeChips({ periodeList, periodeId, onSelect }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (periodeList.length === 0) return null;
  const selected = periodeList.find((p) => p.id === periodeId) || periodeList[0];

  return (
    <div className="mt-6 flex items-center gap-2">
      <span className="text-xs font-semibold text-[#D1FAE5]/80 mr-1">Periode:</span>
      <div ref={ref} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="listbox"
          aria-expanded={open}
          className="inline-flex items-center gap-2 pl-3.5 pr-2.5 py-1.5 rounded-full text-xs font-bold border bg-[#F5A623] text-[#061A11] border-[#F5A623] hover:brightness-105 transition"
        >
          {selected.nama}
          {selected.aktif && <BadgeAktif dark />}
          <svg
            className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.39a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z"
              clipRule="evenodd"
            />
          </svg>
        </button>

        {open && (
          <ul
            role="listbox"
            className="absolute left-0 z-30 mt-2 min-w-full w-max max-h-64 overflow-auto rounded-xl border border-[#1E4D37] bg-[#0E2B1E] p-1 shadow-xl"
          >
            {periodeList.map((p) => {
              const active = p.id === selected.id;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onSelect(p);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-xs font-bold text-left transition-colors ${
                      active
                        ? 'bg-[#F5A623]/15 text-[#F5A623]'
                        : 'text-[#D1FAE5] hover:bg-[#1E4D37]/60 hover:text-[#F5A623]'
                    }`}
                  >
                    {p.nama}
                    {p.aktif && <BadgeAktif />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

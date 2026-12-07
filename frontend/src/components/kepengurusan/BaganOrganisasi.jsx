import { Link } from 'react-router-dom';
import bgKepengurusan from '../../pages/public/bg-kepengurusan.jpg';
import { labelSingkat } from '../../utils/strukturKepengurusan';

// Bagan organisasi "Part of MPM KM UNAND" (FR-PUB-04, Anggota 2).
// Setiap kotak menuju halaman detail unit.

function ChartNode({ unit, variant = 'branch', linkFor }) {
  const styles = {
    root: 'px-6 py-4 text-base sm:text-lg font-extrabold bg-[#F5A623] text-[#061A11] border-[#F5A623] shadow-lg shadow-[#F5A623]/25 hover:bg-[#FFB400]',
    branch:
      'px-4 py-3 text-sm sm:text-base font-bold bg-[#0E2B1E]/95 text-white border-[#1E4D37] hover:border-[#F5A623]/70 hover:text-[#F5A623]',
    leaf: 'px-2 py-2.5 text-xs sm:text-[13px] font-bold bg-[#071A12]/90 text-[#D1FAE5] border-[#1E4D37] hover:border-[#F5A623]/70 hover:text-[#F5A623]',
  };
  return (
    <Link
      to={linkFor(unit)}
      title={unit.nama}
      className={`w-full rounded-xl border backdrop-blur-md shadow-lg shadow-black/30 block text-center leading-tight break-words hover:-translate-y-0.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623] ${styles[variant]}`}
    >
      {variant === 'leaf' ? labelSingkat(unit) : unit.nama}
    </Link>
  );
}

const Line = ({ className = '' }) => (
  <div aria-hidden="true" className={`bg-[#F5A623]/55 ${className}`} />
);

function BaganCabang({ node, linkFor }) {
  const children = node.children;
  return (
    <div className="flex flex-col items-center min-w-0">
      <div className="w-40 sm:w-44 max-w-full">
        <ChartNode unit={node} linkFor={linkFor} />
      </div>
      {children.length > 0 && (
        <>
          <Line className="h-4 w-px" />
          {children.length > 1 && (
            <div
              aria-hidden="true"
              className="h-px bg-[#F5A623]/55"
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
                <ChartNode unit={c} variant="leaf" linkFor={linkFor} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** @param {string} [latarUrl] foto latar dari admin (per periode); kosong = gambar bawaan */
export default function BaganOrganisasi({ root, linkFor, latarUrl }) {
  const branches = root.children;
  const cols = Math.min(Math.max(branches.length, 1), 3);
  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#0B2419] border border-[#1E4D37] p-5 sm:p-8 shadow-2xl shadow-black/40">
      {/* Foto bersama pengurus sebagai latar, ditutup lapisan hijau gelap agar bagan terbaca */}
      <img
        src={latarUrl || bgKepengurusan}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#071A12]/90 via-[#0E3A26]/75 to-[#071A12]/92 pointer-events-none"
      />
      <div className="relative">
        <h2 className="mx-auto max-w-3xl text-center font-display text-lg sm:text-2xl lg:text-3xl font-extrabold text-white leading-snug mb-6 sm:mb-8 drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
          Majelis Permusyawaratan Mahasiswa{' '}
          <span className="text-[#F5A623]">KM Universitas Andalas</span>
        </h2>

        <div className="flex justify-center">
          <div className="w-44 sm:w-52">
            <ChartNode unit={root} variant="root" linkFor={linkFor} />
          </div>
        </div>

        {branches.length > 0 && (
          <>
            {/* Penghubung desktop */}
            <div aria-hidden="true" className="hidden md:block">
              <Line className="mx-auto h-6 w-px" />
              {cols > 1 && (
                <div
                  className="h-px bg-[#F5A623]/55 mx-auto"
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
                <BaganCabang key={b.id} node={b} linkFor={linkFor} />
              ))}
            </div>
          </>
        )}

        <p className="mt-6 text-center text-[11px] text-[#D1FAE5]/80">
          Klik salah satu kotak untuk melihat deskripsi dan daftar pengurusnya.
        </p>
      </div>
    </div>
  );
}

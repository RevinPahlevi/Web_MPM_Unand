import { Link } from 'react-router-dom';
import { ArrowRight, Crown, Shield, Sparkles, User } from 'lucide-react';
import { resolveMediaUrl } from '../../utils/berandaParser';
import SectionHeading from './SectionHeading';

// "Ketua", "Ketua Umum", "Ketua MPM KM UNAND", "Kepala ..." — bukan "Wakil Ketua"
const isKetua = (jabatan) => /^(ketua|kepala)\b/i.test(String(jabatan || '').trim());

function arrangePodium(pimpinanList) {
  if (!Array.isArray(pimpinanList) || pimpinanList.length === 0) return [];

  const ketumIdx = pimpinanList.findIndex((item) => isKetua(item.jabatan));

  if (pimpinanList.length === 3 && ketumIdx !== -1 && ketumIdx !== 1) {
    const ketum = pimpinanList[ketumIdx];
    const others = pimpinanList.filter((_, i) => i !== ketumIdx);
    return [others[0], ketum, others[1]];
  }

  return pimpinanList.slice(0, 3);
}

export default function LeadershipSection({ pimpinan = [] }) {
  const ordered = arrangePodium(pimpinan);

  return (
    <section className="relative w-full bg-gradient-to-b from-[#0E3A26] to-[#0B2419] py-20 lg:py-24 overflow-hidden border-y border-[#1E4D37]/60">
      <Sparkles
        aria-hidden="true"
        className="absolute top-16 right-12 w-8 h-8 text-[#F5A623] opacity-20 pointer-events-none"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="reveal-card">
          <SectionHeading
            badge="Pimpinan Parlemen"
            titleWhite="Pimpinan"
            titleGold="MPM KM UNAND"
            subtitle="Jajaran pimpinan utama yang mengoordinasikan fungsi legislasi, pengawasan, serta penyaluran aspirasi mahasiswa Universitas Andalas."
          />
        </div>

        {/* Podium 3 Kolom Sejajar Sama Tinggi (Ketua Umum di tengah desktop, paling atas di mobile) */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch max-w-5xl mx-auto">
          {ordered.map((person, index) => {
            const isKetuaUmum = isKetua(person.jabatan);
            const photoUrl = resolveMediaUrl(person.foto_url);

            return (
              <article
                key={person.id || index}
                style={{ transitionDelay: `${index * 110}ms` }}
                className={`reveal-card group relative h-full rounded-2xl overflow-hidden bg-[#0E2B1E] transition-all duration-300 flex flex-col ${
                  isKetuaUmum
                    ? 'order-first md:order-none border-2 border-[#F5A623]/75 shadow-[0_0_45px_-10px_rgba(245,166,35,0.32)] hover:-translate-y-1.5 hover:border-[#F5A623]'
                    : 'border border-[#1E4D37] hover:-translate-y-1.5 hover:border-[#F5A623]/60 hover:shadow-xl hover:shadow-black/35'
                }`}
              >
                {/* Bingkai Foto Rasio 3:4 */}
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-gradient-to-b from-[#145335]/60 to-[#0E2B1E]">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={person.nama_lengkap}
                      loading="lazy"
                      className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-[#D1FAE5]/40 p-6">
                      <div
                        className={`w-24 h-24 rounded-full flex items-center justify-center border ${
                          isKetuaUmum
                            ? 'bg-[#F5A623]/15 border-[#F5A623]/40 text-[#F5A623]'
                            : 'bg-emerald-500/15 border-emerald-400/30 text-[#34D399]'
                        }`}
                      >
                        <User className="w-11 h-11" />
                      </div>
                    </div>
                  )}

                  {/* Gradient blend bawah ke #0E2B1E */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#0E2B1E] via-[#0E2B1E]/55 to-transparent"
                  />

                  {/* Badge Jabatan */}
                  <div className="absolute top-4 left-4">
                    {isKetuaUmum ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5A623] text-[#061A11] text-xs font-extrabold shadow-md">
                        <Crown className="w-3.5 h-3.5" />
                        <span>{person.jabatan}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 backdrop-blur-md border border-emerald-400/40 text-emerald-200 text-xs font-bold">
                        <Shield className="w-3.5 h-3.5 text-[#34D399]" />
                        <span>{person.jabatan}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Informasi Pengurus */}
                <div className="p-6 pt-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display text-lg sm:text-xl font-extrabold text-white leading-snug">
                      {person.nama_lengkap}
                    </h3>
                    <p
                      className={`mt-1 text-xs font-bold uppercase tracking-wider ${
                        isKetuaUmum ? 'text-[#F5A623]' : 'text-[#34D399]'
                      }`}
                    >
                      {person.jabatan}
                    </p>
                    <p className="mt-2 text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                      {person.divisi_komisi}
                    </p>
                  </div>

                  {/* Garis Aksen Bawah */}
                  <div
                    className={`mt-5 h-[3px] rounded-full transition-all duration-300 ${
                      isKetuaUmum
                        ? 'w-16 bg-[#F5A623]'
                        : 'w-10 bg-emerald-400/50 group-hover:w-16 group-hover:bg-[#F5A623]'
                    }`}
                  />
                </div>
              </article>
            );
          })}
        </div>

        {/* Tombol Bawah Terpusat */}
        <div className="reveal-card mt-12 text-center">
          <Link
            to="/kepengurusan"
            className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#0E2B1E] hover:bg-[#145335] border border-[#1E4D37] hover:border-[#F5A623]/60 text-white hover:text-[#F5A623] text-sm font-bold shadow-lg shadow-black/20 transition-all duration-200 hover:-translate-y-0.5"
          >
            <span>Lihat Struktur Kepengurusan Lengkap</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

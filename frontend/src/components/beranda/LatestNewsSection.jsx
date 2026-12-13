import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, FileText, Newspaper } from 'lucide-react';
import { resolveMediaUrl } from '../../utils/berandaParser';
import SectionHeading from './SectionHeading';

function formatTanggalIndonesia(rawDate) {
  if (!rawDate) return 'Baru saja';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return String(rawDate);
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function LatestNewsSection({ berita = [], loading = false }) {
  const latestItems = Array.isArray(berita) ? berita.slice(0, 3) : [];

  return (
    <section className="relative w-full bg-[#0B2419] py-14 sm:py-20 lg:py-24 border-y border-[#1E4D37]/60 overflow-hidden">
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Split Header */}
        <div className="reveal-card flex flex-col md:flex-row md:items-end justify-between gap-6">
          <SectionHeading
            align="left"
            badge="Informasi Terkini"
            titleWhite="Berita &"
            titleGold="Publikasi Terbaru"
          />

          <Link
            to="/berita"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0E2B1E] hover:bg-[#145335] border border-[#1E4D37] hover:border-[#F5A623]/60 text-white hover:text-[#F5A623] text-sm font-bold transition-all duration-200 self-start md:self-auto shrink-0"
          >
            <span>Lihat Semua Berita</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="mt-10 sm:mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-2xl bg-[#0E2B1E] border border-[#1E4D37] overflow-hidden animate-pulse"
              >
                <div className="aspect-video bg-[#145335]/50" />
                <div className="p-6 space-y-3">
                  <div className="h-5 bg-white/10 rounded w-5/6" />
                  <div className="h-4 bg-white/10 rounded w-full" />
                  <div className="h-4 bg-white/10 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : latestItems.length === 0 ? (
          /* Empty State Bahasa Indonesia */
          <div className="reveal-card mt-12 rounded-2xl bg-[#0E2B1E]/75 border border-[#1E4D37] p-12 text-center max-w-2xl mx-auto">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 border border-emerald-400/25 text-[#34D399] flex items-center justify-center mb-4">
              <Newspaper className="w-7 h-7" />
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              Belum Ada Berita Dipublikasikan
            </h3>
            <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
              Publikasi kegiatan sidang, rilis sikap, dan informasi resmi MPM KM
              Universitas Andalas akan tampil di bagian ini segera setelah
              diterbitkan oleh pengurus.
            </p>
          </div>
        ) : (
          /* Grid 3 Berita Terbaru */
          <div className="mt-10 sm:mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {latestItems.map((item, idx) => {
              const thumbUrl = resolveMediaUrl(item.gambar_url);
              const isRealId =
                typeof item.id === 'number' || /^\d+$/.test(String(item.id));
              const detailLink = isRealId ? `/berita/${item.id}` : '/berita';

              return (
                <article
                  key={item.id}
                  style={{ transitionDelay: `${idx * 100}ms` }}
                  className="reveal-card group rounded-2xl overflow-hidden bg-[#0E2B1E]/85 backdrop-blur-md border border-[#1E4D37] hover:-translate-y-1.5 hover:border-[#F5A623]/60 hover:shadow-xl hover:shadow-black/35 transition-all duration-300 flex flex-col"
                >
                  {/* Thumbnail aspect-video + floating date pill */}
                  <Link
                    to={detailLink}
                    className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-[#145335] to-[#071A12] block"
                  >
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt={item.judul}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[#D1FAE5]/40">
                        <FileText className="w-10 h-10 mb-1" />
                        <span className="text-[11px] font-semibold uppercase tracking-widest">
                          Warta MPM KM UNAND
                        </span>
                      </div>
                    )}

                    {/* Floating Pill Tanggal */}
                    <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#071A12]/85 backdrop-blur-md border border-[#1E4D37] text-[#D1FAE5] text-xs font-semibold">
                      <Calendar className="w-3.5 h-3.5 text-[#F5A623]" />
                      <span>{formatTanggalIndonesia(item.tanggal_publikasi)}</span>
                    </span>
                  </Link>

                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <Link to={detailLink}>
                        <h3 className="font-display text-lg font-bold text-white group-hover:text-[#F5A623] transition-colors line-clamp-2 leading-snug">
                          {item.judul}
                        </h3>
                      </Link>
                      <p className="mt-3 text-sm text-[#CBD5E1] leading-relaxed line-clamp-3">
                        {item.isi_berita}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#1E4D37]/80">
                      <Link
                        to={detailLink}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#34D399] hover:text-[#F5A623] transition-colors"
                      >
                        <span>Baca Selengkapnya</span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

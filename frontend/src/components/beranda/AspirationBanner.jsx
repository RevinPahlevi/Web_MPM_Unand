import { Link } from 'react-router-dom';
import { ArrowRight, Lock, MessageSquareHeart } from 'lucide-react';

export default function AspirationBanner({ beranda }) {
  const judul =
    beranda?.aspirasi_judul || 'Punya Aspirasi atau Masukan untuk KM UNAND?';
  const deskripsi =
    beranda?.aspirasi_deskripsi ||
    'Sampaikan keluhan, saran kebijakan, maupun evaluasi kegiatan kemahasiswaan secara langsung kepada MPM KM Universitas Andalas untuk kami tindak lanjuti secara objektif.';

  return (
    <section className="relative w-full bg-[#0B2419] py-14 sm:py-20 lg:py-24 overflow-hidden">
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="reveal-card relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#103A27] to-[#0B2A1C] border border-[#F5A623]/35 p-8 sm:p-12 shadow-2xl shadow-black/40">
          {/* Pendar cahaya ambient emas & emerald di sudut berlawanan */}
          <div
            aria-hidden="true"
            className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#F5A623]/20 blur-[90px] pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-emerald-400/20 blur-[90px] pointer-events-none"
          />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F5A623]/15 border border-[#F5A623]/35 text-[#F5A623] text-xs font-bold uppercase tracking-[0.14em]">
                <MessageSquareHeart className="w-3.5 h-3.5" />
                <span>Kanal Resmi Suara Mahasiswa</span>
              </div>

              <h2 className="mt-4 font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight">
                {judul}
              </h2>

              <p className="mt-3 text-sm sm:text-base text-[#D1FAE5]/90 leading-relaxed">
                {deskripsi}
              </p>

              <div className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#34D399]">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Identitas dan kontak pengirim dijaga kerahasiaannya oleh
                  pengurus MPM KM UNAND.
                </span>
              </div>
            </div>

            <div className="shrink-0">
              <Link
                to="/aspirasi"
                className="inline-flex items-center justify-center gap-2.5 w-full sm:w-auto px-7 py-4 rounded-xl bg-[#F5A623] hover:bg-[#FFB400] text-[#061A11] text-sm sm:text-base font-extrabold shadow-xl shadow-[#F5A623]/25 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
              >
                <span>Sampaikan Aspirasi Sekarang</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { Link } from 'react-router-dom';
import {
  Clock,
  Mail,
  MapPin,
  Phone,
  Scale,
} from 'lucide-react';
import { InstagramIcon, TikTokIcon, YoutubeIcon } from './SocialIcons';
import { parseKontak } from '../../utils/berandaParser';
import InstitutionalLogo from '../common/InstitutionalLogo';
import { PUBLIC_NAV_ITEMS } from './Navbar';

export default function Footer({ beranda }) {
  const kontak = parseKontak(beranda?.kontak);
  const alamat =
    kontak.alamat ||
    'Gedung Pusat Kegiatan Mahasiswa (PKM) Lt. 2, Kampus Limau Manis, Padang, Sumatera Barat 25163';
  const email = kontak.email || 'mpm@km.unand.ac.id';
  const telepon = kontak.telepon || '+62 812-6789-0123';
  const jamLayanan = kontak.jamLayanan || 'Senin - Jumat, 09.00 - 17.00 WIB';
  const igUrl = beranda?.instagram_url || 'https://www.instagram.com/mpmkmunand';
  const youtubeUrl = beranda?.youtube_url || 'https://www.youtube.com';
  const tiktokUrl = beranda?.tiktok_url || 'https://www.tiktok.com';

  return (
    <footer className="w-full bg-gradient-to-b from-[#092A1B] to-[#061810] border-t border-[#1E4D37] text-[#D1FAE5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-14 pb-8 pb-safe-extra">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-x-6 gap-y-9 sm:gap-10 pb-10 sm:pb-12 border-b border-[#1E4D37]">
          {/* Kolom Identitas & Kontak */}
          <div className="col-span-2 md:col-span-5 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <InstitutionalLogo inverted className="w-11 h-11" />
              <div>
                <p className="font-display text-lg font-extrabold text-white leading-tight">
                  MPM KM <span className="text-[#F5A623]">Universitas Andalas</span>
                </p>
                <p className="text-xs font-medium text-[#34D399]">
                  {beranda?.periode_aktif || 'Periode 2025/2026'}
                </p>
              </div>
            </div>

            <p className="text-sm text-[#CBD5E1] leading-relaxed pr-2">
              Lembaga legislatif tertinggi di lingkungan Keluarga Mahasiswa
              Universitas Andalas yang menjalankan fungsi legislasi, pengawasan,
              dan penyaluran aspirasi mahasiswa.
            </p>

            <div className="flex items-center gap-3 pt-1">
              <a
                href={igUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram MPM KM UNAND"
                className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-[#0E2B1E] border border-[#1E4D37] text-[#D1FAE5] hover:text-[#F5A623] hover:border-[#F5A623]/60 flex items-center justify-center transition-colors"
              >
                <InstagramIcon className="w-4 h-4" />
              </a>
              <a
                href={`mailto:${email}`}
                aria-label="Email MPM KM UNAND"
                className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-[#0E2B1E] border border-[#1E4D37] text-[#D1FAE5] hover:text-[#F5A623] hover:border-[#F5A623]/60 flex items-center justify-center transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube MPM KM UNAND"
                className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-[#0E2B1E] border border-[#1E4D37] text-[#D1FAE5] hover:text-[#F5A623] hover:border-[#F5A623]/60 flex items-center justify-center transition-colors"
              >
                <YoutubeIcon className="w-4 h-4" />
              </a>
              <a
                href={tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok MPM KM UNAND"
                className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-[#0E2B1E] border border-[#1E4D37] text-[#D1FAE5] hover:text-[#F5A623] hover:border-[#F5A623]/60 flex items-center justify-center transition-colors"
              >
                <TikTokIcon className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Kolom 5 Menu Navigasi */}
          <div className="col-span-2 sm:col-span-1 md:col-span-3 flex flex-col gap-3">
            <h3 className="font-display text-xs font-extrabold uppercase tracking-[0.16em] text-[#F5A623]">
              Navigasi
            </h3>
            <ul className="grid grid-cols-2 sm:grid-cols-1 gap-x-4 gap-y-2.5 text-sm">
              {PUBLIC_NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-[#CBD5E1] hover:text-[#F5A623] transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Kolom Kontak Sekretariat */}
          <div className="col-span-2 sm:col-span-1 md:col-span-4 flex flex-col gap-3">
            <h3 className="font-display text-xs font-extrabold uppercase tracking-[0.16em] text-[#F5A623]">
              Kontak Sekretariat
            </h3>
            <div className="flex flex-col gap-3 text-sm text-[#CBD5E1]">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#F5A623] shrink-0 mt-1" />
                <span>{alamat}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#F5A623] shrink-0" />
                <a
                  href={`mailto:${email}`}
                  className="hover:text-[#F5A623] transition-colors break-all"
                >
                  {email}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#F5A623] shrink-0" />
                <span>{telepon}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#34D399] shrink-0" />
                <span>{jamLayanan}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Hak Cipta */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-xs text-center sm:text-left text-[#CBD5E1]/75">
          <p>
            © {new Date().getFullYear()} MPM KM Universitas Andalas. Hak Cipta
            Dilindungi Undang-Undang.
          </p>
          <div className="inline-flex items-center gap-1.5 text-[#34D399]">
            <Scale className="w-3.5 h-3.5 text-[#F5A623]" />
            <span>Parlemen Mahasiswa Bermartabat</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

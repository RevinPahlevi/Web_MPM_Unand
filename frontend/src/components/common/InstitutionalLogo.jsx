import { useBeranda } from '../../context/BerandaContext';
import logoArunika from '../../pages/public/arunikamandala.webp';
import { resolveMediaUrl } from '../../utils/berandaParser';

export default function InstitutionalLogo({
  inverted = false,
  className = 'w-10 h-10',
}) {
  const { beranda } = useBeranda();
  const logoSrc = resolveMediaUrl(beranda?.logo_kabinet) || logoArunika;
  const logoAlt = `Logo ${beranda?.nama_kabinet || 'Parlemen'} MPM KM Universitas Andalas`;

  return (
    <div
      className={`${className} flex items-center justify-center shrink-0 ${
        inverted
          ? 'rounded-xl bg-white/10 backdrop-blur-sm ring-1 ring-white/20 p-1.5 shadow-md'
          : 'p-0.5 drop-shadow-sm'
      }`}
    >
      <img
        src={logoSrc}
        alt={logoAlt}
        width={40}
        height={40}
        decoding="async"
        className="w-full h-full object-contain"
      />
    </div>
  );
}

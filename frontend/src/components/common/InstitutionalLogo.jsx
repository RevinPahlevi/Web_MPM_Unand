import logoArunika from '../../pages/public/arunikamandala.png';

export default function InstitutionalLogo({
  inverted = false,
  className = 'w-10 h-10',
}) {
  return (
    <div
      className={`${className} flex items-center justify-center shrink-0 ${
        inverted
          ? 'rounded-xl bg-white/10 backdrop-blur-sm ring-1 ring-white/20 p-1.5 shadow-md'
          : 'p-0.5 drop-shadow-sm'
      }`}
    >
      <img
        src={logoArunika}
        alt="Logo Arunika Mandala MPM KM Universitas Andalas"
        className="w-full h-full object-contain"
      />
    </div>
  );
}

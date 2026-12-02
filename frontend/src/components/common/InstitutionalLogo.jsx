import logoMpm from '../../pages/public/logompm.png';

export default function InstitutionalLogo({
  inverted = false,
  className = 'w-10 h-10',
}) {
  return (
    <div
      className={`${className} rounded-full flex items-center justify-center shrink-0 overflow-hidden ${
        inverted
          ? 'ring-2 ring-white/30 bg-white/10 p-0.5 shadow-md'
          : 'drop-shadow-sm'
      }`}
    >
      <img
        src={logoMpm}
        alt="Logo MPM KM Universitas Andalas"
        className="w-full h-full object-contain rounded-full"
      />
    </div>
  );
}

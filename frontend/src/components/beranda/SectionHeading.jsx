export default function SectionHeading({
  badge,
  titleWhite,
  titleGold,
  subtitle,
  align = 'center',
}) {
  const isCenter = align === 'center';

  return (
    <div
      className={`flex flex-col ${
        isCenter ? 'items-center text-center' : 'items-start text-left'
      }`}
    >
      {badge && (
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-400/10 border border-emerald-400/25 text-[#34D399] text-xs font-semibold uppercase tracking-[0.14em]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#F5A623]" />
          {badge}
        </span>
      )}

      <h2 className="mt-4 font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
        {titleWhite}{' '}
        {titleGold && <span className="text-[#F5A623]">{titleGold}</span>}
      </h2>

      <div
        className={`mt-4 h-[3px] w-12 rounded-full bg-gradient-to-r from-[#F5A623] to-[#34D399] ${
          isCenter ? 'mx-auto' : ''
        }`}
      />

      {subtitle && (
        <p className="mt-4 text-sm sm:text-base text-[#CBD5E1] leading-relaxed max-w-2xl">
          {subtitle}
        </p>
      )}
    </div>
  );
}

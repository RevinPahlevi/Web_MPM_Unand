export default function SectionHeading({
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
      <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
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

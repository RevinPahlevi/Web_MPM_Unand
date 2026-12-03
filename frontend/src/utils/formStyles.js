// Kelas Tailwind standar untuk input form admin
export function inputClass(hasError) {
  return `w-full rounded-xl text-sm bg-white focus:ring-emerald-500 ${
    hasError
      ? 'border-rose-300 focus:border-rose-500'
      : 'border-slate-200 focus:border-emerald-500'
  }`;
}

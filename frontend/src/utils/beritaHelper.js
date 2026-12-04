// Fungsi bantu format tanggal, estimasi baca, dan tema visual Berita (FR-PUB-03)

export function formatTanggalBerita(value, withTime = false) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';

  const tanggal = date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  if (!withTime) return tanggal;

  const jam = date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${tanggal} · ${jam} WIB`;
}

export function estimateReadMinutes(text) {
  if (!text || typeof text !== 'string') return 1;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

export function pickBeritaVisualTheme(judul = '') {
  const lower = judul.toLowerCase();
  if (/sidang|paripurna|legislasi|undang-undang|konstitusi|proleg/.test(lower)) {
    return {
      icon: 'gavel',
      badge: 'Persidangan & Legislasi',
      gradient: 'from-[#003527] via-[#064e3b] to-[#0a5c44]',
    };
  }
  if (/aspirasi|suara|mahasiswa|audiensi|advokasi/.test(lower)) {
    return {
      icon: 'campaign',
      badge: 'Aspirasi & Advokasi',
      gradient: 'from-[#064e3b] via-[#045d46] to-emerald-800',
    };
  }
  if (/pengawasan|evaluasi|rapat kerja|kinerja|bem/.test(lower)) {
    return {
      icon: 'policy',
      badge: 'Pengawasan Lembaga',
      gradient: 'from-[#022c22] via-[#003527] to-[#065f46]',
    };
  }
  return {
    icon: 'newspaper',
    badge: 'Warta Parlemen',
    gradient: 'from-[#003527] via-[#064e3b] to-emerald-800',
  };
}

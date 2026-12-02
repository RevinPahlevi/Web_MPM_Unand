export function resolveMediaUrl(url) {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }
  return url.startsWith('/') ? url : `/${url}`;
}

export function parseParagraphs(text) {
  if (!text || typeof text !== 'string') return [];
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function parseMisiItems(misiText) {
  if (!misiText || typeof misiText !== 'string') return [];

  return misiText
    .split('\n')
    .map((line) => line.replace(/^\s*(?:\d+[.)]|[-•*])\s*/, '').trim())
    .filter(Boolean)
    .map((line, index) => {
      const colonIdx = line.indexOf(':');
      if (colonIdx > 0 && colonIdx < 60) {
        return {
          number: index + 1,
          title: line.slice(0, colonIdx).trim(),
          description: line.slice(colonIdx + 1).trim(),
        };
      }
      return {
        number: index + 1,
        title: `Misi ${index + 1}`,
        description: line,
      };
    });
}

export function parseKontak(kontakText) {
  const result = {
    alamat: '',
    jamLayanan: '',
    email: '',
    telepon: '',
    lainnya: [],
  };

  if (!kontakText || typeof kontakText !== 'string') {
    return result;
  }

  const lines = kontakText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (lower.startsWith('alamat:')) {
      result.alamat = line.slice('alamat:'.length).trim();
    } else if (
      lower.startsWith('jam layanan:') ||
      lower.startsWith('waktu layanan:')
    ) {
      result.jamLayanan = line.slice(line.indexOf(':') + 1).trim();
    } else if (lower.startsWith('email:') || lower.startsWith('surel:')) {
      result.email = line.slice(line.indexOf(':') + 1).trim();
    } else if (
      lower.startsWith('telepon:') ||
      lower.startsWith('telp:') ||
      lower.startsWith('whatsapp:') ||
      lower.startsWith('hp:')
    ) {
      result.telepon = line.slice(line.indexOf(':') + 1).trim();
    } else {
      result.lainnya.push(line);
    }
  }

  return result;
}

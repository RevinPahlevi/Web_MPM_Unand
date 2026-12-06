// Pembaca otomatis metadata Undang-Undang KM UNAND dari teks PDF (FR-ADM-03, Anggota 2).
// Fungsi murni (tanpa DOM) agar mudah diuji. Hasil hanya berupa usulan; admin tetap memeriksa.

const SMALL_WORDS = new Set([
  'atas', 'tentang', 'dan', 'yang', 'di', 'ke', 'dari', 'untuk', 'dengan',
  'serta', 'atau', 'pada', 'dalam', 'terhadap', 'oleh', 'bagi',
]);
const ACRONYMS = new Set([
  'KM', 'UNAND', 'MPM', 'DPM', 'DPF', 'BEM', 'PEMIRA', 'UUD', 'UU', 'NB', 'BPU',
  'DPMF', 'TAP', 'UKM', 'RI',
]);
const SKIP_BAB = /^(KETENTUAN UMUM|KETENTUAN PENUTUP|KETENTUAN PERALIHAN|KETENTUAN LAIN-LAIN|PENUTUP)$/i;

/** Merapikan artefak ekstraksi PDF: spasi ganda, tanda hubung berspasi, tahun terpecah. */
export function normalizeText(raw = '') {
  return raw
    .replace(/[\u00A0\u2007\u202F]/g, ' ') // spasi tak-terputus
    .replace(/\s+/g, ' ')
    .replace(/\s*-\s+|\s+-\s*/g, '-') // "UNDANG - UNDANG" -> "UNDANG-UNDANG"
    .replace(/\b((?:19|20)\d)\s(\d)\b/g, '$1$2') // "201 9" -> "2019"
    .trim();
}

// Kosakata dasar untuk memperbaiki kata terpecah bila dokumen sendiri tidak memuat bentuk utuhnya
const DOMAIN_WORDS = [
  'permusyawaratan', 'penyelenggaraan', 'pemerintahan', 'khusus', 'unand', 'andalas',
  'kewarganegaraan', 'perwakilan', 'mahasiswa', 'keluarga', 'universitas', 'kepresidenan',
  'kementerian', 'pemilihan', 'pengundangan', 'penyebarluasan', 'perundang', 'undangan',
  'kelengkapan', 'pemberhentian', 'pengangkatan', 'kedaulatan', 'eksekutif', 'legislatif',
  'kepengurusan', 'peraturan', 'pembentukan', 'pelaksanaan', 'persidangan', 'pengambilan',
];

function buildVocabulary(text) {
  const vocab = new Map();
  for (const w of text.toLowerCase().match(/[a-z]+/g) || []) {
    vocab.set(w, (vocab.get(w) || 0) + 1);
  }
  for (const w of DOMAIN_WORDS) vocab.set(w, Math.max(vocab.get(w) || 0, 5));
  return vocab;
}

/**
 * Menyambung kata yang terpecah ("UNAN D", "PERMUSYAWARA TAN", "penyel enggaraan")
 * bila gabungannya merupakan kata yang lebih sering muncul di dokumen/kosakata.
 */
function repairSplitWords(fragment, vocab) {
  const tokens = fragment.split(' ').filter(Boolean);
  const count = (w) => vocab.get(w.toLowerCase()) || 0;
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    let token = tokens[i];
    while (i + 1 < tokens.length) {
      const next = tokens[i + 1];
      const isAlpha = /^[a-z]+$/i.test(token) && /^[a-z]+$/i.test(next);
      const joined = count(token + next);
      if (isAlpha && joined > 0 && joined >= Math.min(count(token), count(next))) {
        token += next;
        i += 1;
      } else {
        break;
      }
    }
    out.push(token);
  }
  return out.join(' ');
}

/** Menyingkat frasa panjang yang berulang pada deskripsi. */
function shorten(text) {
  return text
    .replace(/keluarga mahasiswa universitas andalas/gi, 'KM UNAND')
    .replace(/\bKM UNAND KM UNAND\b/g, 'KM UNAND');
}

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/** Title Case bergaya penulisan judul peraturan Indonesia. */
export function toTitleCase(text) {
  return text
    .split(' ')
    .filter(Boolean)
    .map((word, index) => {
      const clean = word.replace(/[^A-Za-z]/g, '');
      if (ACRONYMS.has(clean.toUpperCase()) && clean === clean.toUpperCase()) return word;
      const lower = word.toLowerCase();
      if (index > 0 && SMALL_WORDS.has(lower)) return lower;
      if (lower.includes('-')) {
        const [first, ...rest] = lower.split('-');
        // "undang-undang" -> "Undang-Undang", "perundang-undangan" -> "Perundang-undangan"
        const repeat = rest.length === 1 && rest[0] === first;
        return [capitalize(first), ...rest.map((r) => (repeat ? capitalize(r) : r))].join('-');
      }
      return capitalize(lower);
    })
    .join(' ');
}

/** Huruf kecil untuk kalimat deskripsi, dengan singkatan tetap kapital. */
function toSentenceCase(text) {
  return text
    .split(' ')
    .map((word) => {
      const clean = word.replace(/[^A-Za-z]/g, '');
      if (ACRONYMS.has(clean.toUpperCase()) && clean === clean.toUpperCase()) return word;
      return word.toLowerCase();
    })
    .join(' ');
}

function extractHeader(text) {
  const end = text.search(/\b(DENGAN RAHMAT|Menimbang|PEMBUKAAN|Pembukaan)\b/);
  return (end > 0 ? text.slice(0, end) : text.slice(0, 600)).replace(/^SALINAN\s+/i, '').trim();
}

function extractBabHeadings(text, vocab) {
  const headings = [];
  const re = /\bBAB\s+([IVXLC]+)\b\s*(?:\*+\)\s*)?(.+?)(?=\s+(?:Pasal|Bagian|Paragraf|BAB)\s|\s*$)/g;
  let match;
  while ((match = re.exec(text)) && headings.length < 12) {
    let title = match[2].replace(/\*+\)?/g, '').trim();
    // Judul BAB ditulis kapital; berhenti saat bertemu kata huruf kecil (awal kalimat isi)
    const words = title.split(' ');
    const capsWords = [];
    for (const w of words) {
      if (/[a-z]/.test(w)) break;
      capsWords.push(w);
    }
    title = repairSplitWords(capsWords.join(' '), vocab)
      .replace(/\s*\(\d+\)\s*$/, '') // sisa nomor ayat, mis. "(1)"
      .replace(/(\s+[A-Za-z])+[.,;:]*$/, '') // huruf tunggal tersisa, mis. "PENUTUP P"
      .replace(/[,.;:]+$/, '')
      .trim();
    if (title.length < 3 || title.length > 90 || SKIP_BAB.test(title)) continue;
    const label = shorten(toSentenceCase(title));
    if (!headings.includes(label)) headings.push(label);
  }
  return headings;
}

function extractMenimbang(text) {
  const m = text.match(/Menimbang\s*:?\s*a\.\s*(bahwa .+?)(?=\s+b\.\s|;)/i);
  return m ? m[1].trim() : '';
}

function joinList(items) {
  if (items.length <= 1) return items.join('');
  if (items.length === 2) return `${items[0]} dan ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, dan ${items[items.length - 1]}`;
}

function truncate(text, max) {
  if (text.length <= max) return text;
  return `${text.slice(0, max).replace(/\s+\S*$/, '')}…`;
}

// Jenis produk hukum yang dikenali beserta format nomor & awalan judulnya
const JENIS = {
  UUD: { nomor: () => 'UUD KM UNAND', judul: null },
  UU: { nomor: (n, t) => `UU No. ${n}${t ? ` Tahun ${t}` : ''}`, judul: 'Undang-Undang' },
  TAP: { nomor: (n, t) => `TAP MPM No. ${n}${t ? ` Tahun ${t}` : ''}`, judul: 'Ketetapan MPM KM UNAND' },
  KEPUTUSAN: { nomor: (n, t) => `Keputusan MPM No. ${n}${t ? ` Tahun ${t}` : ''}`, judul: 'Keputusan MPM KM UNAND' },
};

function detectJenis(header) {
  const awal = header.slice(0, 160);
  if (/UNDANG-UNDANG DASAR/i.test(awal)) return 'UUD';
  if (/\bKETETAPAN\b|\bTAP\b/i.test(awal)) return 'TAP';
  if (/\bKEPUTUSAN\b/i.test(awal)) return 'KEPUTUSAN';
  if (/UNDANG-UNDANG|\bUU\b/i.test(awal)) return 'UU';
  return '';
}

/**
 * Mencari nomor dan tahun. Mendukung "NOMOR 05 TAHUN 2019" maupun format surat
 * seperti "Nomor : 03/TAP/MPM-KM/UNAND/VIII/2023".
 */
function extractNomor(header) {
  const sederhana = header.match(/\bNO(?:MOR)?\.?\s*:?\s*(\d{1,3})\s*TAHUN\s*((?:19|20)\d{2})/i);
  if (sederhana) return { nomor: sederhana[1], tahun: sederhana[2], lengkap: false };
  const surat = header.match(/\bNO(?:MOR)?\.?\s*:?\s*(\d{1,4}(?:\s*\/\s*[A-Z0-9.-]+)+)/i);
  if (surat) {
    const nomor = surat[1].replace(/\s+/g, '');
    const tahun = (nomor.match(/(?:19|20)\d{2}/) || [])[0] || '';
    return { nomor, tahun, lengkap: true };
  }
  return null;
}

/** Usulan dari nama file, mis. "UU No. 5 Tahun 2019 Tentang Kepresidenan.pdf". */
export function parseFromFileName(fileName = '') {
  const base = fileName.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').replace(/-(converted|fix)$/i, '');
  const result = { judul: '', nomor_peraturan: '', tahun: '', deskripsi: '', jenis: '' };
  const jenis = /\bUUD\b/i.test(base)
    ? 'UUD'
    : /\b(TAP|ketetapan)\b/i.test(base)
    ? 'TAP'
    : /\bkeputusan\b/i.test(base)
    ? 'KEPUTUSAN'
    : /\b(UU|undang)/i.test(base)
    ? 'UU'
    : '';
  result.jenis = jenis;
  const nomor = base.match(/\bNo(?:mor)?\.?\s*(\d{1,3})\s*(?:th|tahun)\.?\s*((?:19|20)\d{2})/i);
  if (nomor && jenis && jenis !== 'UUD') {
    result.nomor_peraturan = JENIS[jenis].nomor(nomor[1], nomor[2]);
    result.tahun = nomor[2];
  }
  if (jenis === 'UUD') result.nomor_peraturan = 'UUD KM UNAND';
  const tentang = base.match(/\btentang\s+(.+)$/i);
  if (tentang) {
    const awalan = JENIS[jenis]?.judul || 'Undang-Undang';
    result.judul = `${awalan} tentang ${toTitleCase(tentang[1].trim())}`;
  }
  return result;
}

/**
 * Menganalisis teks PDF produk hukum (UUD, UU, TAP MPM, Keputusan MPM) dan
 * menghasilkan usulan isian form.
 * @returns {{ judul, nomor_peraturan, tahun, deskripsi, jenis, terisi: string[] }}
 */
export function parseUndangUndang(rawText = '', fileName = '') {
  const text = normalizeText(rawText);
  const fallback = parseFromFileName(fileName);
  const result = { judul: '', nomor_peraturan: '', tahun: '', deskripsi: '', jenis: '', fakultas: '' };

  if (text.length >= 50) {
    const vocab = buildVocabulary(text);
    const header = repairSplitWords(extractHeader(text), vocab);
    const jenis = detectJenis(header) || fallback.jenis || 'UU';
    const isUUD = jenis === 'UUD';
    result.jenis = jenis;

    // Lingkup: produk hukum fakultas/negara bagian, mis. "... FAKULTAS PETERNAKAN UNIVERSITAS ANDALAS"
    const pembuka = header.split(/\bTENTANG\b/i)[0];
    const fak = pembuka.match(/\bFAKULTAS\s+([A-Z][A-Z ,&-]*?)(?=\s+(?:UNIVERSITAS|NOMOR|NO\b|TAHUN\b)|\s*$)/i);
    if (fak) result.fakultas = toTitleCase(`Fakultas ${fak[1].replace(/[,\s]+$/, '')}`);
    const lingkupLabel = result.fakultas ? `KM ${result.fakultas}` : 'KM UNAND';

    // Nomor & tahun
    const nomor = extractNomor(header);
    if (isUUD) {
      result.nomor_peraturan = `UUD ${lingkupLabel}`;
    } else if (nomor) {
      // Nomor bergaya surat (sudah memuat jenis & tahun) ditulis apa adanya
      result.nomor_peraturan = nomor.lengkap
        ? `No. ${nomor.nomor}`
        : JENIS[jenis].nomor(nomor.nomor, nomor.tahun);
      result.tahun = nomor.tahun;
    }

    // Judul
    let subject = '';
    if (isUUD) {
      const m = header.match(/UNDANG-UNDANG DASAR.+$/i);
      result.judul = toTitleCase((m ? m[0] : header).trim());
    } else {
      const t = header.match(/\bTENTANG\s+(.+)$/i);
      if (t) {
        subject = t[1].trim();
        const awalan = result.fakultas && jenis === 'UU'
          ? `Undang-Undang ${lingkupLabel}`
          : JENIS[jenis].judul;
        result.judul = `${awalan} tentang ${toTitleCase(subject)}`;
      }
    }

    // Tahun cadangan: tanggal penetapan/pengesahan
    if (!result.tahun) {
      const disahkan = text.match(/(?:Disahkan|Ditetapkan)\b.{0,80}?\b((?:19|20)\d{2})\b/i);
      if (disahkan) result.tahun = disahkan[1];
    }

    // Deskripsi dari daftar BAB
    const babs = extractBabHeadings(text, vocab);
    // Untuk peraturan perubahan, pokok bahasan = frasa "tentang ..." terakhir
    const perubahan = subject.match(/^(PERUBAHAN\s+\S+)\s+ATAS\b.*\bTENTANG\s+(.+)$/i);
    const pokok = perubahan
      ? `${shorten(toSentenceCase(perubahan[2]))} (${toSentenceCase(perubahan[1])})`
      : subject
      ? shorten(toSentenceCase(subject))
      : 'hal-hal yang diatur';
    if (isUUD && babs.length) {
      result.deskripsi = truncate(
        `Konstitusi tertinggi KM UNAND yang memuat ketentuan mengenai ${joinList(babs.slice(0, 10))}.`,
        600
      );
    } else if (babs.length) {
      result.deskripsi = truncate(`Mengatur ${pokok}, meliputi ${joinList(babs.slice(0, 10))}.`, 600);
    } else if (subject && jenis !== 'UU') {
      const label = jenis === 'TAP' ? 'Ketetapan' : 'Keputusan';
      result.deskripsi = truncate(`${label} MPM KM UNAND mengenai ${pokok}.`, 600);
    } else {
      const menimbang = extractMenimbang(text);
      if (menimbang) result.deskripsi = truncate(`Dibentuk dengan pertimbangan ${menimbang}.`, 600);
    }
  }

  // Lengkapi dari nama file bila ada yang kosong
  for (const key of Object.keys(result)) {
    if (!result[key] && fallback[key]) result[key] = fallback[key];
  }

  result.terisi = ['judul', 'nomor_peraturan', 'tahun', 'deskripsi'].filter((k) => result[k]);
  return result;
}

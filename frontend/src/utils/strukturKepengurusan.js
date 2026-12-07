// Utilitas struktur kepengurusan MPM KM UNAND (FR-PUB-04 & FR-ADM-05, Anggota 2).
// Daftar unit kini dikelola admin (tabel unit_kepengurusan) dan berbentuk pohon:
// MPM KM UNAND -> DPM / DPF / Biro MPM -> Komisi / Biro (maks. 3 tingkat).

export const MAX_DEPTH = 3;

// Urutan tampil jabatan di dalam satu unit (semakin kecil semakin atas)
const JABATAN_RANK = [
  [/^ketua\b/i, 0],
  [/^kepala/i, 0],
  [/^wakil/i, 1],
  [/^sekretaris/i, 2],
  [/^bendahara/i, 3],
  [/^koordinator/i, 4],
  [/^anggota/i, 8],
  [/^staf/i, 9],
];

function rankJabatan(jabatan = '') {
  const j = jabatan.trim();
  for (const [re, rank] of JABATAN_RANK) {
    if (re.test(j)) return rank;
  }
  return 5;
}

export function sortPengurus(list) {
  return [...list].sort(
    (a, b) => rankJabatan(a.jabatan) - rankJabatan(b.jabatan) || a.id - b.id
  );
}

const byOrder = (a, b) => a.urutan - b.urutan || a.id - b.id;

/**
 * Membangun pohon unit. Setiap node: { ...unit, depth, children, members }.
 * `pengurus` opsional; bila diberikan, anggota ditempel ke node sesuai unit_id.
 * Hasil: { roots, tanpaUnit } — tanpaUnit = pengurus yang unit-nya tidak ditemukan.
 */
export function susunStruktur(units = [], pengurus = []) {
  const nodes = new Map(
    units.map((u) => [u.id, { ...u, children: [], members: [], depth: 0 }])
  );

  const tanpaUnit = [];
  for (const p of pengurus) {
    const node = nodes.get(p.unit_id);
    if (node) node.members.push(p);
    else tanpaUnit.push(p);
  }

  const roots = [];
  for (const node of nodes.values()) {
    const parent = node.parent_id ? nodes.get(node.parent_id) : null;
    if (parent) parent.children.push(node);
    else roots.push(node);
  }

  const finalize = (list, depth) => {
    list.sort(byOrder);
    for (const node of list) {
      node.depth = depth;
      node.members = sortPengurus(node.members);
      finalize(node.children, depth + 1);
      node.total =
        node.members.length + node.children.reduce((n, c) => n + c.total, 0);
    }
  };
  finalize(roots, 0);

  return { roots, tanpaUnit: sortPengurus(tanpaUnit) };
}

/** Meratakan pohon menjadi daftar berurutan (pre-order) beserta kedalaman. */
export function flattenStruktur(roots) {
  const result = [];
  const walk = (list, parent) => {
    for (const node of list) {
      result.push({ ...node, parentNama: parent?.nama || '' });
      walk(node.children, node);
    }
  };
  walk(roots, null);
  return result;
}

/** Label pendek untuk bagan; jatuh ke nama lengkap bila singkatan kosong. */
export const labelSingkat = (unit) => unit.singkatan?.trim() || unit.nama;

/** Inisial nama (maks. 2 huruf) untuk foto cadangan. */
export function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

/** Deskripsi yang tampil: deskripsi lengkap, atau keterangan singkat sebagai cadangan. */
export const deskripsiUnit = (unit) => unit.deskripsi?.trim() || unit.keterangan?.trim() || '';

/** Pucuk pimpinan unit (Ketua/Kepala, bukan Wakil) — ditampilkan terpisah di tengah atas. */
export const isPucukPimpinan = (jabatan = '') => rankJabatan(jabatan) === 0;

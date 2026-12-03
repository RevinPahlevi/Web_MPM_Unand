import { query } from '../config/db.js';

// Kategori produk hukum (UUD & UU, TAP MPM, Keputusan MPM, yang Dicabut) — Anggota 2

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function fetchAll() {
  const { rows } = await query(
    `SELECT k.id, k.nama, k.deskripsi, k.urutan, COUNT(u.id)::int AS jumlah
     FROM kategori_produk_hukum k
     LEFT JOIN undang_undang u ON u.kategori_id = k.id
     GROUP BY k.id
     ORDER BY k.urutan ASC, k.id ASC`
  );
  return rows;
}

function validate(body, all, selfId = null) {
  const errors = [];
  const nama = String(body?.nama ?? '').trim();
  const deskripsi = String(body?.deskripsi ?? '').trim();
  const rawUrutan = body?.urutan;
  const urutan = rawUrutan === undefined || rawUrutan === null || rawUrutan === '' ? null : Number(rawUrutan);

  if (!nama) errors.push('Nama kategori wajib diisi.');
  else if (nama.length > 150) errors.push('Nama kategori maksimal 150 karakter.');
  else if (all.some((k) => k.id !== selfId && k.nama.toLowerCase() === nama.toLowerCase())) {
    errors.push(`Kategori "${nama}" sudah ada.`);
  }
  if (deskripsi.length > 255) errors.push('Deskripsi maksimal 255 karakter.');
  if (urutan !== null && (!Number.isInteger(urutan) || urutan < 0 || urutan > 999)) {
    errors.push('Urutan harus berupa angka bulat 0–999.');
  }
  return { errors, values: { nama, deskripsi, urutan } };
}

export async function listKategori(_req, res, next) {
  try {
    return res.status(200).json({ status: 'ok', data: await fetchAll() });
  } catch (err) {
    return next(err);
  }
}

export async function createKategori(req, res, next) {
  try {
    const all = await fetchAll();
    const { errors, values } = validate(req.body, all);
    if (errors.length) {
      return res.status(400).json({ status: 'error', message: errors[0], errors });
    }
    const urutan = values.urutan ?? (all.length ? Math.max(...all.map((k) => k.urutan)) + 1 : 1);
    const { rows } = await query(
      `INSERT INTO kategori_produk_hukum (nama, deskripsi, urutan)
       VALUES ($1, $2, $3) RETURNING id, nama, deskripsi, urutan`,
      [values.nama, values.deskripsi, urutan]
    );
    return res.status(201).json({
      status: 'ok',
      message: 'Kategori berhasil ditambahkan.',
      data: { ...rows[0], jumlah: 0 },
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ status: 'error', message: 'Nama kategori sudah ada.' });
    }
    return next(err);
  }
}

export async function updateKategori(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ status: 'error', message: 'ID tidak valid.' });

    const all = await fetchAll();
    const existing = all.find((k) => k.id === id);
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Kategori tidak ditemukan.' });
    }
    const { errors, values } = validate(req.body, all, id);
    if (errors.length) {
      return res.status(400).json({ status: 'error', message: errors[0], errors });
    }
    const { rows } = await query(
      `UPDATE kategori_produk_hukum
       SET nama = $1, deskripsi = $2, urutan = $3, updated_at = NOW()
       WHERE id = $4 RETURNING id, nama, deskripsi, urutan`,
      [values.nama, values.deskripsi, values.urutan ?? existing.urutan, id]
    );
    return res.status(200).json({
      status: 'ok',
      message: 'Perubahan kategori berhasil disimpan.',
      data: { ...rows[0], jumlah: existing.jumlah },
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ status: 'error', message: 'Nama kategori sudah ada.' });
    }
    return next(err);
  }
}

export async function deleteKategori(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ status: 'error', message: 'ID tidak valid.' });

    const all = await fetchAll();
    const existing = all.find((k) => k.id === id);
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Kategori tidak ditemukan.' });
    }
    if (existing.jumlah > 0) {
      return res.status(409).json({
        status: 'error',
        message: `Kategori "${existing.nama}" masih berisi ${existing.jumlah} dokumen. Pindahkan atau hapus dokumen tersebut terlebih dahulu.`,
      });
    }
    await query('DELETE FROM kategori_produk_hukum WHERE id = $1', [id]);
    return res.status(200).json({ status: 'ok', message: 'Kategori berhasil dihapus.' });
  } catch (err) {
    return next(err);
  }
}

import { pool, query } from '../config/db.js';

// Kelola daftar unit/struktur kepengurusan (FR-ADM-05, Anggota 2)

const MAX_DEPTH = 3; // MPM -> lembaga (DPM/DPF/Biro) -> komisi/biro

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function fetchAllUnits(client = { query }) {
  const { rows } = await client.query(
    `SELECT u.id, u.nama, u.singkatan, u.keterangan, u.parent_id, u.urutan,
            COUNT(k.id)::int AS jumlah_pengurus
     FROM unit_kepengurusan u
     LEFT JOIN kepengurusan k ON k.unit_id = u.id
     GROUP BY u.id
     ORDER BY u.urutan ASC, u.id ASC`
  );
  return rows;
}

function depthOf(units, id) {
  const byId = new Map(units.map((u) => [u.id, u]));
  let depth = 0;
  let current = byId.get(id);
  while (current) {
    depth += 1;
    current = current.parent_id ? byId.get(current.parent_id) : null;
    if (depth > 50) break; // pengaman siklus
  }
  return depth;
}

function descendantsOf(units, id) {
  const result = new Set();
  const stack = [id];
  while (stack.length) {
    const current = stack.pop();
    for (const u of units) {
      if (u.parent_id === current && !result.has(u.id)) {
        result.add(u.id);
        stack.push(u.id);
      }
    }
  }
  return result;
}

function subtreeHeight(units, id) {
  const children = units.filter((u) => u.parent_id === id);
  if (children.length === 0) return 1;
  return 1 + Math.max(...children.map((c) => subtreeHeight(units, c.id)));
}

function validatePayload(body, units, selfId = null) {
  const errors = [];
  const nama = String(body?.nama ?? '').trim();
  const singkatan = String(body?.singkatan ?? '').trim();
  const keterangan = String(body?.keterangan ?? '').trim();
  const urutanRaw = body?.urutan;
  const urutan =
    urutanRaw === undefined || urutanRaw === null || urutanRaw === ''
      ? null
      : Number(urutanRaw);

  let parentId = null;
  if (body?.parent_id !== undefined && body?.parent_id !== null && body?.parent_id !== '') {
    parentId = parseId(body.parent_id);
    if (!parentId) errors.push('Unit induk tidak valid.');
  }

  if (!nama) errors.push('Nama unit wajib diisi.');
  else if (nama.length > 150) errors.push('Nama unit maksimal 150 karakter.');
  else if (
    units.some((u) => u.id !== selfId && u.nama.toLowerCase() === nama.toLowerCase())
  ) {
    errors.push(`Nama unit "${nama}" sudah digunakan.`);
  }

  if (singkatan.length > 60) errors.push('Nama singkat maksimal 60 karakter.');
  if (keterangan.length > 255) errors.push('Keterangan maksimal 255 karakter.');
  if (urutan !== null && (!Number.isInteger(urutan) || urutan < 0 || urutan > 999)) {
    errors.push('Urutan harus berupa angka bulat 0–999.');
  }

  if (parentId) {
    const parent = units.find((u) => u.id === parentId);
    if (!parent) {
      errors.push('Unit induk tidak ditemukan.');
    } else if (selfId && (parentId === selfId || descendantsOf(units, selfId).has(parentId))) {
      errors.push('Unit induk tidak boleh unit itu sendiri atau sub-unitnya.');
    } else {
      const height = selfId ? subtreeHeight(units, selfId) : 1;
      if (depthOf(units, parentId) + height > MAX_DEPTH) {
        errors.push(`Struktur maksimal ${MAX_DEPTH} tingkat (contoh: MPM → DPM → Komisi).`);
      }
    }
  }

  return {
    errors,
    values: { nama, singkatan, keterangan, parent_id: parentId, urutan },
  };
}

export async function listUnits(_req, res, next) {
  try {
    const units = await fetchAllUnits();
    return res.status(200).json({ status: 'ok', data: units });
  } catch (err) {
    return next(err);
  }
}

export async function createUnit(req, res, next) {
  try {
    const units = await fetchAllUnits();
    const { errors, values } = validatePayload(req.body, units);
    if (errors.length > 0) {
      return res.status(400).json({ status: 'error', message: errors[0], errors });
    }

    // Default urutan: paling akhir di antara saudara satu induk
    let urutan = values.urutan;
    if (urutan === null) {
      const siblings = units.filter((u) => u.parent_id === values.parent_id);
      urutan = siblings.length ? Math.max(...siblings.map((s) => s.urutan)) + 1 : 1;
    }

    const { rows } = await query(
      `INSERT INTO unit_kepengurusan (nama, singkatan, keterangan, parent_id, urutan)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, nama, singkatan, keterangan, parent_id, urutan`,
      [values.nama, values.singkatan, values.keterangan, values.parent_id, urutan]
    );

    return res.status(201).json({
      status: 'ok',
      message: 'Unit berhasil ditambahkan.',
      data: { ...rows[0], jumlah_pengurus: 0 },
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ status: 'error', message: 'Nama unit sudah digunakan.' });
    }
    return next(err);
  }
}

export async function updateUnit(req, res, next) {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ status: 'error', message: 'ID tidak valid.' });
  }

  const client = await pool.connect();
  try {
    const units = await fetchAllUnits(client);
    const existing = units.find((u) => u.id === id);
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Unit tidak ditemukan.' });
    }

    const { errors, values } = validatePayload(req.body, units, id);
    if (errors.length > 0) {
      return res.status(400).json({ status: 'error', message: errors[0], errors });
    }

    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE unit_kepengurusan
       SET nama = $1, singkatan = $2, keterangan = $3, parent_id = $4,
           urutan = $5, updated_at = NOW()
       WHERE id = $6
       RETURNING id, nama, singkatan, keterangan, parent_id, urutan`,
      [
        values.nama,
        values.singkatan,
        values.keterangan,
        values.parent_id,
        values.urutan ?? existing.urutan,
        id,
      ]
    );

    // Sinkronkan nama unit yang tersimpan pada data pengurus
    if (values.nama !== existing.nama) {
      await client.query(
        'UPDATE kepengurusan SET divisi_komisi = $1 WHERE unit_id = $2',
        [values.nama, id]
      );
    }
    await client.query('COMMIT');

    return res.status(200).json({
      status: 'ok',
      message: 'Perubahan unit berhasil disimpan.',
      data: { ...rows[0], jumlah_pengurus: existing.jumlah_pengurus },
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    if (err.code === '23505') {
      return res.status(409).json({ status: 'error', message: 'Nama unit sudah digunakan.' });
    }
    return next(err);
  } finally {
    client.release();
  }
}

export async function deleteUnit(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ status: 'error', message: 'ID tidak valid.' });
    }

    const units = await fetchAllUnits();
    const unit = units.find((u) => u.id === id);
    if (!unit) {
      return res.status(404).json({ status: 'error', message: 'Unit tidak ditemukan.' });
    }

    const children = units.filter((u) => u.parent_id === id);
    if (children.length > 0) {
      return res.status(409).json({
        status: 'error',
        message: `Unit "${unit.nama}" masih memiliki ${children.length} sub-unit. Hapus atau pindahkan sub-unit terlebih dahulu.`,
      });
    }
    if (unit.jumlah_pengurus > 0) {
      return res.status(409).json({
        status: 'error',
        message: `Unit "${unit.nama}" masih memiliki ${unit.jumlah_pengurus} pengurus. Pindahkan atau hapus pengurus tersebut terlebih dahulu.`,
      });
    }

    await query('DELETE FROM unit_kepengurusan WHERE id = $1', [id]);
    return res.status(200).json({ status: 'ok', message: 'Unit berhasil dihapus.' });
  } catch (err) {
    if (err.code === '23503') {
      return res.status(409).json({
        status: 'error',
        message: 'Unit masih digunakan oleh data lain sehingga tidak dapat dihapus.',
      });
    }
    return next(err);
  }
}

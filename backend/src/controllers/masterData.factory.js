import { query } from '../config/db.js';

/**
 * Membuat controller CRUD untuk data master sederhana yang dipakai dokumen lain
 * (bentuk peraturan, lingkup produk hukum). Semua tabel memiliki kolom
 * id, nama, urutan, dan created/updated_at.
 *
 * @param {object} config
 * @param {string} config.table        Nama tabel master.
 * @param {string} config.refTable     Tabel yang mereferensikan master.
 * @param {string} config.refColumn    Kolom FK pada refTable.
 * @param {string} config.label        Label untuk pesan, mis. "Bentuk peraturan".
 * @param {object} config.fields       Kolom tambahan: { nama: { max, enum, default } }.
 */
export function createMasterController({ table, refTable, refColumn, label, fields = {} }) {
  const extraCols = Object.keys(fields);
  const selectCols = ['id', 'nama', ...extraCols, 'urutan'].map((c) => `m.${c}`).join(', ');

  const parseId = (raw) => {
    const id = Number(raw);
    return Number.isInteger(id) && id > 0 ? id : null;
  };

  async function fetchAll() {
    const { rows } = await query(
      `SELECT ${selectCols}, COUNT(r.id)::int AS jumlah
       FROM ${table} m
       LEFT JOIN ${refTable} r ON r.${refColumn} = m.id
       GROUP BY m.id
       ORDER BY m.urutan ASC, m.id ASC`
    );
    return rows;
  }

  function validate(body, all, selfId = null) {
    const errors = [];
    const values = {};

    const nama = String(body?.nama ?? '').trim();
    if (!nama) errors.push(`Nama ${label.toLowerCase()} wajib diisi.`);
    else if (nama.length > 150) errors.push('Nama maksimal 150 karakter.');
    else if (all.some((x) => x.id !== selfId && x.nama.toLowerCase() === nama.toLowerCase())) {
      errors.push(`${label} "${nama}" sudah ada.`);
    }
    values.nama = nama;

    for (const [col, rule] of Object.entries(fields)) {
      let v = body?.[col];
      v = v === undefined || v === null ? rule.default ?? '' : String(v).trim();
      if (rule.enum && !rule.enum.includes(v)) {
        errors.push(`Nilai ${col} tidak valid.`);
      }
      if (rule.max && v.length > rule.max) {
        errors.push(`${col} maksimal ${rule.max} karakter.`);
      }
      values[col] = v;
    }

    const rawUrutan = body?.urutan;
    const urutan =
      rawUrutan === undefined || rawUrutan === null || rawUrutan === '' ? null : Number(rawUrutan);
    if (urutan !== null && (!Number.isInteger(urutan) || urutan < 0 || urutan > 999)) {
      errors.push('Urutan harus berupa angka bulat 0–999.');
    }
    values.urutan = urutan;

    return { errors, values };
  }

  const conflict = (res) =>
    res.status(409).json({ status: 'error', message: `Nama ${label.toLowerCase()} sudah ada.` });

  return {
    async list(_req, res, next) {
      try {
        return res.status(200).json({ status: 'ok', data: await fetchAll() });
      } catch (err) {
        return next(err);
      }
    },

    async create(req, res, next) {
      try {
        const all = await fetchAll();
        const { errors, values } = validate(req.body, all);
        if (errors.length) {
          return res.status(400).json({ status: 'error', message: errors[0], errors });
        }
        const urutan = values.urutan ?? (all.length ? Math.max(...all.map((x) => x.urutan)) + 1 : 1);
        const cols = ['nama', ...extraCols, 'urutan'];
        const params = [values.nama, ...extraCols.map((c) => values[c]), urutan];
        const { rows } = await query(
          `INSERT INTO ${table} (${cols.join(', ')})
           VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')})
           RETURNING id`,
          params
        );
        const created = (await fetchAll()).find((x) => x.id === rows[0].id);
        return res
          .status(201)
          .json({ status: 'ok', message: `${label} berhasil ditambahkan.`, data: created });
      } catch (err) {
        if (err.code === '23505') return conflict(res);
        return next(err);
      }
    },

    async update(req, res, next) {
      try {
        const id = parseId(req.params.id);
        if (!id) return res.status(400).json({ status: 'error', message: 'ID tidak valid.' });

        const all = await fetchAll();
        const existing = all.find((x) => x.id === id);
        if (!existing) {
          return res.status(404).json({ status: 'error', message: `${label} tidak ditemukan.` });
        }
        const { errors, values } = validate(req.body, all, id);
        if (errors.length) {
          return res.status(400).json({ status: 'error', message: errors[0], errors });
        }
        const cols = ['nama', ...extraCols, 'urutan'];
        const params = [
          values.nama,
          ...extraCols.map((c) => values[c]),
          values.urutan ?? existing.urutan,
          id,
        ];
        await query(
          `UPDATE ${table}
           SET ${cols.map((c, i) => `${c} = $${i + 1}`).join(', ')}, updated_at = NOW()
           WHERE id = $${cols.length + 1}`,
          params
        );
        const updated = (await fetchAll()).find((x) => x.id === id);
        return res
          .status(200)
          .json({ status: 'ok', message: `Perubahan ${label.toLowerCase()} berhasil disimpan.`, data: updated });
      } catch (err) {
        if (err.code === '23505') return conflict(res);
        return next(err);
      }
    },

    async remove(req, res, next) {
      try {
        const id = parseId(req.params.id);
        if (!id) return res.status(400).json({ status: 'error', message: 'ID tidak valid.' });

        const existing = (await fetchAll()).find((x) => x.id === id);
        if (!existing) {
          return res.status(404).json({ status: 'error', message: `${label} tidak ditemukan.` });
        }
        if (existing.jumlah > 0) {
          return res.status(409).json({
            status: 'error',
            message: `${label} "${existing.nama}" masih dipakai oleh ${existing.jumlah} dokumen. Pindahkan atau hapus dokumen tersebut terlebih dahulu.`,
          });
        }
        await query(`DELETE FROM ${table} WHERE id = $1`, [id]);
        return res.status(200).json({ status: 'ok', message: `${label} berhasil dihapus.` });
      } catch (err) {
        return next(err);
      }
    },
  };
}

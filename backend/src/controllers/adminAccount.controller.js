import { query } from '../config/db.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

export async function listAdmins(_req, res, next) {
  try {
    const { rows } = await query(
      `
      SELECT id, username, nama, created_at, updated_at
      FROM admin
      ORDER BY id ASC
      `
    );

    return res.status(200).json({
      status: 'ok',
      data: rows,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateMyProfile(req, res, next) {
  try {
    const adminId = req.admin.id;
    const nama = typeof req.body?.nama === 'string' ? req.body.nama.trim() : '';
    const username =
      typeof req.body?.username === 'string'
        ? req.body.username.trim().toLowerCase()
        : '';

    if (!nama || !username) {
      return res.status(400).json({
        status: 'error',
        message: 'Nama lengkap dan username/email wajib diisi.',
      });
    }

    if (nama.length > 150 || username.length > 120) {
      return res.status(400).json({
        status: 'error',
        message: 'Panjang nama atau username melebihi batas maksimal.',
      });
    }

    const duplicate = await query(
      'SELECT id FROM admin WHERE LOWER(username) = LOWER($1) AND id <> $2 LIMIT 1',
      [username, adminId]
    );

    if (duplicate.rowCount > 0) {
      return res.status(409).json({
        status: 'error',
        message: 'Username/email tersebut sudah digunakan oleh akun admin lain.',
      });
    }

    const { rows } = await query(
      `
      UPDATE admin
      SET nama = $1,
          username = $2,
          updated_at = NOW()
      WHERE id = $3
      RETURNING id, username, nama, created_at, updated_at
      `,
      [nama, username, adminId]
    );

    return res.status(200).json({
      status: 'ok',
      message: 'Profil akun Anda berhasil diperbarui.',
      data: rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateMyPassword(req, res, next) {
  try {
    const adminId = req.admin.id;
    const currentPassword =
      typeof req.body?.currentPassword === 'string'
        ? req.body.currentPassword
        : '';
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string'
        ? req.body.confirmPassword
        : '';

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        status: 'error',
        message: 'Seluruh kolom kata sandi wajib diisi.',
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        status: 'error',
        message: 'Kata sandi baru minimal harus terdiri dari 8 karakter.',
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        status: 'error',
        message: 'Konfirmasi kata sandi baru tidak cocok.',
      });
    }

    const { rows } = await query(
      'SELECT id, password_hash FROM admin WHERE id = $1 LIMIT 1',
      [adminId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Akun admin tidak ditemukan.',
      });
    }

    const isMatch = await verifyPassword(currentPassword, rows[0].password_hash);
    if (!isMatch) {
      return res.status(400).json({
        status: 'error',
        message: 'Kata sandi saat ini tidak sesuai.',
      });
    }

    const newHash = await hashPassword(newPassword);
    await query(
      'UPDATE admin SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [newHash, adminId]
    );

    return res.status(200).json({
      status: 'ok',
      message: 'Kata sandi akun berhasil diperbarui.',
    });
  } catch (err) {
    return next(err);
  }
}

export async function createAdmin(req, res, next) {
  try {
    const nama = typeof req.body?.nama === 'string' ? req.body.nama.trim() : '';
    const username =
      typeof req.body?.username === 'string'
        ? req.body.username.trim().toLowerCase()
        : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!nama || !username || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Nama lengkap, username/email, dan kata sandi wajib diisi.',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        status: 'error',
        message: 'Kata sandi minimal harus terdiri dari 8 karakter.',
      });
    }

    const duplicate = await query(
      'SELECT id FROM admin WHERE LOWER(username) = LOWER($1) LIMIT 1',
      [username]
    );

    if (duplicate.rowCount > 0) {
      return res.status(409).json({
        status: 'error',
        message: 'Username/email tersebut sudah terdaftar.',
      });
    }

    const passwordHash = await hashPassword(password);
    const { rows } = await query(
      `
      INSERT INTO admin (nama, username, password_hash)
      VALUES ($1, $2, $3)
      RETURNING id, username, nama, created_at, updated_at
      `,
      [nama, username, passwordHash]
    );

    return res.status(201).json({
      status: 'ok',
      message: 'Akun admin baru berhasil ditambahkan.',
      data: rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateAdminById(req, res, next) {
  try {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({
        status: 'error',
        message: 'ID akun admin tidak valid.',
      });
    }

    const nama = typeof req.body?.nama === 'string' ? req.body.nama.trim() : '';
    const username =
      typeof req.body?.username === 'string'
        ? req.body.username.trim().toLowerCase()
        : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!nama || !username) {
      return res.status(400).json({
        status: 'error',
        message: 'Nama lengkap dan username/email wajib diisi.',
      });
    }

    if (password && password.length < 8) {
      return res.status(400).json({
        status: 'error',
        message: 'Kata sandi baru minimal harus terdiri dari 8 karakter.',
      });
    }

    const duplicate = await query(
      'SELECT id FROM admin WHERE LOWER(username) = LOWER($1) AND id <> $2 LIMIT 1',
      [username, targetId]
    );

    if (duplicate.rowCount > 0) {
      return res.status(409).json({
        status: 'error',
        message: 'Username/email tersebut sudah digunakan oleh akun admin lain.',
      });
    }

    let result;
    if (password) {
      const passwordHash = await hashPassword(password);
      result = await query(
        `
        UPDATE admin
        SET nama = $1,
            username = $2,
            password_hash = $3,
            updated_at = NOW()
        WHERE id = $4
        RETURNING id, username, nama, created_at, updated_at
        `,
        [nama, username, passwordHash, targetId]
      );
    } else {
      result = await query(
        `
        UPDATE admin
        SET nama = $1,
            username = $2,
            updated_at = NOW()
        WHERE id = $3
        RETURNING id, username, nama, created_at, updated_at
        `,
        [nama, username, targetId]
      );
    }

    if (result.rowCount === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Akun admin tidak ditemukan.',
      });
    }

    return res.status(200).json({
      status: 'ok',
      message: 'Data akun admin berhasil diperbarui.',
      data: result.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteAdminById(req, res, next) {
  try {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({
        status: 'error',
        message: 'ID akun admin tidak valid.',
      });
    }

    if (targetId === req.admin.id) {
      return res.status(400).json({
        status: 'error',
        message: 'Anda tidak dapat menghapus akun yang sedang digunakan login.',
      });
    }

    const countResult = await query('SELECT COUNT(*)::int AS total FROM admin');
    if (countResult.rows[0].total <= 1) {
      return res.status(400).json({
        status: 'error',
        message: 'Minimal harus tersisa satu akun admin aktif di dalam sistem.',
      });
    }

    const deleted = await query(
      'DELETE FROM admin WHERE id = $1 RETURNING id, username, nama',
      [targetId]
    );

    if (deleted.rowCount === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Akun admin tidak ditemukan.',
      });
    }

    return res.status(200).json({
      status: 'ok',
      message: `Akun admin "${deleted.rows[0].nama}" berhasil dihapus.`,
    });
  } catch (err) {
    return next(err);
  }
}

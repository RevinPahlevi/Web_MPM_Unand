import crypto from 'node:crypto';
import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import env from '../config/env.js';

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const PDF_MIMES = new Set(['application/pdf']);
const PDF_EXTS = new Set(['.pdf']);

function ensureDirectoryExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function createDiskStorage(subFolder) {
  const destinationDir = path.join(env.upload.rootDir, subFolder);
  ensureDirectoryExists(destinationDir);

  return multer.diskStorage({
    destination: (_req, _file, cb) => {
      ensureDirectoryExists(destinationDir);
      cb(null, destinationDir);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
      cb(null, uniqueName);
    },
  });
}

async function validateFileMagicBytes(filePath, kind) {
  const handle = await fsPromises.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(12);
    const { bytesRead } = await handle.read(buffer, 0, 12, 0);
    if (bytesRead < 4) return false;

    if (kind === 'image') {
      const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
      const isPng =
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47;
      const isWebp =
        bytesRead >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP';
      return isJpeg || isPng || isWebp;
    }

    if (kind === 'pdf') {
      return bytesRead >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
    }

    return false;
  } finally {
    await handle.close();
  }
}

function buildSingleUploadMiddleware({
  fieldName,
  subFolder,
  allowedMimes,
  allowedExts,
  maxSizeMB,
  kind,
  invalidTypeMessage,
}) {
  const uploader = multer({
    storage: createDiskStorage(subFolder),
    limits: {
      fileSize: maxSizeMB * 1024 * 1024,
      files: 1,
    },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (!allowedMimes.has(file.mimetype) || !allowedExts.has(ext)) {
        const error = new Error(invalidTypeMessage);
        error.statusCode = 400;
        return cb(error);
      }
      return cb(null, true);
    },
  }).single(fieldName);

  return (req, res, next) => {
    uploader(req, res, async (err) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            status: 'error',
            message: `Ukuran file terlalu besar. Maksimal ukuran file adalah ${maxSizeMB} MB.`,
          });
        }
        return res.status(err.statusCode || 400).json({
          status: 'error',
          message: err.message || 'Gagal mengunggah file.',
        });
      }

      if (!req.file) {
        return next();
      }

      try {
        const validSignature = await validateFileMagicBytes(req.file.path, kind);
        if (!validSignature) {
          await fsPromises.unlink(req.file.path).catch(() => {});
          return res.status(400).json({
            status: 'error',
            message: invalidTypeMessage,
          });
        }

        // Lampirkan URL publik relatif yang siap disimpan ke database
        req.file.publicUrl = `/uploads/${subFolder}/${req.file.filename}`;
        return next();
      } catch (verifyErr) {
        await fsPromises.unlink(req.file.path).catch(() => {});
        return next(verifyErr);
      }
    });
  };
}

/**
 * Reusable middleware upload gambar lokal (JPG, PNG, WebP).
 * Contoh penggunaan: router.put('/beranda', authMiddleware, uploadImage('gambar_utama'), handler)
 */
export function uploadImage(
  fieldName = 'gambar',
  { maxSizeMB = env.upload.maxImageMB } = {}
) {
  return buildSingleUploadMiddleware({
    fieldName,
    subFolder: 'images',
    allowedMimes: IMAGE_MIMES,
    allowedExts: IMAGE_EXTS,
    maxSizeMB,
    kind: 'image',
    invalidTypeMessage:
      'Format gambar tidak didukung. Hanya file JPG, PNG, atau WebP yang diperbolehkan.',
  });
}

/**
 * Reusable middleware upload beberapa field gambar lokal sekaligus (JPG, PNG, WebP).
 * Contoh: uploadImageFields([{ name: 'gambar_utama', maxCount: 1 }, { name: 'logo_kabinet', maxCount: 1 }])
 */
export function uploadImageFields(
  fields,
  { maxSizeMB = env.upload.maxImageMB } = {}
) {
  const invalidTypeMessage =
    'Format gambar tidak didukung. Hanya file JPG, PNG, atau WebP yang diperbolehkan.';

  const uploader = multer({
    storage: createDiskStorage('images'),
    limits: {
      fileSize: maxSizeMB * 1024 * 1024,
    },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (!IMAGE_MIMES.has(file.mimetype) || !IMAGE_EXTS.has(ext)) {
        const error = new Error(invalidTypeMessage);
        error.statusCode = 400;
        return cb(error);
      }
      return cb(null, true);
    },
  }).fields(fields);

  return (req, res, next) => {
    uploader(req, res, async (err) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            status: 'error',
            message: `Ukuran file terlalu besar. Maksimal ukuran gambar adalah ${maxSizeMB} MB.`,
          });
        }
        return res.status(err.statusCode || 400).json({
          status: 'error',
          message: err.message || 'Gagal mengunggah gambar.',
        });
      }

      if (!req.files || typeof req.files !== 'object') {
        return next();
      }

      const allFiles = Object.values(req.files).flat();
      try {
        for (const file of allFiles) {
          const validSignature = await validateFileMagicBytes(file.path, 'image');
          if (!validSignature) {
            await Promise.all(
              allFiles.map((f) => fsPromises.unlink(f.path).catch(() => {}))
            );
            return res.status(400).json({
              status: 'error',
              message: invalidTypeMessage,
            });
          }
          file.publicUrl = `/uploads/images/${file.filename}`;
        }
        return next();
      } catch (verifyErr) {
        await Promise.all(
          allFiles.map((f) => fsPromises.unlink(f.path).catch(() => {}))
        );
        return next(verifyErr);
      }
    });
  };
}

/**
 * Reusable middleware upload dokumen PDF lokal (untuk modul Undang-Undang Anggota 2).
 * Contoh penggunaan: router.post('/undang-undang', authMiddleware, uploadPdf('file'), handler)
 */
export function uploadPdf(
  fieldName = 'file',
  { maxSizeMB = env.upload.maxPdfMB } = {}
) {
  return buildSingleUploadMiddleware({
    fieldName,
    subFolder: 'documents',
    allowedMimes: PDF_MIMES,
    allowedExts: PDF_EXTS,
    maxSizeMB,
    kind: 'pdf',
    invalidTypeMessage:
      'Format dokumen tidak didukung. Hanya file PDF yang diperbolehkan.',
  });
}

/**
 * Menghapus file lokal di folder uploads secara aman (anti path-traversal).
 */
export async function deleteLocalFile(publicUrl) {
  if (!publicUrl || typeof publicUrl !== 'string') return;
  if (!publicUrl.startsWith('/uploads/')) return;

  const relativePath = publicUrl.replace(/^\/uploads\//, '');
  const resolvedPath = path.resolve(env.upload.rootDir, relativePath);

  if (!resolvedPath.startsWith(env.upload.rootDir)) {
    return;
  }

  await fsPromises.unlink(resolvedPath).catch(() => {});
}

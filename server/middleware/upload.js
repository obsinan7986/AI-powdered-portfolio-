import multer from 'multer';
import { recordSystemLog } from '../utils/systemLog.js';

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_CERT_MIMES  = new Set(['image/jpeg', 'image/png', 'application/pdf']);
const ALLOWED_CV_MIMES    = new Set(['application/pdf']);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;  // 5 MB
const MAX_CERT_BYTES  = 10 * 1024 * 1024; // 10 MB
const MAX_CV_BYTES    = 10 * 1024 * 1024; // 10 MB

const storage = multer.memoryStorage();

const imageUploader = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      const err = new Error('Only JPEG, PNG, and WebP images are allowed.');
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

const certUploader = multer({
  storage,
  limits: { fileSize: MAX_CERT_BYTES, files: 1 },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_CERT_MIMES.has(file.mimetype)) {
      const err = new Error('Only PDF, PNG, and JPG/JPEG files are allowed for certificates.');
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

const cvUploader = multer({
  storage,
  limits: { fileSize: MAX_CV_BYTES, files: 1 },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_CV_MIMES.has(file.mimetype)) {
      const err = new Error('Only PDF files are allowed for CV uploads.');
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

/**
 * Verify magic bytes so renamed or spoofed files are rejected.
 */
export function isValidImageMagicBytes(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;

  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === 'image/png') {
    const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return pngSig.every((byte, idx) => buffer[idx] === byte);
  }

  if (mimeType === 'image/webp') {
    const riff = buffer.subarray(0, 4).toString('ascii') === 'RIFF';
    const webp = buffer.subarray(8, 12).toString('ascii') === 'WEBP';
    return riff && webp;
  }

  return false;
}

export function isValidCertificateMagicBytes(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return false;

  if (mimeType === 'application/pdf') {
    // Allow optional leading whitespace/BOM before %PDF-
    const head = buffer.subarray(0, 64).toString('latin1');
    return head.includes('%PDF-');
  }

  return isValidImageMagicBytes(buffer, mimeType);
}

/**
 * Express middleware wrapping multer single('image') for profile/project images.
 */
export function uploadSingleImage(req, res, next) {
  imageUploader.single('image')(req, res, (err) => {
    if (!err) return next();
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Image file must be 5 MB or smaller.'
      : (err.message || 'Invalid image upload.');
    recordSystemLog({
      level:      'warn',
      source:     'upload',
      message,
      method:     req.method,
      path:       req.originalUrl || req.path,
      statusCode: 400,
    });
    return res.status(err.code === 'LIMIT_FILE_SIZE' ? 400 : (err.status || 400)).json({
      success: false,
      error: message,
    });
  });
}

/**
 * Express middleware wrapping multer single('file') for certificate PDF/PNG/JPG uploads.
 */
export function uploadCertificateFile(req, res, next) {
  certUploader.single('file')(req, res, (err) => {
    if (!err) return next();
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Certificate file must be 10 MB or smaller.'
      : (err.message || 'Invalid certificate file.');
    recordSystemLog({
      level:      'warn',
      source:     'upload',
      message,
      method:     req.method,
      path:       req.originalUrl || req.path,
      statusCode: 400,
    });
    return res.status(err.code === 'LIMIT_FILE_SIZE' ? 400 : (err.status || 400)).json({
      success: false,
      error: message,
    });
  });
}

/**
 * Express middleware wrapping multer single('cv') for PDF-only CV uploads.
 */
export function uploadCvPdf(req, res, next) {
  cvUploader.single('cv')(req, res, (err) => {
    if (!err) return next();
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'CV PDF must be 10 MB or smaller.'
      : (err.message || 'Invalid CV upload.');
    recordSystemLog({
      level:      'warn',
      source:     'upload',
      message,
      method:     req.method,
      path:       req.originalUrl || req.path,
      statusCode: 400,
    });
    return res.status(err.code === 'LIMIT_FILE_SIZE' ? 400 : (err.status || 400)).json({
      success: false,
      error: message,
    });
  });
}

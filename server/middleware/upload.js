import multer from 'multer';

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

const uploader = multer({
  storage,
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      const err = new Error('Only JPEG, PNG, and WebP images are allowed.');
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

/**
 * Verify image magic bytes so renamed non-image files are rejected.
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

/**
 * Express middleware wrapping multer single('image') with clean 400 error handling.
 */
export function uploadSingleImage(req, res, next) {
  uploader.single('image')(req, res, (err) => {
    if (!err) return next();

    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'Image file must be 5 MB or smaller.',
      });
    }
    return res.status(err.status || 400).json({
      success: false,
      error: err.message || 'Invalid image upload.',
    });
  });
}

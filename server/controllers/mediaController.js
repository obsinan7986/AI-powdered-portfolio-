import mongoose from 'mongoose';
import MediaFile from '../models/MediaFile.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { isValidImageMagicBytes } from '../middleware/upload.js';
import { getAllowedOrigins } from '../middleware/csrf.js';
import { recordAudit } from '../utils/audit.js';

// POST /api/admin/media  (admin only + CSRF)
export const uploadMedia = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'Please select an image file to upload.' });
  }

  const { buffer, mimetype, size, originalname } = req.file;
  if (!isValidImageMagicBytes(buffer, mimetype)) {
    return res.status(400).json({
      success: false,
      error: 'Uploaded file content does not match a valid JPEG, PNG, or WebP image.',
    });
  }

  const purpose = ['profile', 'project', 'other'].includes(req.body?.purpose)
    ? req.body.purpose
    : 'other';

  const ext = mimetype === 'image/png' ? 'png' : mimetype === 'image/webp' ? 'webp' : 'jpg';
  const doc = await MediaFile.create({
    filename:     `${purpose}-${Date.now()}.${ext}`,
    originalName: String(originalname || '').slice(0, 120),
    mimeType:     mimetype,
    size,
    purpose,
    data:         buffer,
    uploadedBy:   req.admin?._id || null,
  });

  await recordAudit({
    req,
    admin:    req.admin,
    category: purpose === 'profile' ? 'profile' : purpose === 'project' ? 'project' : 'system',
    action:   'MEDIA_UPLOAD',
    entity:   'MediaFile',
    entityId: doc._id,
    summary:  `Uploaded ${purpose} image (${doc.originalName || doc.filename})`,
  });

  res.status(201).json({
    success: true,
    data: {
      id:           doc._id,
      url:          `/api/media/${doc._id}`,
      mimeType:     doc.mimeType,
      size:         doc.size,
      originalName: doc.originalName,
    },
  });
});

// GET /api/media/:id  (public image serving)
export const getMediaById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).json({ success: false, error: 'Media file not found.' });
  }

  const file = await MediaFile.findById(req.params.id).select('+data');
  if (!file || !file.data) {
    return res.status(404).json({ success: false, error: 'Media file not found.' });
  }

  res.setHeader('Content-Type', file.mimeType);
  res.setHeader('Content-Length', file.size);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

  if (file.mimeType === 'application/pdf') {
    const safeName = (file.originalName || file.filename || 'certificate.pdf').replace(/["\\\r\n]/g, '_');
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    res.removeHeader('X-Frame-Options');
    const frameAncestors = ["'self'", ...getAllowedOrigins()].join(' ');
    res.setHeader('Content-Security-Policy', `frame-ancestors ${frameAncestors}`);
  }

  res.send(file.data);
});

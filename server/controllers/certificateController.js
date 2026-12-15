import Certificate from '../models/Certificate.js';
import MediaFile from '../models/MediaFile.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { isValidCertificateMagicBytes } from '../middleware/upload.js';
import { recordAudit } from '../utils/audit.js';

function pickCertificateFields(body) {
  const fields = {};
  const allowed = [
    'title',
    'subtitle',
    'issuer',
    'orgDetails',
    'issueDate',
    'credentialId',
    'verifyUrl',
    'description',
    'fileUrl',
    'fileMediaId',
    'fileType',
    'fileName',
    'color',
    'emoji',
    'published',
    'order',
  ];
  for (const key of allowed) {
    if (body[key] !== undefined) {
      if (key === 'order') {
        fields.order = Number(body[key]) || 0;
      } else if (key === 'fileMediaId') {
        fields.fileMediaId = body.fileMediaId || null;
      } else {
        fields[key] = body[key];
      }
    }
  }
  return fields;
}

/* ===== PUBLIC ===== */

// GET /api/certificates  (published only)
export const getCertificates = asyncHandler(async (_req, res) => {
  const items = await Certificate.find({ published: { $ne: false } })
    .sort({ order: 1, createdAt: -1 });

  res.json({ success: true, count: items.length, data: items });
});

/* ===== ADMIN ===== */

// GET /api/admin/certificates
export const getAdminCertificates = asyncHandler(async (_req, res) => {
  const items = await Certificate.find().sort({ order: 1, createdAt: -1 });
  res.json({ success: true, count: items.length, data: items });
});

// POST /api/admin/certificates/upload
export const uploadCertificateAsset = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'Please select a PDF, PNG, or JPG file to upload.' });
  }

  const { buffer, mimetype, size, originalname } = req.file;
  if (!isValidCertificateMagicBytes(buffer, mimetype)) {
    return res.status(400).json({
      success: false,
      error: 'File contents do not match a valid PDF, PNG, or JPG/JPEG file.',
    });
  }

  const ext = mimetype === 'application/pdf' ? 'pdf' : mimetype === 'image/png' ? 'png' : 'jpg';
  const fileDoc = await MediaFile.create({
    filename:     `certificate-${Date.now()}.${ext}`,
    originalName: String(originalname || '').slice(0, 120),
    mimeType:     mimetype,
    size,
    purpose:      'certificate',
    data:         buffer,
    uploadedBy:   req.admin?._id || null,
  });

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'certificate',
    action:   'CERTIFICATE_FILE_UPLOAD',
    entity:   'MediaFile',
    entityId: fileDoc._id,
    summary:  `Uploaded certificate file (${fileDoc.originalName || fileDoc.filename})`,
  });

  res.status(201).json({
    success: true,
    data: {
      id:       fileDoc._id,
      url:      `/api/media/${fileDoc._id}`,
      fileType: mimetype === 'application/pdf' ? 'pdf' : 'image',
      fileName: fileDoc.originalName || fileDoc.filename,
      mimeType: fileDoc.mimeType,
      size:     fileDoc.size,
    },
  });
});

// POST /api/admin/certificates
export const createCertificate = asyncHandler(async (req, res) => {
  const item = await Certificate.create(pickCertificateFields(req.body));

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'certificate',
    action:   'CERTIFICATE_CREATE',
    entity:   'Certificate',
    entityId: item._id,
    summary:  `Added certificate "${item.title}" (${item.issuer})`,
  });

  res.status(201).json({ success: true, data: item });
});

// PUT /api/admin/certificates/:id
export const updateCertificate = asyncHandler(async (req, res) => {
  const existing = await Certificate.findById(req.params.id);
  if (!existing) return res.status(404).json({ success: false, error: 'Certificate not found.' });

  const oldMediaId = existing.fileMediaId ? String(existing.fileMediaId) : null;
  const updates = pickCertificateFields(req.body);

  Object.assign(existing, updates);
  await existing.save();

  const newMediaId = existing.fileMediaId ? String(existing.fileMediaId) : null;
  if (oldMediaId && oldMediaId !== newMediaId) {
    await MediaFile.findByIdAndDelete(oldMediaId).catch(() => {});
  }

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'certificate',
    action:   'CERTIFICATE_UPDATE',
    entity:   'Certificate',
    entityId: existing._id,
    summary:  `Updated certificate "${existing.title}"`,
  });

  res.json({ success: true, data: existing });
});

// PATCH /api/admin/certificates/reorder
export const reorderCertificates = asyncHandler(async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  if (items.length === 0) {
    return res.status(400).json({ success: false, error: 'Items array is required.' });
  }

  await Certificate.bulkWrite(
    items.map((item) => ({
      updateOne: {
        filter: { _id: item.id },
        update: { $set: { order: Number(item.order) || 0 } },
      },
    }))
  );

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'certificate',
    action:   'CERTIFICATE_REORDER',
    entity:   'Certificate',
    summary:  `Reordered ${items.length} certificate(s)`,
  });

  const updated = await Certificate.find().sort({ order: 1, createdAt: -1 });
  res.json({ success: true, data: updated });
});

// DELETE /api/admin/certificates/:id
export const deleteCertificate = asyncHandler(async (req, res) => {
  const item = await Certificate.findByIdAndDelete(req.params.id);
  if (!item) return res.status(404).json({ success: false, error: 'Certificate not found.' });

  if (item.fileMediaId) {
    await MediaFile.findByIdAndDelete(item.fileMediaId).catch(() => {});
  }

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'certificate',
    action:   'CERTIFICATE_DELETE',
    entity:   'Certificate',
    entityId: item._id,
    summary:  `Deleted certificate "${item.title}"`,
  });

  res.json({ success: true, message: 'Certificate deleted.' });
});

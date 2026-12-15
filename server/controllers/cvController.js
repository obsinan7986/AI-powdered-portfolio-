import CvDocument from '../models/CvDocument.js';
import SiteSettings from '../models/SiteSettings.js';
import Stats from '../models/Stats.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { isValidCertificateMagicBytes } from '../middleware/upload.js';
import { getAllowedOrigins } from '../middleware/csrf.js';
import { recordAudit } from '../utils/audit.js';

function streamPdf(res, doc, { inline = false } = {}) {
  const safeName = (doc.originalName || doc.title || 'Obsa_Tesfaye_CV.pdf')
    .replace(/["\\\r\n]/g, '_')
    .replace(/\.pdf$/i, '') + '.pdf';

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Length', doc.size);
  res.setHeader('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename="${safeName}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Cache-Control', 'no-store');

  if (inline) {
    res.removeHeader('X-Frame-Options');
    const frameAncestors = ["'self'", ...getAllowedOrigins()].join(' ');
    res.setHeader('Content-Security-Policy', `frame-ancestors ${frameAncestors}`);
  }

  res.send(doc.data);
}

/* ===== PUBLIC ===== */

// GET /api/cv/active
export const getActiveCvInfo = asyncHandler(async (_req, res) => {
  const [settings, activeCv, totalCount] = await Promise.all([
    SiteSettings.getGlobal(),
    CvDocument.findOne({ isActive: true }).select('-data').lean(),
    CvDocument.countDocuments(),
  ]);

  res.json({
    success: true,
    data: {
      enabled:       settings.publicCvEnabled,
      buttonLabel:   settings.cvButtonLabel || 'Download CV',
      hasUploadedCv: Boolean(activeCv),
      hasAnyCvInDb:  totalCount > 0,
      cv: activeCv
        ? {
            _id:          activeCv._id,
            title:        activeCv.title,
            originalName: activeCv.originalName,
            size:         activeCv.size,
            version:      activeCv.version,
            updatedAt:    activeCv.updatedAt,
            downloadUrl:  '/api/cv/download',
          }
        : null,
    },
  });
});

// GET /api/cv/download  (public — serves ONLY the active published CV)
export const downloadActiveCv = asyncHandler(async (req, res) => {
  const settings = await SiteSettings.getGlobal();
  if (!settings.publicCvEnabled) {
    return res.status(404).json({ success: false, error: 'CV download is currently unavailable.' });
  }

  const activeCv = await CvDocument.findOne({ isActive: true }).select('+data');
  if (!activeCv || !activeCv.data) {
    return res.status(404).json({ success: false, error: 'No active CV is available for download.' });
  }

  const inline = req.query.preview === '1' || req.query.preview === 'true';
  if (!inline) {
    await Promise.all([
      Stats.increment('cvDownloads', 1).catch(() => {}),
      CvDocument.updateOne({ _id: activeCv._id }, { $inc: { downloads: 1 } }).catch(() => {}),
    ]);
  }

  streamPdf(res, activeCv, { inline });
});

// GET /api/cv/file/:id  (public access control check for specific CV versions)
export const getPublicCvById = asyncHandler(async (req, res) => {
  const [settings, cv] = await Promise.all([
    SiteSettings.getGlobal(),
    CvDocument.findById(req.params.id).select('+data'),
  ]);

  if (!cv || !settings.publicCvEnabled) {
    return res.status(404).json({ success: false, error: 'CV not found.' });
  }

  if (!cv.isActive && !settings.allowOldCvAccess) {
    return res.status(403).json({ success: false, error: 'Old CV versions are not publicly accessible.' });
  }

  await Promise.all([
    Stats.increment('cvDownloads', 1).catch(() => {}),
    CvDocument.updateOne({ _id: cv._id }, { $inc: { downloads: 1 } }).catch(() => {}),
  ]);

  streamPdf(res, cv, { inline: false });
});

/* ===== ADMIN ===== */

// GET /api/admin/cv
export const getAdminCvs = asyncHandler(async (_req, res) => {
  const [cvs, settings, stats] = await Promise.all([
    CvDocument.find().select('-data').sort({ isActive: -1, version: -1, createdAt: -1 }).lean(),
    SiteSettings.getGlobal(),
    Stats.getGlobal(),
  ]);

  const activeCv = cvs.find((c) => c.isActive) || null;

  res.json({
    success: true,
    data: {
      cvs,
      activeCv,
      settings: {
        publicCvEnabled:  settings.publicCvEnabled,
        cvButtonLabel:    settings.cvButtonLabel,
        allowOldCvAccess: settings.allowOldCvAccess,
      },
      totalDownloads: stats.cvDownloads || 0,
    },
  });
});

// POST /api/admin/cv/upload
export const uploadCv = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'Please select a PDF file to upload.' });
  }

  const { buffer, mimetype, size, originalname } = req.file;
  if (!isValidCertificateMagicBytes(buffer, 'application/pdf') || mimetype !== 'application/pdf') {
    return res.status(400).json({
      success: false,
      error: 'Uploaded file is not a valid PDF document.',
    });
  }

  const replaceExisting = req.body?.replaceExisting === 'true' || req.body?.replaceExisting === true;
  const existingActive  = await CvDocument.findOne({ isActive: true }).select('-data');
  const latestVersion   = await CvDocument.findOne().sort({ version: -1 }).select('version').lean();
  const nextVersion     = (latestVersion?.version || 0) + 1;

  const title = (req.body?.title || '').trim() || originalname.replace(/\.pdf$/i, '') || `CV v${nextVersion}`;

  // Deactivate previous active CVs
  await CvDocument.updateMany({ isActive: true }, { $set: { isActive: false } });

  const doc = await CvDocument.create({
    title:        title.slice(0, 160),
    originalName: String(originalname || `cv-v${nextVersion}.pdf`).slice(0, 160),
    mimeType:     'application/pdf',
    size,
    data:         buffer,
    version:      nextVersion,
    isActive:     true,
    uploadedBy:   req.admin?._id || null,
  });

  if (replaceExisting && existingActive) {
    await CvDocument.findByIdAndDelete(existingActive._id).catch(() => {});
  }

  const isReplacement = Boolean(existingActive);
  await recordAudit({
    req,
    admin:    req.admin,
    category: 'cv',
    action:   isReplacement ? 'CV_REPLACE' : 'CV_UPLOAD',
    entity:   'CvDocument',
    entityId: doc._id,
    summary:  isReplacement
      ? `Replaced active CV with "${doc.originalName}" (v${doc.version})`
      : `Uploaded CV "${doc.originalName}" (v${doc.version})`,
  });

  const safeDoc = doc.toObject();
  delete safeDoc.data;

  res.status(201).json({
    success: true,
    replaced: isReplacement,
    message: isReplacement
      ? 'CV replaced successfully and set as active.'
      : 'CV uploaded successfully and set as active.',
    data: safeDoc,
  });
});

// PATCH /api/admin/cv/:id/activate
export const activateCv = asyncHandler(async (req, res) => {
  const cv = await CvDocument.findById(req.params.id).select('-data');
  if (!cv) return res.status(404).json({ success: false, error: 'CV record not found.' });

  await CvDocument.updateMany({ _id: { $ne: cv._id } }, { $set: { isActive: false } });
  cv.isActive = true;
  await cv.save();

  await recordAudit({
    admin:    req.admin,
    category: 'cv',
    action:   'CV_ACTIVATE',
    entity:   'CvDocument',
    entityId: cv._id,
    summary:  `Set "${cv.originalName}" (v${cv.version}) as active public CV`,
  });

  res.json({ success: true, data: cv });
});

// PATCH /api/admin/cv/settings
export const updateCvSettings = asyncHandler(async (req, res) => {
  const settings = await SiteSettings.getGlobal();

  if (req.body.publicCvEnabled !== undefined) {
    settings.publicCvEnabled = Boolean(req.body.publicCvEnabled);
  }
  if (req.body.cvButtonLabel !== undefined && String(req.body.cvButtonLabel).trim()) {
    settings.cvButtonLabel = String(req.body.cvButtonLabel).trim().slice(0, 60);
  }
  if (req.body.allowOldCvAccess !== undefined) {
    settings.allowOldCvAccess = Boolean(req.body.allowOldCvAccess);
  }

  await settings.save();

  await recordAudit({
    admin:    req.admin,
    category: 'cv',
    action:   'CV_SETTINGS_UPDATE',
    entity:   'SiteSettings',
    entityId: settings._id,
    summary:  `Updated public CV settings (button ${settings.publicCvEnabled ? 'enabled' : 'hidden'})`,
  });

  res.json({
    success: true,
    data: {
      publicCvEnabled:  settings.publicCvEnabled,
      cvButtonLabel:    settings.cvButtonLabel,
      allowOldCvAccess: settings.allowOldCvAccess,
    },
  });
});

// GET /api/admin/cv/:id/file  (admin preview or download of any CV version)
export const getAdminCvFile = asyncHandler(async (req, res) => {
  const cv = await CvDocument.findById(req.params.id).select('+data');
  if (!cv || !cv.data) {
    return res.status(404).json({ success: false, error: 'CV file not found.' });
  }

  const inline = req.query.inline === '1' || req.query.inline === 'true';
  streamPdf(res, cv, { inline });
});

// DELETE /api/admin/cv/:id
export const deleteCv = asyncHandler(async (req, res) => {
  const cv = await CvDocument.findByIdAndDelete(req.params.id).select('-data');
  if (!cv) return res.status(404).json({ success: false, error: 'CV record not found.' });

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'cv',
    action:   'CV_DELETE',
    entity:   'CvDocument',
    entityId: cv._id,
    summary:  `Deleted CV "${cv.originalName}" (v${cv.version})`,
  });

  res.json({ success: true, message: 'CV deleted successfully.' });
});

import Profile from '../models/Profile.js';
import MediaFile from '../models/MediaFile.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { isValidImageMagicBytes } from '../middleware/upload.js';
import { recordAudit } from '../utils/audit.js';

function pickProfileFields(body) {
  const fields = {};
  const allowed = [
    'fullName',
    'professionalTitle',
    'aboutMe',
    'profilePhoto',
    'phone',
    'email',
    'location',
    'linkedinUrl',
    'githubUrl',
    'telegramUrl',
    'availability',
    'openToWork',
    'taglines',
    'languages',
  ];
  for (const key of allowed) {
    if (body[key] !== undefined) {
      fields[key] = body[key];
    }
  }
  return fields;
}

/* ===== PUBLIC ===== */

// GET /api/profile
export const getPublicProfile = asyncHandler(async (_req, res) => {
  const profile = await Profile.getOrCreateDefault();
  res.json({ success: true, data: profile });
});

/* ===== ADMIN ===== */

// GET /api/admin/profile
export const getAdminProfile = asyncHandler(async (_req, res) => {
  const profile = await Profile.getOrCreateDefault();
  res.json({ success: true, data: profile });
});

// PUT /api/admin/profile
export const updateProfile = asyncHandler(async (req, res) => {
  await Profile.getOrCreateDefault();

  const updates = pickProfileFields(req.body);
  if (typeof updates.availability === 'string') {
    const lower = updates.availability.toLowerCase();
    if (updates.openToWork === undefined) {
      updates.openToWork = !lower.includes('unavailable') && !lower.includes('not available');
    }
  }

  const profile = await Profile.findOneAndUpdate(
    { key: 'main' },
    { $set: updates },
    { new: true, runValidators: true }
  );

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'profile',
    action:   'PROFILE_UPDATE',
    entity:   'Profile',
    entityId: profile._id,
    summary:  `Updated portfolio profile (${profile.fullName})`,
  });

  res.json({ success: true, data: profile });
});

// POST /api/admin/profile/photo
export const uploadProfilePhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'Please select a profile photo to upload.' });
  }

  const { buffer, mimetype, size, originalname } = req.file;
  if (!isValidImageMagicBytes(buffer, mimetype)) {
    return res.status(400).json({
      success: false,
      error: 'Uploaded file content does not match a valid JPEG, PNG, or WebP image.',
    });
  }

  await Profile.getOrCreateDefault();

  const ext = mimetype === 'image/png' ? 'png' : mimetype === 'image/webp' ? 'webp' : 'jpg';
  const fileDoc = await MediaFile.create({
    filename:     `profile-${Date.now()}.${ext}`,
    originalName: String(originalname || '').slice(0, 120),
    mimeType:     mimetype,
    size,
    purpose:      'profile',
    data:         buffer,
    uploadedBy:   req.admin?._id || null,
  });

  const photoUrl = `/api/media/${fileDoc._id}`;
  const profile = await Profile.findOneAndUpdate(
    { key: 'main' },
    { $set: { profilePhoto: photoUrl } },
    { new: true }
  );

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'profile',
    action:   'PROFILE_PHOTO_UPDATE',
    entity:   'Profile',
    entityId: profile._id,
    summary:  `Updated profile photo (${fileDoc.originalName || fileDoc.filename})`,
  });

  res.status(201).json({
    success: true,
    photoUrl,
    data: profile,
  });
});

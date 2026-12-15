import Experience from '../models/Experience.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { recordAudit } from '../utils/audit.js';

function pickExperienceFields(body) {
  const fields = {};
  const allowed = [
    'title', 'focus', 'company', 'location',
    'startDate', 'endDate', 'type', 'highlights', 'order',
  ];
  for (const key of allowed) {
    if (body[key] !== undefined) fields[key] = body[key];
  }
  return fields;
}

/* ===== PUBLIC ===== */

// GET /api/experience
export const getExperience = asyncHandler(async (_req, res) => {
  const items = await Experience.find().sort({ order: 1, createdAt: -1 });
  res.json({ success: true, count: items.length, data: items });
});

/* ===== ADMIN ===== */

// POST /api/admin/experience
export const createExperience = asyncHandler(async (req, res) => {
  const item = await Experience.create(pickExperienceFields(req.body));
  await recordAudit({
    req,
    admin:    req.admin,
    category: 'experience',
    action:   'EXPERIENCE_CREATE',
    entity:   'Experience',
    entityId: item._id,
    summary:  `Added experience "${item.title}" at ${item.company}`,
  });
  res.status(201).json({ success: true, data: item });
});

// PUT /api/admin/experience/:id
export const updateExperience = asyncHandler(async (req, res) => {
  const item = await Experience.findByIdAndUpdate(
    req.params.id,
    pickExperienceFields(req.body),
    { new: true, runValidators: true }
  );
  if (!item) return res.status(404).json({ success: false, error: 'Experience entry not found.' });
  await recordAudit({
    req,
    admin:    req.admin,
    category: 'experience',
    action:   'EXPERIENCE_UPDATE',
    entity:   'Experience',
    entityId: item._id,
    summary:  `Updated experience "${item.title}"`,
  });
  res.json({ success: true, data: item });
});

// DELETE /api/admin/experience/:id
export const deleteExperience = asyncHandler(async (req, res) => {
  const item = await Experience.findByIdAndDelete(req.params.id);
  if (!item) return res.status(404).json({ success: false, error: 'Experience entry not found.' });
  await recordAudit({
    req,
    admin:    req.admin,
    category: 'experience',
    action:   'EXPERIENCE_DELETE',
    entity:   'Experience',
    entityId: item._id,
    summary:  `Deleted experience "${item.title}"`,
  });
  res.json({ success: true, message: 'Experience entry deleted.' });
});

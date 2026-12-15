import Education from '../models/Education.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { recordAudit } from '../utils/audit.js';

function pickEducationFields(body) {
  const fields = {};
  const allowed = [
    'institution',
    'degree',
    'department',
    'academicLevel',
    'location',
    'startYear',
    'graduationYear',
    'description',
    'status',
    'published',
    'order',
  ];
  for (const key of allowed) {
    if (body[key] !== undefined) {
      fields[key] = key === 'order' ? Number(body[key]) || 0 : body[key];
    }
  }
  return fields;
}

/* ===== PUBLIC ===== */

// GET /api/education  (published only, chronological order)
export const getEducation = asyncHandler(async (_req, res) => {
  const items = await Education.find({ published: { $ne: false } })
    .sort({ order: 1, startYear: -1, createdAt: -1 });

  res.json({ success: true, count: items.length, data: items });
});

/* ===== ADMIN ===== */

// GET /api/admin/education
export const getAdminEducation = asyncHandler(async (_req, res) => {
  const items = await Education.find().sort({ order: 1, startYear: -1, createdAt: -1 });
  res.json({ success: true, count: items.length, data: items });
});

// POST /api/admin/education
export const createEducation = asyncHandler(async (req, res) => {
  const item = await Education.create(pickEducationFields(req.body));

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'education',
    action:   'EDUCATION_CREATE',
    entity:   'Education',
    entityId: item._id,
    summary:  `Added education "${item.degree}" at ${item.institution}`,
  });

  res.status(201).json({ success: true, data: item });
});

// PUT /api/admin/education/:id
export const updateEducation = asyncHandler(async (req, res) => {
  const item = await Education.findByIdAndUpdate(
    req.params.id,
    pickEducationFields(req.body),
    { new: true, runValidators: true }
  );
  if (!item) return res.status(404).json({ success: false, error: 'Education record not found.' });

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'education',
    action:   'EDUCATION_UPDATE',
    entity:   'Education',
    entityId: item._id,
    summary:  `Updated education "${item.degree}" at ${item.institution}`,
  });

  res.json({ success: true, data: item });
});

// PATCH /api/admin/education/reorder
export const reorderEducation = asyncHandler(async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  if (items.length === 0) {
    return res.status(400).json({ success: false, error: 'Items array is required.' });
  }

  await Education.bulkWrite(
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
    category: 'education',
    action:   'EDUCATION_REORDER',
    entity:   'Education',
    summary:  `Reordered ${items.length} education record(s)`,
  });

  const updated = await Education.find().sort({ order: 1, startYear: -1, createdAt: -1 });
  res.json({ success: true, data: updated });
});

// DELETE /api/admin/education/:id
export const deleteEducation = asyncHandler(async (req, res) => {
  const item = await Education.findByIdAndDelete(req.params.id);
  if (!item) return res.status(404).json({ success: false, error: 'Education record not found.' });

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'education',
    action:   'EDUCATION_DELETE',
    entity:   'Education',
    entityId: item._id,
    summary:  `Deleted education "${item.degree}" at ${item.institution}`,
  });

  res.json({ success: true, message: 'Education record deleted.' });
});

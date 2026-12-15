import Skill from '../models/Skill.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { recordAudit } from '../utils/audit.js';

function pickSkillFields(body) {
  const fields = {};
  for (const key of ['name', 'category', 'level', 'icon', 'order', 'enabled']) {
    if (body[key] !== undefined) {
      if (key === 'level') {
        fields.level = body.level === '' || body.level === null ? null : Number(body.level);
      } else if (key === 'order') {
        fields.order = Number(body.order) || 0;
      } else {
        fields[key] = body[key];
      }
    }
  }
  return fields;
}

/* ===== PUBLIC ===== */

// GET /api/skills
// Returns enabled skills grouped by category
export const getSkills = asyncHandler(async (_req, res) => {
  const skills = await Skill.find({ enabled: { $ne: false } }).sort({ order: 1, category: 1, createdAt: 1 });

  const grouped = skills.reduce((acc, skill) => {
    if (!acc[skill.category]) acc[skill.category] = [];
    acc[skill.category].push(skill);
    return acc;
  }, {});

  res.json({ success: true, count: skills.length, data: skills, grouped });
});

/* ===== ADMIN ===== */

// GET /api/admin/skills
export const getAdminSkills = asyncHandler(async (_req, res) => {
  const skills = await Skill.find().sort({ order: 1, category: 1, createdAt: 1 });
  res.json({ success: true, count: skills.length, data: skills });
});

// POST /api/admin/skills
export const createSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.create(pickSkillFields(req.body));

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'skill',
    action:   'SKILL_CREATE',
    entity:   'Skill',
    entityId: skill._id,
    summary:  `Added skill "${skill.name}" (${skill.category})`,
  });

  res.status(201).json({ success: true, data: skill });
});

// PUT /api/admin/skills/:id
export const updateSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.findByIdAndUpdate(req.params.id, pickSkillFields(req.body), {
    new: true,
    runValidators: true,
  });
  if (!skill) return res.status(404).json({ success: false, error: 'Skill not found.' });

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'skill',
    action:   'SKILL_UPDATE',
    entity:   'Skill',
    entityId: skill._id,
    summary:  `Updated skill "${skill.name}"`,
  });

  res.json({ success: true, data: skill });
});

// PATCH /api/admin/skills/reorder
export const reorderSkills = asyncHandler(async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  if (items.length === 0) {
    return res.status(400).json({ success: false, error: 'Items array is required.' });
  }

  await Skill.bulkWrite(
    items.map((item) => ({
      updateOne: {
        filter: { _id: item.id },
        update: { $set: { order: Number(item.order) || 0 } },
      },
    }))
  );

  await recordAudit({
    admin:    req.admin,
    category: 'skill',
    action:   'SKILL_REORDER',
    entity:   'Skill',
    summary:  `Reordered ${items.length} skill(s)`,
  });

  const skills = await Skill.find().sort({ order: 1, category: 1, createdAt: 1 });
  res.json({ success: true, data: skills });
});

// DELETE /api/admin/skills/:id
export const deleteSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.findByIdAndDelete(req.params.id);
  if (!skill) return res.status(404).json({ success: false, error: 'Skill not found.' });

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'skill',
    action:   'SKILL_DELETE',
    entity:   'Skill',
    entityId: skill._id,
    summary:  `Deleted skill "${skill.name}"`,
  });

  res.json({ success: true, message: 'Skill deleted.' });
});

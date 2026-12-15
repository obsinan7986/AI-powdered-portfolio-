import Skill from '../models/Skill.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { recordAudit } from '../utils/audit.js';

function pickSkillFields(body) {
  const fields = {};
  for (const key of ['name', 'category', 'level', 'icon', 'order']) {
    if (body[key] !== undefined) fields[key] = body[key];
  }
  return fields;
}

/* ===== PUBLIC ===== */

// GET /api/skills
// Returns skills grouped by category
export const getSkills = asyncHandler(async (_req, res) => {
  const skills = await Skill.find().sort({ category: 1, order: 1 });

  // Group by category
  const grouped = skills.reduce((acc, skill) => {
    if (!acc[skill.category]) acc[skill.category] = [];
    acc[skill.category].push(skill);
    return acc;
  }, {});

  res.json({ success: true, count: skills.length, data: skills, grouped });
});

/* ===== ADMIN ===== */

// POST /api/admin/skills
export const createSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.create(pickSkillFields(req.body));

  await recordAudit({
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
    admin:    req.admin,
    category: 'skill',
    action:   'SKILL_UPDATE',
    entity:   'Skill',
    entityId: skill._id,
    summary:  `Updated skill "${skill.name}"`,
  });

  res.json({ success: true, data: skill });
});

// DELETE /api/admin/skills/:id
export const deleteSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.findByIdAndDelete(req.params.id);
  if (!skill) return res.status(404).json({ success: false, error: 'Skill not found.' });

  await recordAudit({
    admin:    req.admin,
    category: 'skill',
    action:   'SKILL_DELETE',
    entity:   'Skill',
    entityId: skill._id,
    summary:  `Deleted skill "${skill.name}"`,
  });

  res.json({ success: true, message: 'Skill deleted.' });
});

import Project from '../models/Project.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { recordAudit } from '../utils/audit.js';

function pickProjectFields(body) {
  const fields = {};
  const allowed = [
    'title',
    'slug',
    'shortDescription',
    'description',
    'category',
    'techStack',
    'liveUrl',
    'githubUrl',
    'image',
    'featured',
    'published',
    'order',
  ];
  for (const key of allowed) {
    if (body[key] !== undefined) {
      if (key === 'order') {
        fields.order = Number(body.order) || 0;
      } else {
        fields[key] = body[key];
      }
    }
  }
  return fields;
}

/* ===== PUBLIC ===== */

// GET /api/projects
export const getProjects = asyncHandler(async (req, res) => {
  const { category, featured } = req.query;
  const filter = { published: { $ne: false } };

  if (typeof category === 'string' && category !== 'all') filter.category = category;
  if (featured === 'true') filter.featured = true;

  const projects = await Project.find(filter).sort({ order: 1, createdAt: -1 });
  res.json({ success: true, count: projects.length, data: projects });
});

// GET /api/projects/:slug
export const getProjectBySlug = asyncHandler(async (req, res) => {
  const project = await Project.findOne({
    slug: String(req.params.slug || ''),
    published: { $ne: false },
  });
  if (!project) {
    return res.status(404).json({ success: false, error: 'Project not found.' });
  }
  res.json({ success: true, data: project });
});

/* ===== ADMIN ===== */

// GET /api/admin/projects
export const getAdminProjects = asyncHandler(async (_req, res) => {
  const projects = await Project.find().sort({ order: 1, createdAt: -1 });
  res.json({ success: true, count: projects.length, data: projects });
});

// POST /api/admin/projects
export const createProject = asyncHandler(async (req, res) => {
  const project = await Project.create(pickProjectFields(req.body));

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'project',
    action:   'PROJECT_CREATE',
    entity:   'Project',
    entityId: project._id,
    summary:  `Created project "${project.title}"`,
  });

  res.status(201).json({ success: true, data: project });
});

// PUT /api/admin/projects/:id
export const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json({ success: false, error: 'Project not found.' });

  const updates = pickProjectFields(req.body);
  Object.assign(project, updates);
  await project.save();

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'project',
    action:   'PROJECT_UPDATE',
    entity:   'Project',
    entityId: project._id,
    summary:  `Updated project "${project.title}"`,
  });

  res.json({ success: true, data: project });
});

// PATCH /api/admin/projects/reorder
export const reorderProjects = asyncHandler(async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  if (items.length === 0) {
    return res.status(400).json({ success: false, error: 'Items array is required.' });
  }

  await Project.bulkWrite(
    items.map((item) => ({
      updateOne: {
        filter: { _id: item.id },
        update: { $set: { order: Number(item.order) || 0 } },
      },
    }))
  );

  await recordAudit({
    admin:    req.admin,
    category: 'project',
    action:   'PROJECT_REORDER',
    entity:   'Project',
    summary:  `Reordered ${items.length} project(s)`,
  });

  const projects = await Project.find().sort({ order: 1, createdAt: -1 });
  res.json({ success: true, data: projects });
});

// DELETE /api/admin/projects/:id
export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findByIdAndDelete(req.params.id);
  if (!project) return res.status(404).json({ success: false, error: 'Project not found.' });

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'project',
    action:   'PROJECT_DELETE',
    entity:   'Project',
    entityId: project._id,
    summary:  `Deleted project "${project.title}"`,
  });

  res.json({ success: true, message: 'Project deleted.' });
});

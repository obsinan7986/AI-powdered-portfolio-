import mongoose from 'mongoose';
import AuditLog from '../models/AuditLog.js';
import SystemLog from '../models/SystemLog.js';
import Admin from '../models/Admin.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { recordSystemLog } from '../utils/systemLog.js';

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildDateFilter(startDate, endDate) {
  const range = {};
  if (startDate) {
    const start = new Date(startDate);
    if (!Number.isNaN(start.getTime())) range.$gte = start;
  }
  if (endDate) {
    const end = new Date(endDate);
    if (!Number.isNaN(end.getTime())) {
      // Include full end day if YYYY-MM-DD
      if (String(endDate).length <= 10) {
        end.setHours(23, 59, 59, 999);
      }
      range.$lte = end;
    }
  }
  return Object.keys(range).length > 0 ? range : null;
}

function escapeCsvCell(value) {
  let str = String(value ?? '');
  // Prevent CSV formula injection in Excel/Sheets
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

/* ===== AUDIT LOGS ===== */

function buildAuditQuery(queryParams) {
  const { search, module: mod, action, result, adminId, startDate, endDate } = queryParams;
  const filter = {};

  if (typeof mod === 'string' && mod && mod !== 'all') filter.category = mod;
  if (typeof action === 'string' && action && action !== 'all') filter.action = action;
  if (typeof result === 'string' && result && result !== 'all') filter.result = result;
  if (typeof adminId === 'string' && adminId && adminId !== 'all') {
    if (mongoose.Types.ObjectId.isValid(adminId)) {
      filter.adminId = adminId;
    } else {
      filter._id = null;
    }
  }

  const dateRange = buildDateFilter(startDate, endDate);
  if (dateRange) filter.createdAt = dateRange;

  if (typeof search === 'string' && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { action: rx },
      { summary: rx },
      { entity: rx },
      { actorName: rx },
      { actorEmail: rx },
    ];
  }

  return filter;
}

// GET /api/admin/audit-logs
export const getAuditLogs = asyncHandler(async (req, res) => {
  const page  = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip  = (page - 1) * limit;

  const filter = buildAuditQuery(req.query);

  const [logs, total, distinctActions, distinctModules, admins] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(filter),
    AuditLog.distinct('action'),
    AuditLog.distinct('category'),
    Admin.find().select('_id name email').lean(),
  ]);

  res.json({
    success: true,
    data: logs,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    filterOptions: {
      actions: distinctActions.sort(),
      modules: distinctModules.sort(),
      admins,
    },
  });
});

// GET /api/admin/audit-logs/export
export const exportAuditLogsCsv = asyncHandler(async (req, res) => {
  const filter = buildAuditQuery(req.query);
  const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(5000).lean();

  const header = [
    'Log ID',
    'Timestamp',
    'Admin ID',
    'Administrator',
    'Admin Email',
    'Module',
    'Action',
    'Result',
    'Entity',
    'Record ID',
    'IP Address',
    'Description',
  ].join(',');

  const rows = logs.map((l) =>
    [
      escapeCsvCell(l._id),
      escapeCsvCell(new Date(l.createdAt).toISOString()),
      escapeCsvCell(l.adminId || ''),
      escapeCsvCell(l.actorName || ''),
      escapeCsvCell(l.actorEmail || ''),
      escapeCsvCell(l.category),
      escapeCsvCell(l.action),
      escapeCsvCell(l.result || 'success'),
      escapeCsvCell(l.entity || ''),
      escapeCsvCell(l.entityId || ''),
      escapeCsvCell(l.ip || ''),
      escapeCsvCell(l.summary || ''),
    ].join(',')
  );

  const csv = [header, ...rows].join('\r\n');
  const dateTag = new Date().toISOString().slice(0, 10);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="audit-logs-${dateTag}.csv"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.send(csv);
});

// Append-only guard: reject any PUT/PATCH/DELETE on audit logs
export const rejectAuditMutation = asyncHandler(async (req, res) => {
  await recordSystemLog({
    level:      'warn',
    source:     'auth',
    message:    'Blocked attempt to modify or delete append-only audit logs',
    method:     req.method,
    path:       req.originalUrl || req.path,
    statusCode: 403,
  });

  return res.status(403).json({
    success: false,
    error: 'Audit logs are append-only and cannot be modified or deleted.',
  });
});

/* ===== ACTIVITY LOGS (derived directly from real AuditLog records) ===== */

// GET /api/admin/activity-logs
export const getActivityLogs = asyncHandler(async (req, res) => {
  const page  = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
  const skip  = (page - 1) * limit;

  const { search, category, startDate, endDate } = req.query;
  const filter = {};

  if (typeof category === 'string' && category && category !== 'all') {
    filter.category = category;
  }
  const dateRange = buildDateFilter(startDate, endDate);
  if (dateRange) filter.createdAt = dateRange;

  if (typeof search === 'string' && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { summary: rx },
      { action: rx },
      { actorName: rx },
      { category: rx },
    ];
  }

  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('actorName category action summary result entity entityId createdAt')
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

/* ===== SYSTEM LOGS ===== */

// GET /api/admin/system-logs
export const getSystemLogs = asyncHandler(async (req, res) => {
  const page  = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
  const skip  = (page - 1) * limit;

  const { search, level, source, startDate, endDate } = req.query;
  const filter = {};

  if (typeof level === 'string' && level && level !== 'all') filter.level = level;
  if (typeof source === 'string' && source && source !== 'all') filter.source = source;

  const dateRange = buildDateFilter(startDate, endDate);
  if (dateRange) filter.createdAt = dateRange;

  if (typeof search === 'string' && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ message: rx }, { path: rx }, { source: rx }];
  }

  const [logs, total, counts] = await Promise.all([
    SystemLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    SystemLog.countDocuments(filter),
    SystemLog.aggregate([
      { $group: { _id: '$level', count: { $sum: 1 } } },
    ]),
  ]);

  const levelCounts = { error: 0, warn: 0, info: 0 };
  for (const row of counts) {
    if (row._id in levelCounts) levelCounts[row._id] = row.count;
  }

  res.json({
    success: true,
    data: logs,
    levelCounts,
    retentionDays: 30,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import mongoose from 'mongoose';
import BackupRecord from '../models/BackupRecord.js';
import Admin from '../models/Admin.js';
import AdminSession from '../models/AdminSession.js';
import Profile from '../models/Profile.js';
import Project from '../models/Project.js';
import Skill from '../models/Skill.js';
import Experience from '../models/Experience.js';
import Education from '../models/Education.js';
import Certificate from '../models/Certificate.js';
import Message from '../models/Message.js';
import CvDocument from '../models/CvDocument.js';
import MediaFile from '../models/MediaFile.js';
import SiteSettings from '../models/SiteSettings.js';
import Stats from '../models/Stats.js';
import AuditLog from '../models/AuditLog.js';
import SystemLog from '../models/SystemLog.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { recordAudit } from '../utils/audit.js';
import { recordSystemLog } from '../utils/systemLog.js';

export function getBackupDirectory() {
  return process.env.BACKUP_DIR
    ? path.resolve(process.env.BACKUP_DIR)
    : path.resolve(process.cwd(), 'backups');
}

async function gatherDatabaseStats() {
  const db = mongoose.connection.db;
  const [
    dbStats,
    admins,
    profiles,
    projects,
    skills,
    experience,
    education,
    certificates,
    messages,
    cvs,
    mediaFiles,
    auditLogs,
    systemLogs,
    activeSessions,
  ] = await Promise.all([
    db ? db.stats() : Promise.resolve({}),
    Admin.countDocuments(),
    Profile.countDocuments(),
    Project.countDocuments(),
    Skill.countDocuments(),
    Experience.countDocuments(),
    Education.countDocuments(),
    Certificate.countDocuments(),
    Message.countDocuments(),
    CvDocument.countDocuments(),
    MediaFile.countDocuments(),
    AuditLog.countDocuments(),
    SystemLog.countDocuments(),
    AdminSession.countDocuments({ revokedAt: null, expiresAt: { $gt: new Date() } }),
  ]);

  return {
    dbName:      db?.databaseName || 'portfolio',
    collections: dbStats?.collections || 0,
    dataSize:    dbStats?.dataSize || 0,
    storageSize: dbStats?.storageSize || 0,
    indexes:     dbStats?.indexes || 0,
    counts: {
      admins,
      profiles,
      projects,
      skills,
      experience,
      education,
      certificates,
      messages,
      cvs,
      mediaFiles,
      auditLogs,
      systemLogs,
      activeSessions,
    },
  };
}

// GET /api/admin/backup
export const getBackupOverview = asyncHandler(async (_req, res) => {
  const [backups, dbStats] = await Promise.all([
    BackupRecord.find().sort({ createdAt: -1 }).limit(30).lean(),
    gatherDatabaseStats(),
  ]);

  const lastSuccess = backups.find((b) => b.status === 'verified' && b.verified) || null;
  const lastFailure = backups.find((b) => b.status === 'failed') || null;

  res.json({
    success: true,
    data: {
      backups,
      lastSuccessfulBackup: lastSuccess,
      lastFailedBackup:     lastFailure,
      dbStats,
      storageLocation:      'server/backups (private, non-public)',
      retentionDays:        30,
    },
  });
});

// POST /api/admin/backup/create
export const createBackup = asyncHandler(async (req, res) => {
  const startedAt = Date.now();
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename  = `portfolio-backup-${timestamp}.json`;
  const backupDir = getBackupDirectory();
  const filePath  = path.join(backupDir, filename);

  try {
    await fs.mkdir(backupDir, { recursive: true });

    const [
      profiles,
      projects,
      skills,
      experience,
      education,
      certificates,
      messages,
      siteSettings,
      stats,
      cvs,
      mediaFiles,
      auditLogs,
      admins,
    ] = await Promise.all([
      Profile.find().lean(),
      Project.find().lean(),
      Skill.find().lean(),
      Experience.find().lean(),
      Education.find().lean(),
      Certificate.find().lean(),
      Message.find().lean(),
      SiteSettings.find().lean(),
      Stats.find().lean(),
      CvDocument.find().select('+data').lean(),
      MediaFile.find().select('+data').lean(),
      AuditLog.find().lean(),
      Admin.find().select('-password').lean(),
    ]);

    const serializeBinaryDocs = (docs) =>
      docs.map((doc) => ({
        ...doc,
        data: doc.data ? Buffer.from(doc.data.buffer || doc.data).toString('base64') : null,
      }));

    const snapshot = {
      meta: {
        format:     'portfolio-mongodb-backup-v1',
        createdAt:  new Date().toISOString(),
        database:   mongoose.connection.db?.databaseName || 'portfolio',
        createdBy:  req.admin?.email || 'admin',
      },
      collections: {
        profiles,
        projects,
        skills,
        experience,
        education,
        certificates,
        messages,
        siteSettings,
        stats,
        cvs:        serializeBinaryDocs(cvs),
        mediaFiles: serializeBinaryDocs(mediaFiles),
        auditLogs,
        admins,
      },
    };

    const collectionCounts = {};
    let totalRecords = 0;
    for (const [name, list] of Object.entries(snapshot.collections)) {
      collectionCounts[name] = list.length;
      totalRecords += list.length;
    }

    const serialized = JSON.stringify(snapshot);
    await fs.writeFile(filePath, serialized, 'utf8');

    // Verification step: read file back from disk, parse, verify counts & compute SHA-256
    const readBack = await fs.readFile(filePath, 'utf8');
    const parsed   = JSON.parse(readBack);

    if (!parsed?.collections || typeof parsed.collections !== 'object') {
      throw new Error('Backup verification failed: missing collections payload.');
    }

    for (const [name, expectedCount] of Object.entries(collectionCounts)) {
      if (!Array.isArray(parsed.collections[name]) || parsed.collections[name].length !== expectedCount) {
        throw new Error(`Backup verification failed: count mismatch in "${name}".`);
      }
    }

    const checksumSha256 = crypto.createHash('sha256').update(readBack).digest('hex');
    const stat = await fs.stat(filePath);
    const durationMs = Date.now() - startedAt;

    const record = await BackupRecord.create({
      filename,
      status:       'verified',
      verified:     true,
      checksumSha256,
      sizeBytes:    stat.size,
      collectionCounts,
      totalRecords,
      durationMs,
      triggeredBy:  req.admin?._id || null,
      actorName:    req.admin?.name || 'Administrator',
    });

    await recordAudit({
      req,
      admin:    req.admin,
      category: 'backup',
      action:   'BACKUP_CREATE',
      entity:   'BackupRecord',
      entityId: record._id,
      summary:  `Created and verified database backup "${filename}" (${totalRecords} records)`,
      result:   'success',
    });

    res.status(201).json({
      success: true,
      message: `Backup verified and saved (${totalRecords} records).`,
      data: record,
    });
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    // Remove corrupt/partial file if present
    await fs.unlink(filePath).catch(() => {});

    const failedRecord = await BackupRecord.create({
      filename,
      status:       'failed',
      verified:     false,
      durationMs,
      errorMessage: String(err.message || 'Backup failed').slice(0, 400),
      triggeredBy:  req.admin?._id || null,
      actorName:    req.admin?.name || 'Administrator',
    }).catch(() => null);

    await Promise.all([
      recordSystemLog({
        level:      'error',
        source:     'backup',
        message:    `Database backup failed: ${err.message}`,
        method:     req.method,
        path:       req.originalUrl || req.path,
        statusCode: 500,
      }),
      recordAudit({
        req,
        admin:    req.admin,
        category: 'backup',
        action:   'BACKUP_FAILED',
        entity:   'BackupRecord',
        entityId: failedRecord?._id || '',
        summary:  `Database backup failed: ${String(err.message).slice(0, 180)}`,
        result:   'failure',
      }),
    ]);

    res.status(500).json({
      success: false,
      error: `Backup failed: ${err.message}`,
      record: failedRecord,
    });
  }
});

// GET /api/admin/backup/:id/download  (authenticated admin only — never public)
export const downloadBackup = asyncHandler(async (req, res) => {
  const record = await BackupRecord.findById(req.params.id).lean();
  if (!record || record.status !== 'verified' || !record.verified) {
    return res.status(404).json({ success: false, error: 'Verified backup file not found.' });
  }

  const safeName = path.basename(record.filename);
  const filePath = path.join(getBackupDirectory(), safeName);

  try {
    await fs.access(filePath);
  } catch {
    return res.status(404).json({
      success: false,
      error: 'Backup file is no longer present on server storage.',
    });
  }

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'backup',
    action:   'BACKUP_DOWNLOAD',
    entity:   'BackupRecord',
    entityId: record._id,
    summary:  `Downloaded verified backup "${safeName}"`,
    result:   'success',
  });

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(filePath);
});

// POST /api/admin/backup/maintenance/prune
export const runMaintenancePrune = asyncHandler(async (req, res) => {
  const now = new Date();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [sessionResult, sysLogResult] = await Promise.all([
    AdminSession.deleteMany({
      $or: [
        { expiresAt: { $lt: now } },
        { revokedAt: { $ne: null, $lt: sevenDaysAgo } },
      ],
    }),
    SystemLog.deleteMany({ createdAt: { $lt: thirtyDaysAgo } }),
  ]);

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'backup',
    action:   'MAINTENANCE_PRUNE',
    entity:   'Database',
    summary:  `Pruned ${sessionResult.deletedCount || 0} stale session(s) and ${sysLogResult.deletedCount || 0} expired system log(s)`,
    result:   'success',
  });

  res.json({
    success: true,
    data: {
      prunedSessions:   sessionResult.deletedCount || 0,
      prunedSystemLogs: sysLogResult.deletedCount || 0,
    },
    message: 'Database maintenance cleanup completed.',
  });
});

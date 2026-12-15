import Stats from '../models/Stats.js';
import Project from '../models/Project.js';
import Skill from '../models/Skill.js';
import Message from '../models/Message.js';
import Education from '../models/Education.js';
import Certificate from '../models/Certificate.js';
import AuditLog from '../models/AuditLog.js';
import AdminSession from '../models/AdminSession.js';
import CvDocument from '../models/CvDocument.js';
import { asyncHandler } from '../middleware/errorHandler.js';

// POST /api/cv-download  (public — just increments counter)
export const trackCvDownload = asyncHandler(async (_req, res) => {
  await Stats.increment('cvDownloads', 1);
  res.json({ success: true, message: 'CV download recorded.' });
});

// GET /api/admin/stats  (admin only)
export const getStats = asyncHandler(async (_req, res) => {
  const stats = await Stats.getGlobal();
  res.json({ success: true, data: stats });
});

// GET /api/admin/overview  (admin only — real DB counts + recent activities)
export const getOverview = asyncHandler(async (req, res) => {
  const [
    totalProjects,
    publishedProjects,
    totalSkills,
    totalMessages,
    unreadMessages,
    newMessagesCount,
    totalCertificates,
    totalEducation,
    activeCv,
    stats,
    recentUnreadMessages,
    recentProjects,
    recentSkills,
    recentAuditLogs,
    recentSessions,
  ] = await Promise.all([
    Project.countDocuments(),
    Project.countDocuments({ published: { $ne: false } }),
    Skill.countDocuments(),
    Message.countDocuments(),
    Message.countDocuments({ read: false }),
    Message.countDocuments({ $or: [{ status: 'new' }, { status: { $exists: false }, read: false }] }),
    Certificate.countDocuments(),
    Education.countDocuments(),
    CvDocument.findOne({ isActive: true }).select('-data').lean(),
    Stats.getGlobal(),
    Message.find({ read: false })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('name subject createdAt read')
      .lean(),
    Project.find()
      .sort({ updatedAt: -1 })
      .limit(4)
      .select('title category published updatedAt createdAt')
      .lean(),
    Skill.find()
      .sort({ updatedAt: -1 })
      .limit(4)
      .select('name category level updatedAt createdAt')
      .lean(),
    AuditLog.find()
      .sort({ createdAt: -1 })
      .limit(12)
      .select('actorName category action entity summary createdAt')
      .lean(),
    AdminSession.find({ adminId: req.admin._id })
      .sort({ createdAt: -1 })
      .limit(4)
      .select('rememberMe createdAt lastActiveAt revokedAt')
      .lean(),
  ]);

  // Build unified activity stream from AuditLog + actual model records
  const activities = [];

  for (const log of recentAuditLogs) {
    const group =
      log.category === 'project'     ? 'project' :
      log.category === 'skill'       ? 'skill'   :
      log.category === 'profile'     ? 'profile' :
      log.category === 'education'   ? 'profile' :
      log.category === 'certificate' ? 'profile' :
      log.category === 'cv'          ? 'profile' : 'admin';

    activities.push({
      id:          `audit-${log._id}`,
      group,
      source:      'audit',
      action:      log.action,
      title:       log.summary,
      subtitle:    `${log.actorName} · ${log.entity || log.category}`,
      timestamp:   log.createdAt,
    });
  }

  // Include recent project/skill records if not already duplicated closely by audit logs
  for (const p of recentProjects) {
    activities.push({
      id:        `project-${p._id}`,
      group:     'project',
      source:    'record',
      action:    p.createdAt && p.updatedAt && p.updatedAt.getTime() === p.createdAt.getTime() ? 'PROJECT_RECORD' : 'PROJECT_UPDATED',
      title:     `Project: ${p.title}`,
      subtitle:  `${p.category} · ${p.published === false ? 'Draft' : 'Published'}`,
      timestamp: p.updatedAt || p.createdAt,
    });
  }

  for (const s of recentSkills) {
    activities.push({
      id:        `skill-${s._id}`,
      group:     'skill',
      source:    'record',
      action:    'SKILL_RECORD',
      title:     `Skill: ${s.name}`,
      subtitle:  `${s.category}${s.level != null ? ` · ${s.level}%` : ''}`,
      timestamp: s.updatedAt || s.createdAt,
    });
  }

  for (const sess of recentSessions) {
    activities.push({
      id:        `session-${sess._id}`,
      group:     'admin',
      source:    'session',
      action:    sess.revokedAt ? 'SESSION_REVOKED' : 'SESSION_ACTIVE',
      title:     sess.revokedAt ? 'Administrator signed out' : 'Administrator session active',
      subtitle:  sess.rememberMe ? '7-day remembered session' : 'Standard 12-hour session',
      timestamp: sess.revokedAt || sess.createdAt,
    });
  }

  activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const recentCvEvents = recentAuditLogs
    .filter((l) => l.category === 'cv')
    .slice(0, 3);

  res.json({
    success: true,
    data: {
      counts: {
        totalProjects,
        publishedProjects,
        totalSkills,
        totalCertificates,
        totalEducation,
        totalMessages,
        unreadMessages,
        newMessagesCount,
      },
      activeCv: activeCv
        ? {
            _id:          activeCv._id,
            title:        activeCv.title,
            originalName: activeCv.originalName,
            version:      activeCv.version,
            updatedAt:    activeCv.updatedAt,
          }
        : null,
      siteStats: {
        cvDownloads:  stats.cvDownloads || 0,
        contactForms: stats.contactForms || 0,
        chatMessages: stats.chatMessages || 0,
      },
      modulesReady: {
        projects:     true,
        skills:       true,
        messages:     true,
        profile:      true,
        certificates: true,
        education:    true,
        cv:           true,
        settings:     true,
        security:     true,
        auditLogs:    true,
        activityLogs: true,
        systemLogs:   true,
        backup:       true,
      },
      recentUnreadMessages,
      recentCvEvents,
      recentActivities: activities.slice(0, 15),
    },
  });
});

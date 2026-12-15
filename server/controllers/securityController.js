import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import AdminSession from '../models/AdminSession.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { generateCsrfToken, setAuthCookies } from '../middleware/csrf.js';
import { recordAudit } from '../utils/audit.js';

function isStrongPassword(password) {
  if (typeof password !== 'string' || password.length < 8) return false;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  return hasUpper && hasLower && hasDigit && hasSpecial;
}

// GET /api/admin/security/overview
export const getSecurityOverview = asyncHandler(async (req, res) => {
  const now = new Date();

  const [sessions, recentSecurityEvents] = await Promise.all([
    AdminSession.find({
      adminId: req.admin._id,
      revokedAt: null,
      expiresAt: { $gt: now },
    })
      .select('rememberMe ip userAgent lastActiveAt expiresAt createdAt')
      .sort({ lastActiveAt: -1 })
      .lean(),
    AuditLog.find({
      category: { $in: ['auth', 'security'] },
    })
      .sort({ createdAt: -1 })
      .limit(15)
      .select('actorName actorEmail action category summary ip result createdAt')
      .lean(),
  ]);

  const formattedSessions = sessions.map((s) => ({
    _id:          s._id,
    ip:           s.ip || 'Unknown',
    userAgent:    s.userAgent || 'Unknown browser',
    rememberMe:   Boolean(s.rememberMe),
    lastActiveAt: s.lastActiveAt,
    expiresAt:    s.expiresAt,
    createdAt:    s.createdAt,
    isCurrent:    String(s._id) === String(req.session?._id),
  }));

  res.json({
    success: true,
    data: {
      account: {
        email:               req.admin.email,
        name:                req.admin.name,
        lastLoginAt:         req.admin.lastLoginAt,
        lastLoginIp:         req.admin.lastLoginIp || '',
        failedLoginAttempts: req.admin.failedLoginAttempts || 0,
        isLocked:            req.admin.isLocked(),
        lockUntil:           req.admin.lockUntil,
      },
      sessions: formattedSessions,
      recentSecurityEvents,
      protections: {
        httpOnlyCookies:        true,
        csrfProtection:         true,
        rateLimitWindowMinutes: 15,
        rateLimitMaxFailures:   10,
        accountLockThreshold:   5,
        accountLockMinutes:     15,
      },
    },
  });
});

// POST /api/admin/security/change-password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;

  if (!currentPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({
      success: false,
      error: 'Current password, new password, and confirmation are required.',
    });
  }

  if (newPassword !== confirmPassword) {
    return res.status(400).json({
      success: false,
      error: 'New password and confirmation do not match.',
    });
  }

  if (!isStrongPassword(newPassword)) {
    return res.status(400).json({
      success: false,
      error: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
    });
  }

  const admin = await Admin.findById(req.admin._id).select('+password');
  if (!admin) return res.status(404).json({ success: false, error: 'Administrator not found.' });

  const currentOk = await admin.comparePassword(currentPassword);
  if (!currentOk) {
    await recordAudit({
      req,
      admin,
      category: 'security',
      action:   'PASSWORD_CHANGE_FAILED',
      entity:   'Admin',
      entityId: admin._id,
      summary:  'Failed password change attempt (incorrect current password)',
      result:   'failure',
    });
    return res.status(401).json({ success: false, error: 'Current password is incorrect.' });
  }

  const sameAsOld = await admin.comparePassword(newPassword);
  if (sameAsOld) {
    return res.status(400).json({
      success: false,
      error: 'New password must be different from your current password.',
    });
  }

  admin.password = newPassword;
  admin.tokenVersion += 1;
  await admin.save();

  // Revoke all other sessions
  await AdminSession.updateMany(
    {
      adminId: admin._id,
      _id: { $ne: req.session._id },
      revokedAt: null,
    },
    { $set: { revokedAt: new Date() } }
  );

  // Re-issue cookie for the current session with updated tokenVersion
  const secret = process.env.JWT_SECRET;
  const msRemaining = Math.max(60_000, req.session.expiresAt.getTime() - Date.now());
  const token = jwt.sign(
    {
      id:           admin._id.toString(),
      jti:          req.session.tokenId,
      tokenVersion: admin.tokenVersion,
      role:         admin.role,
    },
    secret,
    { expiresIn: Math.floor(msRemaining / 1000) }
  );
  const csrfToken = generateCsrfToken();

  setAuthCookies(res, {
    token,
    csrfToken,
    rememberMe: Boolean(req.session.rememberMe),
    maxAgeMs:   msRemaining,
    req,
  });

  await recordAudit({
    req,
    admin,
    category: 'security',
    action:   'PASSWORD_CHANGE',
    entity:   'Admin',
    entityId: admin._id,
    summary:  'Updated administrator password and invalidated other sessions',
    result:   'success',
  });

  res.json({
    success: true,
    csrfToken,
    message: 'Password updated successfully. All other sessions have been signed out.',
  });
});

// DELETE /api/admin/security/sessions/:id
export const revokeSession = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.session?._id)) {
    return res.status(400).json({
      success: false,
      error: 'Cannot revoke your active current session here. Use Logout instead.',
    });
  }

  const session = await AdminSession.findOne({
    _id: req.params.id,
    adminId: req.admin._id,
    revokedAt: null,
  });

  if (!session) {
    return res.status(404).json({ success: false, error: 'Active session not found.' });
  }

  session.revokedAt = new Date();
  await session.save();

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'security',
    action:   'SESSION_REVOKE',
    entity:   'AdminSession',
    entityId: session._id,
    summary:  `Revoked active session (${session.ip || 'unknown IP'})`,
    result:   'success',
  });

  res.json({ success: true, message: 'Session revoked successfully.' });
});

// POST /api/admin/security/sessions/revoke-others
export const revokeOtherSessions = asyncHandler(async (req, res) => {
  const result = await AdminSession.updateMany(
    {
      adminId:   req.admin._id,
      _id:       { $ne: req.session?._id },
      revokedAt: null,
    },
    { $set: { revokedAt: new Date() } }
  );

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'security',
    action:   'SESSION_REVOKE_OTHERS',
    entity:   'AdminSession',
    summary:  `Revoked ${result.modifiedCount || 0} other active session(s)`,
    result:   'success',
  });

  res.json({
    success: true,
    revokedCount: result.modifiedCount || 0,
    message: `Revoked ${result.modifiedCount || 0} other active session(s).`,
  });
});

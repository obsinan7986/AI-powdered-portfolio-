import AuditLog from '../models/AuditLog.js';

/**
 * Extract safe client IP from Express request.
 */
export function getClientIp(req) {
  if (!req) return '';
  return String(req.ip || req.socket?.remoteAddress || '').slice(0, 80);
}

/**
 * Best-effort append-only audit logger.
 * Never logs passwords, tokens, or secrets, and never throws.
 */
export async function recordAudit({
  req = null,
  admin = null,
  actorName = null,
  actorEmail = null,
  category,
  action,
  entity = '',
  entityId = '',
  summary,
  result = 'success',
}) {
  try {
    await AuditLog.create({
      adminId:    admin?._id || null,
      actorName:  actorName || admin?.name || 'Administrator',
      actorEmail: actorEmail || admin?.email || '',
      category,
      action,
      entity,
      entityId:   entityId ? String(entityId) : '',
      summary:    String(summary || '').slice(0, 300),
      ip:         getClientIp(req),
      result:     result === 'failure' ? 'failure' : 'success',
    });
  } catch (err) {
    console.warn('Audit log write skipped:', err.message);
  }
}

import AuditLog from '../models/AuditLog.js';

/**
 * Best-effort audit logger.
 * Never throws so primary API actions are never blocked by logging failures.
 */
export async function recordAudit({
  admin = null,
  category,
  action,
  entity = '',
  entityId = '',
  summary,
}) {
  try {
    await AuditLog.create({
      adminId:   admin?._id || null,
      actorName: admin?.name || 'Administrator',
      category,
      action,
      entity,
      entityId:  entityId ? String(entityId) : '',
      summary:   String(summary || '').slice(0, 300),
    });
  } catch (err) {
    console.warn('Audit log write skipped:', err.message);
  }
}

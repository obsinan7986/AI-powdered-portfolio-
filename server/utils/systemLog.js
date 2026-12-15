import SystemLog from '../models/SystemLog.js';

function sanitizeMessage(msg) {
  return String(msg || 'Unknown system event')
    // Redact connection URIs, Bearer tokens, or password-like query params
    .replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, 'mongodb://[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .slice(0, 400);
}

/**
 * Best-effort technical system logger (with 30-day automatic MongoDB TTL retention).
 */
export async function recordSystemLog({
  level = 'error',
  source = 'app',
  message,
  method = '',
  path = '',
  statusCode = null,
}) {
  try {
    await SystemLog.create({
      level:      ['error', 'warn', 'info'].includes(level) ? level : 'error',
      source:     ['api', 'database', 'upload', 'auth', 'backup', 'app'].includes(source) ? source : 'app',
      message:    sanitizeMessage(message),
      method:     String(method || '').slice(0, 12),
      path:       String(path || '').slice(0, 160),
      statusCode: typeof statusCode === 'number' ? statusCode : null,
    });
  } catch {
    // Never throw from system logger
  }
}

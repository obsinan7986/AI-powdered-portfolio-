import crypto from 'crypto';

export const AUTH_COOKIE_NAME = 'portfolio_admin_token';
export const CSRF_COOKIE_NAME = 'portfolio_csrf_token';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function getAllowedOrigins() {
  const envOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);

  const devOrigins = process.env.NODE_ENV === 'production'
    ? []
    : ['http://localhost:5173', 'http://127.0.0.1:5173'];

  return Array.from(new Set([...envOrigins, ...devOrigins]));
}

export function getCookieBaseOptions(req = null) {
  const isHttps =
    process.env.NODE_ENV === 'production' ||
    Boolean(req?.secure) ||
    req?.headers?.['x-forwarded-proto'] === 'https';

  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    path: '/',
  };
}

export function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function setAuthCookies(res, { token, csrfToken, rememberMe, maxAgeMs, req = null }) {
  const base = getCookieBaseOptions(req);

  res.cookie(AUTH_COOKIE_NAME, token, {
    ...base,
    ...(rememberMe ? { maxAge: maxAgeMs } : {}),
  });

  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    ...base,
    ...(rememberMe ? { maxAge: maxAgeMs } : {}),
  });
}

export function clearAuthCookies(res, req = null) {
  const base = getCookieBaseOptions(req);
  res.clearCookie(AUTH_COOKIE_NAME, base);
  res.clearCookie(CSRF_COOKIE_NAME, base);
}

/**
 * Constant-time string comparison for CSRF tokens.
 */
function tokensEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verify Origin/Referer when present on state-changing requests.
 */
export function isAllowedOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // Non-browser clients or same-origin without Origin header
  const normalized = origin.replace(/\/$/, '');
  return getAllowedOrigins().includes(normalized);
}

/**
 * Middleware: verifies CSRF double-submit token for cookie-authenticated
 * state-changing requests (POST, PUT, PATCH, DELETE).
 */
export function verifyCsrf(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  if (!isAllowedOrigin(req)) {
    return res.status(403).json({
      success: false,
      error: 'Request origin is not allowed.',
    });
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers['x-csrf-token'];

  if (!tokensEqual(cookieToken, headerToken)) {
    return res.status(403).json({
      success: false,
      error: 'Invalid or missing CSRF token. Please refresh and try again.',
    });
  }

  next();
}

import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import AdminSession from '../models/AdminSession.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { recordAudit } from '../utils/audit.js';
import {
  AUTH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  clearAuthCookies,
  generateCsrfToken,
  getCookieBaseOptions,
  isAllowedOrigin,
  setAuthCookies,
} from '../middleware/csrf.js';

const MAX_FAILED_ATTEMPTS  = 5;
const LOCK_DURATION_MS     = 15 * 60 * 1000;          // 15 minutes
const SESSION_DURATION_MS  = 12 * 60 * 60 * 1000;     // 12 hours (default)
const REMEMBER_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days (remember me)

// Pre-computed dummy hash to equalize timing when email does not exist
const DUMMY_PASSWORD_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEeO6g9Xqz5k6N8P7Y5Z5Q5K5Z5Q5K5Z5Q2';

function signSessionToken({ admin, tokenId, expiresInSeconds }) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const err = new Error('JWT_SECRET is not configured.');
    err.status = 500;
    throw err;
  }

  return jwt.sign(
    {
      id: admin._id.toString(),
      jti: tokenId,
      tokenVersion: admin.tokenVersion,
      role: admin.role,
    },
    secret,
    { expiresIn: expiresInSeconds }
  );
}

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  if (!isAllowedOrigin(req)) {
    return res.status(403).json({ success: false, error: 'Request origin is not allowed.' });
  }

  const email = (req.body.email || '').toLowerCase().trim();
  const password = req.body.password || '';
  const rememberMe = Boolean(req.body.rememberMe);

  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password are required.' });
  }

  const admin = await Admin.findOne({ email }).select('+password');

  if (!admin) {
    // Constant-time dummy compare to mitigate user-enumeration timing attacks
    await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
    await recordAudit({
      req,
      actorName:  'Unknown Visitor',
      actorEmail: email,
      category:   'auth',
      action:     'LOGIN_FAILED',
      entity:     'Admin',
      summary:    'Failed login attempt (unrecognized account)',
      result:     'failure',
    });
    return res.status(401).json({ success: false, error: 'Invalid email or password.' });
  }

  if (!admin.isActive || admin.role !== 'admin') {
    await recordAudit({
      req,
      admin,
      category: 'auth',
      action:   'LOGIN_FAILED',
      entity:   'Admin',
      entityId: admin._id,
      summary:  'Failed login attempt (disabled account)',
      result:   'failure',
    });
    return res.status(403).json({ success: false, error: 'Administrator account is disabled.' });
  }

  if (admin.isLocked()) {
    await recordAudit({
      req,
      admin,
      category: 'auth',
      action:   'LOGIN_FAILED',
      entity:   'Admin',
      entityId: admin._id,
      summary:  'Blocked login attempt while account temporarily locked',
      result:   'failure',
    });
    return res.status(429).json({
      success: false,
      error: 'Too many failed login attempts. Your account is temporarily locked. Please try again later.',
    });
  }

  const match = await admin.comparePassword(password);
  if (!match) {
    admin.failedLoginAttempts += 1;
    if (admin.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
      admin.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
    }
    await admin.save();

    await recordAudit({
      req,
      admin,
      category: 'auth',
      action:   'LOGIN_FAILED',
      entity:   'Admin',
      entityId: admin._id,
      summary:  admin.isLocked()
        ? 'Failed login attempt — account temporarily locked after 5 failures'
        : `Failed login attempt (${admin.failedLoginAttempts}/5)`,
      result:   'failure',
    });

    if (admin.isLocked()) {
      return res.status(429).json({
        success: false,
        error: 'Too many failed login attempts. Your account is temporarily locked for 15 minutes.',
      });
    }

    return res.status(401).json({ success: false, error: 'Invalid email or password.' });
  }

  // Successful authentication: reset failure counters
  admin.failedLoginAttempts = 0;
  admin.lockUntil           = null;
  admin.lastLoginAt         = new Date();
  admin.lastLoginIp         = req.ip || '';
  await admin.save();

  const ttlMs     = rememberMe ? REMEMBER_DURATION_MS : SESSION_DURATION_MS;
  const expiresAt = new Date(Date.now() + ttlMs);
  const tokenId   = crypto.randomUUID();
  const token     = signSessionToken({
    admin,
    tokenId,
    expiresInSeconds: Math.floor(ttlMs / 1000),
  });
  const csrfToken = generateCsrfToken();

  await AdminSession.create({
    adminId:   admin._id,
    tokenId,
    rememberMe,
    ip:        req.ip || '',
    userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
    expiresAt,
  });

  setAuthCookies(res, {
    token,
    csrfToken,
    rememberMe,
    maxAgeMs: ttlMs,
    req,
  });

  await recordAudit({
    req,
    admin,
    category: 'auth',
    action:   'LOGIN_SUCCESS',
    entity:   'AdminSession',
    entityId: tokenId,
    summary:  `Signed in to admin dashboard${rememberMe ? ' (7-day session)' : ''}`,
    result:   'success',
  });

  res.json({
    success: true,
    message: 'Signed in successfully.',
    csrfToken,
    rememberMe,
    expiresAt: expiresAt.toISOString(),
    admin: admin.toJSON(),
  });
});

// POST /api/auth/logout  (protected + CSRF)
export const logout = asyncHandler(async (req, res) => {
  if (req.session) {
    req.session.revokedAt = new Date();
    await req.session.save();
  }

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'auth',
    action:   'ADMIN_LOGOUT',
    entity:   'AdminSession',
    entityId: req.session?.tokenId || '',
    summary:  'Signed out of admin dashboard',
    result:   'success',
  });

  clearAuthCookies(res, req);

  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
});

// GET /api/auth/session  (public status probe — returns 200 even when unauthenticated to avoid 401 console noise)
export const getSessionStatus = asyncHandler(async (req, res) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  const secret = process.env.JWT_SECRET;

  if (!token || !secret) {
    return res.json({ success: true, authenticated: false, data: null, session: null });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, secret);
  } catch {
    clearAuthCookies(res, req);
    return res.json({ success: true, authenticated: false, data: null, session: null });
  }

  if (!decoded?.id || !decoded?.jti) {
    clearAuthCookies(res, req);
    return res.json({ success: true, authenticated: false, data: null, session: null });
  }

  const [session, admin] = await Promise.all([
    AdminSession.findOne({ tokenId: decoded.jti, adminId: decoded.id }),
    Admin.findById(decoded.id),
  ]);

  if (!session || !session.isValid() || !admin || !admin.isActive || admin.role !== 'admin' || admin.tokenVersion !== decoded.tokenVersion) {
    clearAuthCookies(res, req);
    return res.json({ success: true, authenticated: false, data: null, session: null });
  }

  let csrfToken = req.cookies?.[CSRF_COOKIE_NAME];
  if (!csrfToken) {
    csrfToken = generateCsrfToken();
    res.cookie(CSRF_COOKIE_NAME, csrfToken, getCookieBaseOptions(req));
  }

  return res.json({
    success: true,
    authenticated: true,
    csrfToken,
    data: admin.toJSON(),
    session: {
      rememberMe:   session.rememberMe,
      expiresAt:    session.expiresAt,
      lastActiveAt: session.lastActiveAt,
    },
  });
});

// GET /api/auth/me  (protected)
export const getMe = asyncHandler(async (req, res) => {
  let csrfToken = req.cookies?.[CSRF_COOKIE_NAME];

  if (!csrfToken) {
    csrfToken = generateCsrfToken();
    res.cookie(CSRF_COOKIE_NAME, csrfToken, getCookieBaseOptions(req));
  }

  res.json({
    success: true,
    csrfToken,
    data: req.admin.toJSON(),
    session: req.session
      ? {
          rememberMe: req.session.rememberMe,
          expiresAt:  req.session.expiresAt,
          lastActiveAt: req.session.lastActiveAt,
        }
      : null,
  });
});

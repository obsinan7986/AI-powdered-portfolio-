/**
 * Auth middleware
 * Verifies the HTTP-only JWT cookie against MongoDB Admin + AdminSession.
 */

import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import AdminSession from '../models/AdminSession.js';
import { AUTH_COOKIE_NAME, clearAuthCookies } from './csrf.js';

export async function requireAuth(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];

  if (!token) {
    return res.status(401).json({ success: false, error: 'Authentication required. Please sign in.' });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({ success: false, error: 'Server authentication is not configured.' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, secret);
  } catch (err) {
    clearAuthCookies(res, req);
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, error: 'Session expired. Please sign in again.' });
    }
    return res.status(401).json({ success: false, error: 'Invalid authentication session.' });
  }

  if (!decoded?.id || !decoded?.jti) {
    clearAuthCookies(res, req);
    return res.status(401).json({ success: false, error: 'Invalid authentication session.' });
  }

  try {
    const [session, admin] = await Promise.all([
      AdminSession.findOne({ tokenId: decoded.jti, adminId: decoded.id }),
      Admin.findById(decoded.id),
    ]);

    if (!session || !session.isValid()) {
      clearAuthCookies(res, req);
      return res.status(401).json({ success: false, error: 'Session expired or revoked. Please sign in again.' });
    }

    if (!admin) {
      clearAuthCookies(res, req);
      return res.status(401).json({ success: false, error: 'Account not found.' });
    }

    if (!admin.isActive || admin.role !== 'admin') {
      clearAuthCookies(res, req);
      return res.status(403).json({ success: false, error: 'Access forbidden. Administrator privileges required.' });
    }

    if (admin.tokenVersion !== decoded.tokenVersion) {
      clearAuthCookies(res, req);
      return res.status(401).json({ success: false, error: 'Session invalidated. Please sign in again.' });
    }

    // Periodically refresh lastActiveAt (at most once per minute)
    if (!session.lastActiveAt || Date.now() - session.lastActiveAt.getTime() > 60_000) {
      session.lastActiveAt = new Date();
      session.save().catch(() => {});
    }

    req.admin = admin;
    req.session = session;
    next();
  } catch (err) {
    next(err);
  }
}

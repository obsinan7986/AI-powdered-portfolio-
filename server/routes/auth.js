import { Router } from 'express';
import { body } from 'express-validator';
import { rateLimit } from 'express-rate-limit';
import { login, logout, getMe, getSessionStatus } from '../controllers/authController.js';
import { handleValidation } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { verifyCsrf } from '../middleware/csrf.js';

const router = Router();

// Strict rate limit on failed login attempts: 10 per 15 minutes per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  message: { success: false, error: 'Too many login attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /api/auth/login
router.post(
  '/login',
  authLimiter,
  [
    body('email')
      .trim()
      .notEmpty().withMessage('Email is required.')
      .isEmail().withMessage('Please enter a valid email address.')
      .toLowerCase(),
    body('password').notEmpty().withMessage('Password is required.'),
    body('rememberMe').optional().isBoolean().withMessage('Invalid rememberMe flag.'),
  ],
  handleValidation,
  login
);

// POST /api/auth/logout — protected + CSRF verified
router.post('/logout', requireAuth, verifyCsrf, logout);

// GET /api/auth/session — non-error session probe for initial UI load
router.get('/session', getSessionStatus);

// GET /api/auth/me — protected
router.get('/me', requireAuth, getMe);

export default router;

/**
 * Admin-only routes.
 * All routes here require a valid HTTP-only session cookie (requireAuth)
 * and CSRF header verification (verifyCsrf) on state-changing requests.
 */

import { Router } from 'express';
import { body, param } from 'express-validator';
import { requireAuth } from '../middleware/auth.js';
import { verifyCsrf } from '../middleware/csrf.js';
import { handleValidation } from '../middleware/validate.js';
import { MESSAGE_STATUSES } from '../models/Message.js';
import { SKILL_CATEGORIES } from '../models/Skill.js';
import { PROJECT_CATEGORIES } from '../models/Project.js';
import { uploadSingleImage, uploadCertificateFile, uploadCvPdf } from '../middleware/upload.js';
import { isSafeUrlOrPath } from '../utils/url.js';

import {
  getAdminProjects,
  createProject,
  updateProject,
  reorderProjects,
  deleteProject,
} from '../controllers/projectController.js';
import {
  createExperience,
  updateExperience,
  deleteExperience,
} from '../controllers/experienceController.js';
import {
  getAdminSkills,
  createSkill,
  updateSkill,
  reorderSkills,
  deleteSkill,
} from '../controllers/skillController.js';
import {
  getMessages,
  markMessageRead,
  updateMessageStatus,
  deleteMessage,
} from '../controllers/contactController.js';
import {
  getAdminCvs,
  uploadCv,
  activateCv,
  updateCvSettings,
  getAdminCvFile,
  deleteCv,
} from '../controllers/cvController.js';
import {
  getAdminSettings,
  updateAdminSettings,
} from '../controllers/settingsController.js';
import {
  getSecurityOverview,
  changePassword,
  revokeSession,
  revokeOtherSessions,
} from '../controllers/securityController.js';
import {
  getAuditLogs,
  exportAuditLogsCsv,
  rejectAuditMutation,
  getActivityLogs,
  getSystemLogs,
} from '../controllers/logsController.js';
import {
  getBackupOverview,
  createBackup,
  downloadBackup,
  runMaintenancePrune,
} from '../controllers/backupController.js';
import { getStats, getOverview } from '../controllers/statsController.js';
import {
  getAdminProfile,
  updateProfile,
  uploadProfilePhoto,
} from '../controllers/profileController.js';
import { uploadMedia } from '../controllers/mediaController.js';
import {
  getAdminEducation,
  createEducation,
  updateEducation,
  reorderEducation,
  deleteEducation,
} from '../controllers/educationController.js';
import {
  getAdminCertificates,
  uploadCertificateAsset,
  createCertificate,
  updateCertificate,
  reorderCertificates,
  deleteCertificate,
} from '../controllers/certificateController.js';

const router = Router();

// Apply auth + CSRF protection to every admin route
router.use(requireAuth, verifyCsrf);

/* ---------- OVERVIEW & STATS ---------- */
router.get('/overview', getOverview);
router.get('/stats', getStats);

/* ---------- MEDIA UPLOADS ---------- */
router.post('/media', uploadSingleImage, uploadMedia);

/* ---------- PROFILE ---------- */
const profileValidation = [
  body('fullName').trim().notEmpty().withMessage('Full name is required.').isLength({ max: 100 }),
  body('professionalTitle').trim().notEmpty().withMessage('Professional title is required.').isLength({ max: 160 }),
  body('aboutMe').trim().notEmpty().withMessage('About Me is required.').isLength({ max: 5000 }),
  body('email').trim().notEmpty().withMessage('Email address is required.').isEmail().withMessage('Enter a valid email address.').toLowerCase(),
  body('phone').optional().trim().isLength({ max: 40 }),
  body('location').optional().trim().isLength({ max: 120 }),
  body('availability').optional().trim().isLength({ max: 120 }),
  body('openToWork').optional().isBoolean(),
  body('profilePhoto').optional().trim().custom(isSafeUrlOrPath).withMessage('Invalid profile photo URL or path.'),
  body('linkedinUrl').optional().trim().custom(isSafeUrlOrPath).withMessage('Invalid LinkedIn URL.'),
  body('githubUrl').optional().trim().custom(isSafeUrlOrPath).withMessage('Invalid GitHub URL.'),
  body('telegramUrl').optional().trim().custom(isSafeUrlOrPath).withMessage('Invalid Telegram URL.'),
];

router.get('/profile', getAdminProfile);
router.put('/profile', profileValidation, handleValidation, updateProfile);
router.post('/profile/photo', uploadSingleImage, uploadProfilePhoto);

/* ---------- MESSAGES ---------- */
router.get('/messages', getMessages);
router.patch(
  '/messages/:id/mark-read',
  [
    param('id').isMongoId().withMessage('Invalid message ID.'),
    body('read').optional().isBoolean().withMessage('read must be a boolean.'),
  ],
  handleValidation,
  markMessageRead
);
router.patch(
  '/messages/:id/status',
  [
    param('id').isMongoId().withMessage('Invalid message ID.'),
    body('status').optional().isIn(MESSAGE_STATUSES).withMessage('Invalid message status.'),
    body('adminNotes').optional().isString().isLength({ max: 1000 }),
  ],
  handleValidation,
  updateMessageStatus
);
router.delete(
  '/messages/:id',
  [param('id').isMongoId().withMessage('Invalid message ID.')],
  handleValidation,
  deleteMessage
);

/* ---------- CV MANAGEMENT ---------- */
router.get('/cv', getAdminCvs);
router.post('/cv/upload', uploadCvPdf, uploadCv);
router.patch(
  '/cv/settings',
  [
    body('publicCvEnabled').optional().isBoolean(),
    body('cvButtonLabel').optional().trim().notEmpty().isLength({ max: 60 }),
    body('allowOldCvAccess').optional().isBoolean(),
  ],
  handleValidation,
  updateCvSettings
);
router.patch(
  '/cv/:id/activate',
  [param('id').isMongoId().withMessage('Invalid CV ID.')],
  handleValidation,
  activateCv
);
router.get(
  '/cv/:id/file',
  [param('id').isMongoId().withMessage('Invalid CV ID.')],
  handleValidation,
  getAdminCvFile
);
router.delete(
  '/cv/:id',
  [param('id').isMongoId().withMessage('Invalid CV ID.')],
  handleValidation,
  deleteCv
);

/* ---------- PROJECTS ---------- */
const projectValidation = [
  body('title').trim().notEmpty().withMessage('Title is required.').isLength({ max: 120 }),
  body('shortDescription').optional().trim().isLength({ max: 300 }).withMessage('Short description must be 300 characters or fewer.'),
  body('description').trim().notEmpty().withMessage('Full description is required.').isLength({ max: 3000 }),
  body('category').isIn(PROJECT_CATEGORIES).withMessage('Invalid category.'),
  body('techStack').optional().isArray(),
  body('liveUrl').optional().trim().custom(isSafeUrlOrPath).withMessage('Live demo URL must start with http://, https://, or /.'),
  body('githubUrl').optional().trim().custom(isSafeUrlOrPath).withMessage('GitHub URL must start with http://, https://, or /.'),
  body('image').optional().trim().custom(isSafeUrlOrPath).withMessage('Image path must be a valid URL or path.'),
  body('featured').optional().isBoolean(),
  body('published').optional().isBoolean(),
  body('order').optional().isNumeric(),
];

router.get('/projects', getAdminProjects);
router.post('/projects', projectValidation, handleValidation, createProject);
router.patch(
  '/projects/reorder',
  [
    body('items').isArray({ min: 1 }).withMessage('Items array is required.'),
    body('items.*.id').isMongoId().withMessage('Invalid project ID.'),
    body('items.*.order').isNumeric().withMessage('Order must be a number.'),
  ],
  handleValidation,
  reorderProjects
);
router.put(
  '/projects/:id',
  [param('id').isMongoId().withMessage('Invalid project ID.'), ...projectValidation],
  handleValidation,
  updateProject
);
router.delete(
  '/projects/:id',
  [param('id').isMongoId().withMessage('Invalid project ID.')],
  handleValidation,
  deleteProject
);

/* ---------- EXPERIENCE ---------- */
const expValidation = [
  body('title').trim().notEmpty().withMessage('Title is required.'),
  body('company').trim().notEmpty().withMessage('Company is required.'),
  body('startDate').trim().notEmpty().withMessage('Start date is required.'),
];

router.post('/experience', expValidation, handleValidation, createExperience);
router.put(
  '/experience/:id',
  [param('id').isMongoId(), ...expValidation],
  handleValidation,
  updateExperience
);
router.delete(
  '/experience/:id',
  [param('id').isMongoId()],
  handleValidation,
  deleteExperience
);

/* ---------- SKILLS ---------- */
const skillValidation = [
  body('name').trim().notEmpty().withMessage('Skill name is required.').isLength({ max: 80 }),
  body('category').isIn(SKILL_CATEGORIES).withMessage('Invalid category.'),
  body('level')
    .optional({ values: 'null' })
    .isFloat({ min: 0, max: 100 })
    .withMessage('Proficiency must be between 0 and 100.'),
  body('order').optional().isNumeric(),
  body('enabled').optional().isBoolean(),
];

router.get('/skills', getAdminSkills);
router.post('/skills', skillValidation, handleValidation, createSkill);
router.patch(
  '/skills/reorder',
  [
    body('items').isArray({ min: 1 }).withMessage('Items array is required.'),
    body('items.*.id').isMongoId().withMessage('Invalid skill ID.'),
    body('items.*.order').isNumeric().withMessage('Order must be a number.'),
  ],
  handleValidation,
  reorderSkills
);
router.put(
  '/skills/:id',
  [param('id').isMongoId().withMessage('Invalid skill ID.'), ...skillValidation],
  handleValidation,
  updateSkill
);
router.delete(
  '/skills/:id',
  [param('id').isMongoId().withMessage('Invalid skill ID.')],
  handleValidation,
  deleteSkill
);

/* ---------- EDUCATION ---------- */
const educationValidation = [
  body('institution').trim().notEmpty().withMessage('Institution name is required.').isLength({ max: 160 }),
  body('degree').trim().notEmpty().withMessage('Degree is required.').isLength({ max: 160 }),
  body('department').optional().trim().isLength({ max: 160 }),
  body('academicLevel').optional().trim().isLength({ max: 120 }),
  body('location').optional().trim().isLength({ max: 160 }),
  body('startYear').trim().notEmpty().withMessage('Start year is required.').isLength({ max: 40 }),
  body('graduationYear').optional().trim().isLength({ max: 80 }),
  body('description').optional().trim().isLength({ max: 2500 }),
  body('status').optional().isIn(['current', 'completed']).withMessage('Invalid education status.'),
  body('published').optional().isBoolean(),
  body('order').optional().isNumeric(),
];

router.get('/education', getAdminEducation);
router.post('/education', educationValidation, handleValidation, createEducation);
router.patch(
  '/education/reorder',
  [
    body('items').isArray({ min: 1 }).withMessage('Items array is required.'),
    body('items.*.id').isMongoId().withMessage('Invalid education ID.'),
    body('items.*.order').isNumeric().withMessage('Order must be a number.'),
  ],
  handleValidation,
  reorderEducation
);
router.put(
  '/education/:id',
  [param('id').isMongoId().withMessage('Invalid education ID.'), ...educationValidation],
  handleValidation,
  updateEducation
);
router.delete(
  '/education/:id',
  [param('id').isMongoId().withMessage('Invalid education ID.')],
  handleValidation,
  deleteEducation
);

/* ---------- CERTIFICATES ---------- */
const certificateValidation = [
  body('title').trim().notEmpty().withMessage('Certificate title is required.').isLength({ max: 160 }),
  body('subtitle').optional().trim().isLength({ max: 160 }),
  body('issuer').trim().notEmpty().withMessage('Issuing organization is required.').isLength({ max: 160 }),
  body('orgDetails').optional().trim().isLength({ max: 200 }),
  body('issueDate').trim().notEmpty().withMessage('Issue date is required.').isLength({ max: 80 }),
  body('credentialId').optional().trim().isLength({ max: 120 }),
  body('verifyUrl').optional().trim().custom(isSafeUrlOrPath).withMessage('Verification URL must start with http:// or https://.'),
  body('description').optional().trim().isLength({ max: 1500 }),
  body('fileUrl').optional().trim().custom(isSafeUrlOrPath).withMessage('Invalid certificate file URL.'),
  body('fileMediaId').optional({ values: 'null' }).isMongoId().withMessage('Invalid file media ID.'),
  body('fileType').optional().isIn(['none', 'image', 'pdf']).withMessage('Invalid certificate file type.'),
  body('fileName').optional().trim().isLength({ max: 160 }),
  body('color').optional().trim().isLength({ max: 30 }),
  body('emoji').optional().trim().isLength({ max: 16 }),
  body('published').optional().isBoolean(),
  body('order').optional().isNumeric(),
];

router.get('/certificates', getAdminCertificates);
router.post('/certificates/upload', uploadCertificateFile, uploadCertificateAsset);
router.post('/certificates', certificateValidation, handleValidation, createCertificate);
router.patch(
  '/certificates/reorder',
  [
    body('items').isArray({ min: 1 }).withMessage('Items array is required.'),
    body('items.*.id').isMongoId().withMessage('Invalid certificate ID.'),
    body('items.*.order').isNumeric().withMessage('Order must be a number.'),
  ],
  handleValidation,
  reorderCertificates
);
router.put(
  '/certificates/:id',
  [param('id').isMongoId().withMessage('Invalid certificate ID.'), ...certificateValidation],
  handleValidation,
  updateCertificate
);
router.delete(
  '/certificates/:id',
  [param('id').isMongoId().withMessage('Invalid certificate ID.')],
  handleValidation,
  deleteCertificate
);

/* ---------- GENERAL SETTINGS ---------- */
router.get('/settings', getAdminSettings);
router.put(
  '/settings',
  [
    body('adminAccount.name').optional().trim().notEmpty().isLength({ max: 100 }),
    body('adminAccount.email').optional().trim().isEmail().withMessage('Enter a valid administrator email.').toLowerCase(),
    body('portfolioContact.email').optional().trim().isEmail().withMessage('Enter a valid portfolio email.').toLowerCase(),
    body('portfolioContact.githubUrl').optional().trim().custom(isSafeUrlOrPath).withMessage('Invalid GitHub URL.'),
    body('portfolioContact.linkedinUrl').optional().trim().custom(isSafeUrlOrPath).withMessage('Invalid LinkedIn URL.'),
    body('portfolioContact.telegramUrl').optional().trim().custom(isSafeUrlOrPath).withMessage('Invalid Telegram URL.'),
  ],
  handleValidation,
  updateAdminSettings
);

/* ---------- SECURITY MANAGEMENT ---------- */
router.get('/security/overview', getSecurityOverview);
router.post(
  '/security/change-password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword').notEmpty().withMessage('New password is required.'),
    body('confirmPassword').notEmpty().withMessage('Please confirm your new password.'),
  ],
  handleValidation,
  changePassword
);
router.post('/security/sessions/revoke-others', revokeOtherSessions);
router.delete(
  '/security/sessions/:id',
  [param('id').isMongoId().withMessage('Invalid session ID.')],
  handleValidation,
  revokeSession
);

/* ---------- AUDIT, ACTIVITY & SYSTEM LOGS ---------- */
router.get('/audit-logs', getAuditLogs);
router.get('/audit-logs/export', exportAuditLogsCsv);
// Enforce append-only immutability on audit logs
router.put('/audit-logs', rejectAuditMutation);
router.patch('/audit-logs', rejectAuditMutation);
router.delete('/audit-logs', rejectAuditMutation);
router.put('/audit-logs/:id', rejectAuditMutation);
router.patch('/audit-logs/:id', rejectAuditMutation);
router.delete('/audit-logs/:id', rejectAuditMutation);

router.get('/activity-logs', getActivityLogs);
router.get('/system-logs', getSystemLogs);

/* ---------- BACKUP & MAINTENANCE ---------- */
router.get('/backup', getBackupOverview);
router.post('/backup/create', createBackup);
router.get(
  '/backup/:id/download',
  [param('id').isMongoId().withMessage('Invalid backup ID.')],
  handleValidation,
  downloadBackup
);
router.post('/backup/maintenance/prune', runMaintenancePrune);

export default router;

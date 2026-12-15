import Admin from '../models/Admin.js';
import Profile from '../models/Profile.js';
import SiteSettings from '../models/SiteSettings.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { recordAudit } from '../utils/audit.js';

/* ===== PUBLIC ===== */

// GET /api/settings/public
export const getPublicSettings = asyncHandler(async (_req, res) => {
  const s = await SiteSettings.getGlobal();
  res.json({
    success: true,
    data: {
      publicCvEnabled:    s.publicCvEnabled,
      cvButtonLabel:      s.cvButtonLabel,
      maintenanceMode:    s.maintenanceMode,
      maintenanceMessage: s.maintenanceMessage,
      showServices:       s.showServices,
      showTestimonials:   s.showTestimonials,
      showCertifications: s.showCertifications,
      aiChatEnabled:      s.aiChatEnabled,
      defaultTheme:       s.defaultTheme,
      defaultAccent:      s.defaultAccent,
      seoTitle:           s.seoTitle,
      seoDescription:     s.seoDescription,
    },
  });
});

/* ===== ADMIN ===== */

// GET /api/admin/settings
export const getAdminSettings = asyncHandler(async (req, res) => {
  const [siteSettings, profile] = await Promise.all([
    SiteSettings.getGlobal(),
    Profile.getOrCreateDefault(),
  ]);

  res.json({
    success: true,
    data: {
      admin:        req.admin.toJSON(),
      profile,
      siteSettings,
    },
  });
});

// PUT /api/admin/settings
export const updateAdminSettings = asyncHandler(async (req, res) => {
  const { adminAccount, portfolioContact, siteSettings: nextSite } = req.body;
  const admin = await Admin.findById(req.admin._id).select('+password');
  if (!admin) return res.status(404).json({ success: false, error: 'Administrator not found.' });

  const changedParts = [];

  // 1. Update Administrator account profile / email
  if (adminAccount && typeof adminAccount === 'object') {
    const nextName  = adminAccount.name !== undefined ? String(adminAccount.name).trim() : admin.name;
    const nextEmail = adminAccount.email !== undefined ? String(adminAccount.email).toLowerCase().trim() : admin.email;

    if (nextEmail && nextEmail !== admin.email) {
      if (!adminAccount.currentPassword) {
        return res.status(400).json({
          success: false,
          error: 'Current password is required to change the administrator email address.',
        });
      }
      const passwordOk = await admin.comparePassword(String(adminAccount.currentPassword));
      if (!passwordOk) {
        await recordAudit({
          req,
          admin,
          category: 'security',
          action:   'EMAIL_CHANGE_FAILED',
          entity:   'Admin',
          entityId: admin._id,
          summary:  'Failed email change attempt (incorrect current password)',
          result:   'failure',
        });
        return res.status(401).json({
          success: false,
          error: 'Current password is incorrect.',
        });
      }

      const duplicate = await Admin.findOne({ email: nextEmail, _id: { $ne: admin._id } });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          error: 'Another account already uses that email address.',
        });
      }
      admin.email = nextEmail;
      changedParts.push('admin email');
    }

    if (nextName && nextName !== admin.name) {
      admin.name = nextName.slice(0, 100);
      changedParts.push('admin name');
    }

    await admin.save();
  }

  // 2. Update portfolio contact & social links (synced with Profile)
  const profile = await Profile.getOrCreateDefault();
  if (portfolioContact && typeof portfolioContact === 'object') {
    const allowedContact = [
      'email',
      'phone',
      'location',
      'githubUrl',
      'linkedinUrl',
      'telegramUrl',
      'availability',
      'openToWork',
    ];
    let profileTouched = false;
    for (const key of allowedContact) {
      if (portfolioContact[key] !== undefined) {
        profile[key] = typeof portfolioContact[key] === 'string'
          ? portfolioContact[key].trim()
          : Boolean(portfolioContact[key]);
        profileTouched = true;
      }
    }
    if (profileTouched) {
      await profile.save();
      changedParts.push('portfolio contact/social');
    }
  }

  // 3. Update SiteSettings (visibility & preferences)
  const settings = await SiteSettings.getGlobal();
  if (nextSite && typeof nextSite === 'object') {
    const allowedBool = [
      'publicCvEnabled',
      'allowOldCvAccess',
      'maintenanceMode',
      'showServices',
      'showTestimonials',
      'showCertifications',
      'aiChatEnabled',
      'emailNotificationsEnabled',
    ];
    for (const key of allowedBool) {
      if (nextSite[key] !== undefined) {
        settings[key] = Boolean(nextSite[key]);
      }
    }
    if (nextSite.cvButtonLabel !== undefined && String(nextSite.cvButtonLabel).trim()) {
      settings.cvButtonLabel = String(nextSite.cvButtonLabel).trim().slice(0, 60);
    }
    if (nextSite.maintenanceMessage !== undefined) {
      settings.maintenanceMessage = String(nextSite.maintenanceMessage).trim().slice(0, 300);
    }
    if (nextSite.seoTitle !== undefined && String(nextSite.seoTitle).trim()) {
      settings.seoTitle = String(nextSite.seoTitle).trim().slice(0, 140);
    }
    if (nextSite.seoDescription !== undefined) {
      settings.seoDescription = String(nextSite.seoDescription).trim().slice(0, 320);
    }
    if (['dark', 'light'].includes(nextSite.defaultTheme)) {
      settings.defaultTheme = nextSite.defaultTheme;
    }
    if (['blue', 'green', 'purple', 'orange'].includes(nextSite.defaultAccent)) {
      settings.defaultAccent = nextSite.defaultAccent;
    }

    await settings.save();
    changedParts.push('site preferences');
  }

  await recordAudit({
    req,
    admin,
    category: 'settings',
    action:   'SETTINGS_UPDATE',
    entity:   'SiteSettings',
    entityId: settings._id,
    summary:  `Updated settings (${changedParts.join(', ') || 'preferences'})`,
    result:   'success',
  });

  res.json({
    success: true,
    message: 'Settings saved successfully.',
    data: {
      admin:        admin.toJSON(),
      profile,
      siteSettings: settings,
    },
  });
});

import mongoose from 'mongoose';

const siteSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    // CV controls
    publicCvEnabled: {
      type: Boolean,
      default: true,
    },
    cvButtonLabel: {
      type: String,
      trim: true,
      maxlength: 60,
      default: 'Download CV',
    },
    allowOldCvAccess: {
      type: Boolean,
      default: false,
    },
    // Portfolio visibility & preferences
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    maintenanceMessage: {
      type: String,
      trim: true,
      maxlength: 300,
      default: 'Portfolio is currently undergoing scheduled maintenance. Please check back shortly.',
    },
    showServices: {
      type: Boolean,
      default: true,
    },
    showTestimonials: {
      type: Boolean,
      default: true,
    },
    showCertifications: {
      type: Boolean,
      default: true,
    },
    aiChatEnabled: {
      type: Boolean,
      default: true,
    },
    emailNotificationsEnabled: {
      type: Boolean,
      default: true,
    },
    defaultTheme: {
      type: String,
      enum: ['dark', 'light'],
      default: 'dark',
    },
    defaultAccent: {
      type: String,
      enum: ['blue', 'green', 'purple', 'orange'],
      default: 'blue',
    },
    seoTitle: {
      type: String,
      trim: true,
      maxlength: 140,
      default: 'Obsa Tesfaye Demesa | Full-Stack Developer (MERN)',
    },
    seoDescription: {
      type: String,
      trim: true,
      maxlength: 320,
      default: 'Full-Stack Developer (MERN) and Computer Science student at Haramaya University. Building scalable web applications with React, Node.js, Express, and MongoDB.',
    },
  },
  { timestamps: true }
);

siteSettingsSchema.statics.getGlobal = async function () {
  const existing = await this.findOne({ key: 'global' });
  if (existing) return existing;
  return this.create({ key: 'global' });
};

export default mongoose.model('SiteSettings', siteSettingsSchema);

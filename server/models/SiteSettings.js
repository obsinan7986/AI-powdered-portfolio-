import mongoose from 'mongoose';

const siteSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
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
  },
  { timestamps: true }
);

siteSettingsSchema.statics.getGlobal = async function () {
  const existing = await this.findOne({ key: 'global' });
  if (existing) return existing;
  return this.create({ key: 'global' });
};

export default mongoose.model('SiteSettings', siteSettingsSchema);

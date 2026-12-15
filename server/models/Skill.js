import mongoose from 'mongoose';

export const SKILL_CATEGORIES = [
  'frontend',
  'backend',
  'languages',
  'database',
  'design',
  'tools',
  'other',
];

const skillSchema = new mongoose.Schema(
  {
    name:     { type: String, required: true, trim: true, maxlength: 80 },
    category: {
      type: String,
      required: true,
      enum: SKILL_CATEGORIES,
    },
    // Optional 0-100 proficiency; null means not claimed / hidden progress bar
    level:    { type: Number, min: 0, max: 100, default: null },
    icon:     { type: String, default: '' },
    order:    { type: Number, default: 0 },
    enabled:  { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Skill', skillSchema);

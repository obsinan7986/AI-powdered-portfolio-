import mongoose from 'mongoose';

export const PROJECT_CATEGORIES = [
  'fullstack',
  'frontend',
  'backend',
  'iot',
  'design',
  'other',
];

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      maxlength: [120, 'Title must be 120 characters or fewer'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: [300, 'Short description must be 300 characters or fewer'],
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Full description is required'],
      trim: true,
      maxlength: [3000, 'Full description must be 3000 characters or fewer'],
    },
    category: {
      type: String,
      required: true,
      enum: PROJECT_CATEGORIES,
      default: 'fullstack',
    },
    techStack: [{ type: String, trim: true }],
    liveUrl:   { type: String, trim: true, default: '' },
    githubUrl: { type: String, trim: true, default: '' },
    image:     { type: String, trim: true, default: '/images/placeholder.svg' },
    featured:  { type: Boolean, default: false },
    published: { type: Boolean, default: true },
    order:     { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Auto-generate slug and fallback shortDescription if omitted
projectSchema.pre('validate', function (next) {
  if (!this.slug && this.title) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  if (!this.shortDescription && this.description) {
    this.shortDescription = this.description.length > 220
      ? `${this.description.slice(0, 217).trim()}...`
      : this.description;
  }
  next();
});

export default mongoose.model('Project', projectSchema);

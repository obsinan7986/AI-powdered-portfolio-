import mongoose from 'mongoose';

const educationSchema = new mongoose.Schema(
  {
    institution: {
      type: String,
      required: [true, 'Institution name is required'],
      trim: true,
      maxlength: 160,
    },
    degree: {
      type: String,
      required: [true, 'Degree is required'],
      trim: true,
      maxlength: 160,
    },
    department: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    academicLevel: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    startYear: {
      type: String,
      required: [true, 'Start year is required'],
      trim: true,
      maxlength: 40,
    },
    graduationYear: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2500,
      default: '',
    },
    status: {
      type: String,
      enum: ['current', 'completed'],
      default: 'current',
    },
    published: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Education', educationSchema);

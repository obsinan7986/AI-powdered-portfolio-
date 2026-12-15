import mongoose from 'mongoose';

const certificateSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Certificate title is required'],
      trim: true,
      maxlength: 160,
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    issuer: {
      type: String,
      required: [true, 'Issuing organization is required'],
      trim: true,
      maxlength: 160,
    },
    orgDetails: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    issueDate: {
      type: String,
      required: [true, 'Issue date is required'],
      trim: true,
      maxlength: 80,
    },
    credentialId: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    verifyUrl: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: '',
    },
    fileUrl: {
      type: String,
      trim: true,
      default: '',
    },
    fileMediaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MediaFile',
      default: null,
    },
    fileType: {
      type: String,
      enum: ['none', 'image', 'pdf'],
      default: 'none',
    },
    fileName: {
      type: String,
      trim: true,
      default: '',
    },
    color: {
      type: String,
      trim: true,
      default: '#1e3a8a',
    },
    emoji: {
      type: String,
      trim: true,
      default: '🏆',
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

export default mongoose.model('Certificate', certificateSchema);

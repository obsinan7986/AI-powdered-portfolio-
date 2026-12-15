import mongoose from 'mongoose';

const cvDocumentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      maxlength: 160,
      default: 'Curriculum Vitae',
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    mimeType: {
      type: String,
      required: true,
      enum: ['application/pdf'],
    },
    size: {
      type: Number,
      required: true,
    },
    data: {
      type: Buffer,
      required: true,
      select: false,
    },
    version: {
      type: Number,
      default: 1,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    downloads: {
      type: Number,
      default: 0,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model('CvDocument', cvDocumentSchema);

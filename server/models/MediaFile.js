import mongoose from 'mongoose';

const mediaFileSchema = new mongoose.Schema(
  {
    filename:     { type: String, required: true, trim: true },
    originalName: { type: String, trim: true, default: '' },
    mimeType: {
      type: String,
      required: true,
      enum: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    },
    size:       { type: Number, required: true },
    purpose:    { type: String, enum: ['profile', 'project', 'certificate', 'other'], default: 'other' },
    data:       { type: Buffer, required: true, select: false },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('MediaFile', mediaFileSchema);

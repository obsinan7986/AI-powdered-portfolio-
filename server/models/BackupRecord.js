import mongoose from 'mongoose';

const backupRecordSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['verified', 'failed'],
      required: true,
      index: true,
    },
    verified: {
      type: Boolean,
      default: false,
    },
    checksumSha256: {
      type: String,
      default: '',
    },
    sizeBytes: {
      type: Number,
      default: 0,
    },
    collectionCounts: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    totalRecords: {
      type: Number,
      default: 0,
    },
    durationMs: {
      type: Number,
      default: 0,
    },
    errorMessage: {
      type: String,
      default: '',
      maxlength: 400,
    },
    triggeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    actorName: {
      type: String,
      default: 'Administrator',
      trim: true,
    },
  },
  { timestamps: true }
);

backupRecordSchema.index({ createdAt: -1 });

export default mongoose.model('BackupRecord', backupRecordSchema);

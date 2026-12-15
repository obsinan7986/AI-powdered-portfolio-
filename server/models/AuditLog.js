import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
      index: true,
    },
    actorName: {
      type: String,
      default: 'Administrator',
      trim: true,
    },
    actorEmail: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
    },
    category: {
      type: String,
      enum: [
        'project',
        'skill',
        'profile',
        'experience',
        'education',
        'certificate',
        'cv',
        'message',
        'auth',
        'settings',
        'security',
        'backup',
        'system',
      ],
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    entity: {
      type: String,
      default: '',
      trim: true,
    },
    entityId: {
      type: String,
      default: '',
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    ip: {
      type: String,
      default: '',
      trim: true,
    },
    result: {
      type: String,
      enum: ['success', 'failure'],
      default: 'success',
      index: true,
    },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

export default mongoose.model('AuditLog', auditLogSchema);

import mongoose from 'mongoose';

export const MESSAGE_STATUSES = ['new', 'read', 'replied', 'archived'];

const messageSchema = new mongoose.Schema(
  {
    name:    { type: String, required: true, trim: true, maxlength: 100 },
    email:   { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    subject: { type: String, trim: true, maxlength: 200, default: 'No subject' },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: {
      type: String,
      enum: MESSAGE_STATUSES,
      default: 'new',
      index: true,
    },
    read:       { type: Boolean, default: false },
    replied:    { type: Boolean, default: false },
    repliedAt:  { type: Date, default: null },
    archivedAt: { type: Date, default: null },
    adminNotes: { type: String, trim: true, maxlength: 1000, default: '' },
    // IP stored for abuse prevention
    ip:         { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Message', messageSchema);

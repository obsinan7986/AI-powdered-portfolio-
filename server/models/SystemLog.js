import mongoose from 'mongoose';

const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;

const systemLogSchema = new mongoose.Schema(
  {
    level: {
      type: String,
      enum: ['error', 'warn', 'info'],
      required: true,
      index: true,
    },
    source: {
      type: String,
      enum: ['api', 'database', 'upload', 'auth', 'backup', 'app'],
      required: true,
      index: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    method: {
      type: String,
      default: '',
      trim: true,
    },
    path: {
      type: String,
      default: '',
      trim: true,
    },
    statusCode: {
      type: Number,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: { expireAfterSeconds: THIRTY_DAYS_SECONDS },
    },
  },
  { versionKey: false }
);

systemLogSchema.index({ createdAt: -1 });

export default mongoose.model('SystemLog', systemLogSchema);

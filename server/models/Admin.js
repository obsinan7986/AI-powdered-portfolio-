import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const adminSchema = new mongoose.Schema(
  {
    email:               { type: String, required: true, unique: true, lowercase: true, trim: true },
    password:            { type: String, required: true, minlength: 8, select: false },
    name:                { type: String, default: 'Admin', trim: true },
    role:                { type: String, enum: ['admin'], default: 'admin' },
    isActive:            { type: Boolean, default: true },
    tokenVersion:        { type: Number, default: 0 },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil:           { type: Date, default: null },
    lastLoginAt:         { type: Date, default: null },
    lastLoginIp:         { type: String, default: '' },
  },
  { timestamps: true }
);

// Check whether the account is currently locked due to repeated failed attempts
adminSchema.methods.isLocked = function () {
  return Boolean(this.lockUntil && this.lockUntil.getTime() > Date.now());
};

// Hash password before saving
adminSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare plaintext password to stored hash
adminSchema.methods.comparePassword = async function (plaintext) {
  return bcrypt.compare(plaintext, this.password);
};

// Never return sensitive/internal fields in JSON responses
adminSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.failedLoginAttempts;
  delete obj.lockUntil;
  delete obj.tokenVersion;
  return obj;
};

export default mongoose.model('Admin', adminSchema);

/**
 * Secure Initial Admin Setup Script
 * npm run create-admin
 *
 * Creates or updates the administrator account using ADMIN_EMAIL and
 * ADMIN_PASSWORD from server/.env WITHOUT clearing any portfolio data.
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import Admin from '../models/Admin.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function run() {
  const uri      = process.env.MONGODB_URI;
  const email    = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || '';
  const name     = (process.env.ADMIN_NAME || 'Obsa Tesfaye').trim();

  if (!uri || uri.includes('placeholder') || uri.includes('USERNAME')) {
    console.error('MONGODB_URI is missing or still a placeholder in server/.env.');
    process.exit(1);
  }

  if (!email || !EMAIL_RE.test(email)) {
    console.error('ADMIN_EMAIL in server/.env must be a valid email address.');
    process.exit(1);
  }

  if (!password || password.length < 8) {
    console.error('ADMIN_PASSWORD in server/.env must be at least 8 characters long.');
    process.exit(1);
  }

  await mongoose.connect(uri);

  try {
    let admin = await Admin.findOne({ email }).select('+password');

    if (admin) {
      admin.password            = password;
      admin.name                = name;
      admin.role                = 'admin';
      admin.isActive            = true;
      admin.failedLoginAttempts = 0;
      admin.lockUntil           = null;
      admin.tokenVersion       += 1;
      await admin.save();
      console.log(`Admin account updated securely for: ${admin.email}`);
    } else {
      admin = await Admin.create({
        email,
        password,
        name,
        role:     'admin',
        isActive: true,
      });
      console.log(`Admin account created securely for: ${admin.email}`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('Failed to initialize admin account:', err.message);
  process.exit(1);
});

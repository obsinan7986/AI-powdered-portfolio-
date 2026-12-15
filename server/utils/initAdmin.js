import Admin from '../models/Admin.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Ensures at least one administrator account exists in MongoDB.
 * Reads ADMIN_EMAIL and ADMIN_PASSWORD from server environment variables.
 * Never overwrites or duplicates an existing administrator account.
 */
export async function ensureInitialAdmin() {
  const existingAdminCount = await Admin.countDocuments({ role: 'admin' });
  if (existingAdminCount > 0) {
    return { created: false, reason: 'already_exists' };
  }

  const email    = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || '';
  const name     = (process.env.ADMIN_NAME || 'Obsa Tesfaye').trim();

  if (!email || !EMAIL_RE.test(email) || email === 'admin@example.com') {
    console.warn('Initial admin skipped: set a valid ADMIN_EMAIL in server/.env.');
    return { created: false, reason: 'invalid_email' };
  }

  if (!password || password.length < 8 || password === 'MinimumEightChars!') {
    console.warn('Initial admin skipped: set a strong ADMIN_PASSWORD (min 8 chars) in server/.env.');
    return { created: false, reason: 'invalid_password' };
  }

  // Prevent race/duplicate creation via findOne check + unique email index
  const duplicate = await Admin.findOne({ email });
  if (duplicate) {
    return { created: false, reason: 'already_exists' };
  }

  const admin = await Admin.create({
    email,
    password,
    name,
    role:     'admin',
    isActive: true,
  });

  console.log(`Initial administrator account created for: ${admin.email}`);
  return { created: true, email: admin.email };
}

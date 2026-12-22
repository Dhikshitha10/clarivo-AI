import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import env from '../config/env.js';
import User from '../models/User.js';

/**
 * Server-side admin seeding script.
 * Reads ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_FULL_NAME from environment variables.
 */
const seedAdmin = async () => {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const fullName = (process.env.ADMIN_FULL_NAME || 'CLARIVO Administrator').trim();

  if (!env.mongoUri) {
    console.error('[SeedAdmin] MONGO_URI is required.');
    process.exit(1);
  }
  if (!email || !password) {
    console.error(
      '[SeedAdmin] Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables before running this script.'
    );
    process.exit(1);
  }

  await mongoose.connect(env.mongoUri);

  const existing = await User.findOne({ email });
  const passwordHash = await bcrypt.hash(password, 12);

  if (existing) {
    existing.role = 'admin';
    existing.isActive = true;
    existing.passwordHash = passwordHash;
    existing.fullName = fullName;
    await existing.save();
    console.log(`[SeedAdmin] Updated existing admin account: ${email}`);
  } else {
    await User.create({
      fullName,
      email,
      passwordHash,
      role: 'admin',
      isActive: true,
    });
    console.log(`[SeedAdmin] Created admin account: ${email}`);
  }

  await mongoose.disconnect();
};

seedAdmin().catch((err) => {
  console.error('[SeedAdmin] Error:', err.message);
  process.exit(1);
});

import bcrypt from 'bcryptjs';
import User from '../models/User.js';

export const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set in .env — skipping admin seed');
    return;
  }

  try {
    const existing = await User.findOne({ email }).select('+password');
    const fullPermissions = {
      users: 'admin',
      reports: 'admin',
      articles: 'admin',
      notifications: 'admin',
      analytics: 'admin',
      settings: 'admin',
      audit: 'admin',
      ai: 'admin',
      roles: 'admin',
    };
    if (!existing) {
      const hashedPassword = await bcrypt.hash(password, 12);
      await User.create({
        email,
        password: hashedPassword,
        name: 'Administrator',
        role: 'admin',
        emailVerified: true,
        permissions: fullPermissions,
      });
      console.log(`Admin user seeded: ${email}`);
    } else {
      let changed = false;
      if (existing.role !== 'admin') { existing.role = 'admin'; changed = true; }
      if (existing.emailVerified !== true) { existing.emailVerified = true; changed = true; }
      if (JSON.stringify(existing.permissions || {}) !== JSON.stringify(fullPermissions)) {
        existing.permissions = fullPermissions;
        changed = true;
      }
      const passwordMatch = existing.password ? await bcrypt.compare(password, existing.password) : false;
      if (!passwordMatch) {
        existing.password = await bcrypt.hash(password, 12);
        changed = true;
      }
      if (changed) {
        await existing.save();
        console.log(`Admin user ${email} updated (permissions/password fixed)`);
      }
    }
  } catch (err) {
    console.error('Admin seed error:', err.message);
  }
};

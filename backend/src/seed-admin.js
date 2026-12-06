import mongoose from 'mongoose';
import { config } from './config.js';
import { User } from './models.js';
import { hashPassword } from './utils/password.js';

const email = process.env.ADMIN_EMAIL?.toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const name = process.env.ADMIN_NAME || 'DineFlow Administrator';

if (!email || !password || password.length < 10 || Buffer.byteLength(password, 'utf8') > 72) {
  throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 10 characters) before seeding.');
}

try {
  await mongoose.connect(config.mongoUri);
  const existing = await User.findOne({ role: 'administrator' });
  if (existing) throw new Error('An administrator already exists. Refusing to create another.');
  await User.create({
    name,
    email,
    role: 'administrator',
    status: 'active',
    emailVerifiedAt: new Date(),
    passwordHash: await hashPassword(password),
  });
  console.info(`Administrator account created for ${email}`);
} finally {
  await mongoose.disconnect();
}

import { connectDatabase, disconnectDatabase } from './db.js';
import { hashPassword } from './utils/password.js';
import { createAuthIdentity } from './auth/identity-store.js';
import { User } from './models.js';

const email = process.env.ADMIN_EMAIL?.toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const name = process.env.ADMIN_NAME || 'DineFlow Administrator';

if (!email || !password || password.length < 10 || Buffer.byteLength(password, 'utf8') > 72) {
  throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 10 characters) before seeding.');
}

try {
  await connectDatabase();
  if (await User.exists({ role: 'administrator' })) {
    throw new Error('An administrator already exists. Refusing to create another.');
  }
  await createAuthIdentity({
    name,
    email,
    role: 'administrator',
    status: 'active',
    passwordHash: await hashPassword(password),
  });
  console.info(`Administrator account created for ${email}`);
} finally {
  await disconnectDatabase();
}

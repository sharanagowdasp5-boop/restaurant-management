import { User } from '../models.js';

export async function findAuthUserById(id) {
  return User.findById(id);
}

export async function findAuthUserByEmail(email, { includePasswordHash = false } = {}) {
  const query = User.findOne({ email: email.toLowerCase() });
  if (includePasswordHash) query.select('+passwordHash');
  return query;
}

export async function findAuthUserByPhone(phone) {
  return User.findOne({ phone });
}

export async function findAuthUserByPhoneWithPassword(phone) {
  const query = User.findOne({ phone });
  query.select('+passwordHash');
  return query;
}

export async function findAuthUserByGoogleSubject(subject) {
  const query = User.findOne({ googleSubject: subject });
  query.select('+googleSubject');
  return query;
}

const mutableFields = new Set([
  'name',
  'email',
  'phone',
  'passwordHash',
  'googleSubject',
  'role',
  'status',
  'termsAcceptedAt',
  'passwordChangedAt',
]);

export async function updateAuthUser(id, changes) {
  const user = await User.findById(id);
  if (!user) return null;
  for (const [field, value] of Object.entries(changes)) {
    if (mutableFields.has(field)) user[field] = value;
  }
  await user.save();
  return user;
}

export function publicAuthUser(user) {
  return {
    id: user.id || String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
  };
}

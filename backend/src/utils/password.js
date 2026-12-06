import bcrypt from 'bcryptjs';

export function hashPassword(password) {
  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new RangeError('Password cannot exceed 72 UTF-8 bytes');
  }
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

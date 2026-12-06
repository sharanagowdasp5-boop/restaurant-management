import { createHash, randomBytes } from 'node:crypto';
import { InvitationToken, PasswordResetToken } from './models.js';

const resetLifetimeMs = 30 * 60 * 1000;
const invitationLifetimeMs = 72 * 60 * 60 * 1000;
const hashToken = (token) => createHash('sha256').update(token).digest('hex');
const tokenValue = () => randomBytes(32).toString('base64url');

async function issueToken(Model, filter, values, lifetimeMs) {
  const now = new Date();
  await Model.updateMany({ ...filter, usedAt: null }, { $set: { usedAt: now } });
  const token = tokenValue();
  await Model.create({
    ...values,
    tokenHash: hashToken(token),
    expiresAt: new Date(now.getTime() + lifetimeMs),
  });
  return token;
}

async function consumeToken(Model, token, filter = {}) {
  const now = new Date();
  return Model.findOneAndUpdate(
    { ...filter, tokenHash: hashToken(token), usedAt: null, expiresAt: { $gt: now } },
    { $set: { usedAt: now } },
    { new: true },
  );
}

export function issuePasswordResetToken(userId) {
  return issueToken(PasswordResetToken, { user: userId }, { user: userId }, resetLifetimeMs);
}

export function consumePasswordResetToken(token) {
  return consumeToken(PasswordResetToken, token);
}

export function issueInvitationToken(userId, purpose) {
  return issueToken(
    InvitationToken,
    { user: userId, purpose },
    { user: userId, purpose },
    invitationLifetimeMs,
  );
}

export function consumeInvitationToken(token, purpose) {
  return consumeToken(InvitationToken, token, { purpose });
}

export async function deleteUserActionTokens(userId) {
  await Promise.all([
    PasswordResetToken.deleteMany({ user: userId }),
    InvitationToken.deleteMany({ user: userId }),
  ]);
}

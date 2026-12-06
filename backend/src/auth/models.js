import mongoose from 'mongoose';

const { Schema, model, models } = mongoose;

const passwordResetTokenSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  tokenHash: { type: String, required: true, unique: true, select: false },
  expiresAt: { type: Date, required: true },
  usedAt: Date,
}, { timestamps: true });
passwordResetTokenSchema.index({ user: 1, expiresAt: 1 });
passwordResetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const invitationTokenSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  purpose: { type: String, enum: ['staff_invite', 'admin_invite'], required: true },
  tokenHash: { type: String, required: true, unique: true, select: false },
  expiresAt: { type: Date, required: true },
  usedAt: Date,
}, { timestamps: true });
invitationTokenSchema.index({ user: 1, purpose: 1, expiresAt: 1 });
invitationTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const authSessionSchema = new Schema({
  sessionId: { type: String, required: true, unique: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  rememberMe: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true },
  lastUsedAt: Date,
  revokedAt: Date,
}, { timestamps: true });
authSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const authRefreshTokenSchema = new Schema({
  sessionId: { type: String, required: true, index: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true, select: false },
  expiresAt: { type: Date, required: true },
  usedAt: Date,
}, { timestamps: true });
authRefreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PasswordResetToken = models.PasswordResetToken || model('PasswordResetToken', passwordResetTokenSchema);
export const InvitationToken = models.InvitationToken || model('InvitationToken', invitationTokenSchema);
export const AuthSession = models.AuthSession || model('AuthSession', authSessionSchema);
export const AuthRefreshToken = models.AuthRefreshToken || model('AuthRefreshToken', authRefreshTokenSchema);

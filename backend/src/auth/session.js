import { createHash, randomBytes, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/errors.js';
import { config } from '../config.js';
import { AuthRefreshToken, AuthSession } from './models.js';
import { User } from '../models.js';
import { publicAuthUser } from './identity.js';

const accessCookieMaxAge = 15 * 60 * 1000;
const shortSessionMs = 12 * 60 * 60 * 1000;
const rememberedSessionMs = 30 * 24 * 60 * 60 * 1000;
const hashToken = (token) => createHash('sha256').update(token).digest('hex');
const accessCookieOptions = () => ({
  httpOnly: true,
  secure: config.nodeEnv === 'production',
  sameSite: 'strict',
  path: '/',
  maxAge: accessCookieMaxAge,
});

function setCookies(res, user, sessionId, refreshToken, rememberMe) {
  const accessToken = jwt.sign(
    { sub: user.id, sid: sessionId },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn },
  );
  res.cookie(config.cookieName, accessToken, accessCookieOptions());
  res.cookie(config.refreshCookieName, refreshToken, {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'strict',
    path: '/api/auth',
    ...(rememberMe ? { maxAge: rememberedSessionMs } : {}),
  });
}

export async function createSession(res, user, rememberMe = false) {
  const sessionId = randomUUID();
  const refreshToken = randomBytes(48).toString('base64url');
  const expiresAt = new Date(Date.now() + (rememberMe ? rememberedSessionMs : shortSessionMs));
  await AuthSession.create({
    sessionId,
    user: user.id,
    rememberMe,
    expiresAt,
  });
  await AuthRefreshToken.create({
    sessionId,
    user: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt,
  });
  setCookies(res, user, sessionId, refreshToken, rememberMe);
}

export async function rotateSession(req, res) {
  const oldToken = req.cookies[config.refreshCookieName];
  if (!oldToken) throw new AppError('Authentication required', 401);

  const now = new Date();
  const refreshRecord = await AuthRefreshToken.findOne({ tokenHash: hashToken(oldToken) });
  if (!refreshRecord) throw new AppError('Session is invalid or expired', 401);

  const session = await AuthSession.findOne({ sessionId: refreshRecord.sessionId });
  if (!session) throw new AppError('Session is invalid or expired', 401);
  if (refreshRecord.usedAt || refreshRecord.expiresAt <= now
    || session.revokedAt || session.expiresAt <= now) {
    await AuthSession.updateOne(
      { sessionId: session.sessionId, revokedAt: null },
      { $set: { revokedAt: now } },
    );
    throw new AppError('Session is invalid or expired', 401);
  }

  const consumed = await AuthRefreshToken.findOneAndUpdate(
    { _id: refreshRecord.id, usedAt: null, expiresAt: { $gt: now } },
    { $set: { usedAt: now } },
    { new: true },
  );
  if (!consumed) {
    await AuthSession.updateOne(
      { sessionId: session.sessionId, revokedAt: null },
      { $set: { revokedAt: now } },
    );
    throw new AppError('Session is invalid or expired', 401);
  }

  const user = await User.findById(session.user);
  if (!user || user.status !== 'active') {
    await AuthSession.updateOne(
      { sessionId: session.sessionId, revokedAt: null },
      { $set: { revokedAt: now } },
    );
    throw new AppError('Account is unavailable', 401);
  }

  const expiresAt = new Date(Date.now() + (session.rememberMe ? rememberedSessionMs : shortSessionMs));
  const updatedSession = await AuthSession.findOneAndUpdate(
    { sessionId: session.sessionId, revokedAt: null, expiresAt: { $gt: now } },
    { $set: { expiresAt, lastUsedAt: now } },
    { new: true },
  );
  if (!updatedSession) throw new AppError('Session is invalid or expired', 401);

  const nextToken = randomBytes(48).toString('base64url');
  await AuthRefreshToken.create({
    sessionId: session.sessionId,
    user: user.id,
    tokenHash: hashToken(nextToken),
    expiresAt,
  });
  setCookies(res, user, session.sessionId, nextToken, session.rememberMe);
  return publicAuthUser(user);
}

export async function revokeRequestSession(req) {
  const refreshToken = req.cookies[config.refreshCookieName];
  let sessionId;

  if (refreshToken) {
    const record = await AuthRefreshToken.findOne({ tokenHash: hashToken(refreshToken) });
    sessionId = record?.sessionId;
  }

  if (!sessionId) {
    const accessToken = req.cookies[config.cookieName];
    if (accessToken) {
      try {
        const payload = jwt.verify(accessToken, config.jwtSecret);
        if (typeof payload !== 'string') sessionId = payload.sid;
      } catch (error) {
        if (!['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) throw error;
      }
    }
  }

  if (!sessionId) return null;
  const session = await AuthSession.findOneAndUpdate(
    { sessionId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
    { new: true },
  );
  return session?.user ? String(session.user) : null;
}

export function clearSessionCookies(res) {
  const options = { httpOnly: true, secure: config.nodeEnv === 'production', sameSite: 'strict', path: '/' };
  res.clearCookie(config.cookieName, options);
  res.clearCookie(config.refreshCookieName, { ...options, path: '/api/auth' });
}

export function sessionCookieNames() {
  return { access: config.cookieName, refresh: config.refreshCookieName };
}

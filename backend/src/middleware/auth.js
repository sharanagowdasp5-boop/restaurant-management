import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { User } from '../models.js';
import { AuthSession } from '../auth/models.js';
import { AppError, asyncHandler } from '../utils/errors.js';
export { authorize } from './authorize.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const token = req.cookies[config.cookieName];
  if (!token) throw new AppError('Authentication required', 401);

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new AppError('Session is invalid or expired', 401);
  }

  if (typeof payload === 'string'
    || typeof payload.sid !== 'string'
    || typeof payload.sub !== 'string'
    || !/^[a-f\d]{24}$/i.test(payload.sub)) {
    throw new AppError('Session is invalid or expired', 401);
  }

  const [session, user] = await Promise.all([
    AuthSession.findOne({
      sessionId: payload.sid,
      user: payload.sub,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }),
    User.findById(payload.sub),
  ]);
  if (!session || !user || user.status !== 'active') {
    throw new AppError('Account is unavailable or the session has expired', 401);
  }
  if (user.passwordChangedAt && payload.iat * 1000 < new Date(user.passwordChangedAt).getTime()) {
    throw new AppError('Session is invalid or expired', 401);
  }

  req.authUser = user;
  req.user = user;
  next();
});

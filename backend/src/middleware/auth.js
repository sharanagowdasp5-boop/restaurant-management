import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { User } from '../models.js';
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

  const user = await User.findById(payload.sub).select('name email role status passwordChangedAt');
  if (!user || user.status !== 'active') throw new AppError('Account is unavailable', 401);
  if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime()) {
    throw new AppError('Session is invalid or expired', 401);
  }
  req.user = user;
  next();
});

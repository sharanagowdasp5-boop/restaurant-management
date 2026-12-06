import { AppError } from '../utils/errors.js';

export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.authUser || !allowedRoles.includes(req.authUser.role)) {
      return next(new AppError('You do not have permission to access this resource', 403));
    }
    return next();
  };
}

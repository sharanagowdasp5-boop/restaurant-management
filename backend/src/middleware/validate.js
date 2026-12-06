import { AppError } from '../utils/errors.js';

export function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse({ body: req.body ?? {}, params: req.params, query: req.query });
    if (!result.success) {
      return next(new AppError(result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; '), 400));
    }
    req.validated = result.data;
    return next();
  };
}

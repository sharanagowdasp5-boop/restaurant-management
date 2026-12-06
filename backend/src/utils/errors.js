export class AppError extends Error {
  constructor(message, statusCode = 500, { expose = false, cause } = {}) {
    super(message, cause ? { cause } : undefined);
    this.statusCode = statusCode;
    this.expose = expose;
  }
}

export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

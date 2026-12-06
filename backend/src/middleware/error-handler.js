export function notFound(_req, res) {
  res.status(404).json({ error: 'Route not found' });
}

export function errorHandler(error, req, res, _next) {
  req.log?.error({ err: error }, 'Request failed');
  if (error.code === 11000) {
    return res.status(409).json({ error: 'A record with that value already exists' });
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid request data' });
  }
  const status = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  return res.status(status).json({ error: status >= 500 ? 'An unexpected server error occurred' : error.message });
}

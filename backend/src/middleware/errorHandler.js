/**
 * 404 handler — runs when no route matched.
 */
function notFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Central error handler. Any `next(err)` or thrown error in an async handler
 * (wrapped by asyncHandler) ends up here. Hides internals in production.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const isServerError = status >= 500;

  if (isServerError) {
    console.error('✗ Unhandled error:', err);
  }

  res.status(status).json({
    error: isServerError && process.env.NODE_ENV === 'production'
      ? 'Something went wrong on our end.'
      : err.message || 'Internal server error.',
  });
}

/**
 * Wraps an async route handler so rejected promises are forwarded to the
 * error handler instead of crashing the process.
 */
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = { notFound, errorHandler, asyncHandler };

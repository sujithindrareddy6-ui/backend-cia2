/**
 * Operational application error with HTTP status code, machine-readable code, and field details.
 */
class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Catch-all middleware for unknown routes.
 */
function notFoundHandler(req, res, next) {
  next(
    new AppError(
      `Route not found: ${req.method} ${req.originalUrl}`,
      404,
      'NOT_FOUND'
    )
  );
}

/**
 * Centralized Express error handler returning:
 * { success: false, error: { code, message, details } }
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'An unexpected internal error occurred.';
  let details = err.details || null;

  // Malformed JSON request payload
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON in request body.';
    details = null;
  }

  // Mongoose invalid ObjectId / CastError
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid identifier provided for "${err.path}".`;
    details = { [err.path]: `Invalid value "${err.value}"` };
  }

  // Mongoose schema ValidationError
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed. Please check the submitted fields.';
    details = {};
    for (const [field, fieldErr] of Object.entries(err.errors)) {
      details[field] = fieldErr.message;
    }
  }

  // MongoDB duplicate key error (e.g., duplicate normalizedUrl)
  if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_RESOURCE';
    const key = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    if (key === 'normalizedUrl' || key === 'url') {
      message = 'A study resource with this URL already exists.';
      details = { url: message };
    } else {
      message = `A record with this ${key} already exists.`;
      details = { [key]: message };
    }
  }

  // Avoid leaking internal error details in production for 500s
  if (statusCode >= 500) {
    console.error('[Server Error]', err);
    if (process.env.NODE_ENV === 'production') {
      message = 'Internal server error. Please try again later.';
      details = null;
    }
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      details,
    },
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};

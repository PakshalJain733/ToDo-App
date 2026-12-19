const env = require('../config/env');
const AppError = require('../utils/AppError');

function notFoundHandler(_req, _res, next) {
  next(new AppError(404, 'Route not found', 'NOT_FOUND'));
}

function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'An unexpected error occurred';
  let details = err.details;

  // Mongoose duplicate key error
  if (err && err.code === 11000) {
    statusCode = 409;
    code = 'CONFLICT';
    const field = err.keyPattern ? Object.keys(err.keyPattern)[0] : 'field';
    message = field === 'email' ? 'An account with this email already exists' : `Duplicate ${field}`;
  } else if (err && err.name === 'CastError') {
    statusCode = 404;
    code = 'NOT_FOUND';
    message = 'Resource not found';
  } else if (err && err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = details[0]?.message || 'Validation failed';
  } else if (err && err.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Invalid JSON payload';
  } else if (err && err.type === 'entity.too.large') {
    statusCode = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Request body exceeds the maximum allowed size';
  }

  if (statusCode >= 500 && env.NODE_ENV !== 'test') {
    console.error('[error]', err);
  }

  const payload = {
    error: {
      code,
      message: statusCode >= 500 && env.NODE_ENV === 'production' ? 'Internal server error' : message,
    },
  };

  if (details && details.length > 0) {
    payload.error.details = details;
  }

  res.status(statusCode).json(payload);
}

module.exports = { notFoundHandler, errorHandler };

const env = require('../config/env');
const AppError = require('../utils/AppError');

module.exports = function errorHandler(error, req, res, next) {
  const statusCode = error.statusCode || 500;
  const code = error.code || 'INTERNAL_ERROR';
  const details = error.details || null;

  if (statusCode >= 500) {
    console.error(JSON.stringify({
      level: 'error',
      requestId: req.id,
      method: req.method,
      path: req.originalUrl,
      message: error.message,
    }));
  }

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 && env.nodeEnv === 'production'
      ? 'An unexpected error occurred'
      : error.message,
    code,
    details,
  });
};


import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

export const notFound = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));
};

export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let status = err.status || 'error';

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    status = 'fail';
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `A record with that ${field} already exists.`;
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    status = 'fail';
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(' ');
  }

  // Multer upload errors
  if (err.name === 'MulterError') {
    statusCode = 400;
    status = 'fail';
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Uploaded file exceeds the maximum allowed size limit.';
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'Too many files uploaded in a single submission (max 5).';
    }
  }

  const response = {
    success: false,
    status,
    message,
    ...(err.details ? { details: err.details } : {}),
    ...(env.nodeEnv === 'development' ? { stack: err.stack } : {}),
  };

  res.status(statusCode).json(response);
};

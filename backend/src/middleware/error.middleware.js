export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', options = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = options.isOperational ?? true;
    this.cause = options.cause;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} was not found.`
    }
  });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }

  let statusCode = error.statusCode || 500;
  let code = error.code || 'INTERNAL_ERROR';
  let message = error.message || 'An unexpected error occurred.';

  if (error.name === 'MulterError') {
    statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    code = error.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'UPLOAD_ERROR';
    message = error.code === 'LIMIT_FILE_SIZE'
      ? 'The uploaded file is too large.'
      : 'The uploaded file could not be processed.';
  } else if (error.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'The provided data is invalid.';
  } else if (error.name === 'MongoServerError' && error.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_RESOURCE';
    message = 'A resource with the same identifier already exists.';
  } else if (error.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_IDENTIFIER';
    message = 'The provided identifier is invalid.';
  }

  if (statusCode >= 500) {
    console.error(error);

    if (!error.isOperational) {
      message = 'An unexpected server error occurred.';
      code = 'INTERNAL_ERROR';
    }
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message
    }
  });
}

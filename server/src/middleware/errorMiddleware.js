  class ApiError extends Error {
    constructor(statusCode, message, errors = []) {
      super(message);
      this.statusCode = statusCode;
      this.errors = errors;
      this.isOperational = true;
    }
  }

  const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

  const errorMiddleware = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Internal Server Error';

    // Mongoose duplicate key
    if (err.code === 11000) {
      const field = Object.keys(err.keyValue)[0];
      message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
      statusCode = 409;
    }

    // Mongoose validation error
    if (err.name === 'ValidationError') {
      message = Object.values(err.errors)
        .map((e) => e.message)
        .join(', ');
      statusCode = 400;
    }

    // Mongoose CastError
    if (err.name === 'CastError') {
      message = `Resource not found`;
      statusCode = 404;
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
      message = 'Invalid token. Please login again.';
      statusCode = 401;
    }
    if (err.name === 'TokenExpiredError') {
      message = 'Token expired. Please login again.';
      statusCode = 401;
    }

    res.status(statusCode).json({
      success: false,
      message,
      errors: err.errors || [],
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
  };

module.exports = { ApiError, asyncHandler, errorMiddleware };

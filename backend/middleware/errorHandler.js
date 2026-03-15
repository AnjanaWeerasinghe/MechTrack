const mongoose = require('mongoose');

// Custom Error Class
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Handle Cast Error (Invalid MongoDB ObjectId)
const handleCastErrorDB = (err) => {
  const message = `Invalid ${err.path}: ${err.value}`;
  return new AppError(message, 400);
};

// Handle Duplicate Fields Error
const handleDuplicateFieldsDB = (err) => {
  const field = Object.keys(err.keyValue)[0];
  const value = err.keyValue[field];
  const message = `${field.charAt(0).toUpperCase() + field.slice(1)} '${value}' already exists. Please use a different value.`;
  return new AppError(message, 409);
};

// Handle Validation Error
const handleValidationErrorDB = (err) => {
  const errors = Object.values(err.errors).map(el => el.message);
  const message = `Invalid input data: ${errors.join('. ')}`;
  return new AppError(message, 400);
};

// Handle JWT Error
const handleJWTError = () =>
  new AppError('Invalid token. Please log in again.', 401);

// Handle JWT Expired Error
const handleJWTExpiredError = () =>
  new AppError('Your token has expired. Please log in again.', 401);

// Send Error for Development
const sendErrorDev = (err, req, res) => {
  // API
  if (req.originalUrl.startsWith('/api')) {
    return res.status(err.statusCode).json({
      status: err.status,
      error: err,
      message: err.message,
      stack: err.stack,
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      method: req.method
    });
  }

  // RENDERED WEBSITE
  console.error('ERROR 💥', err);
  return res.status(err.statusCode).render('error', {
    title: 'Something went wrong!',
    msg: err.message
  });
};

// Send Error for Production
const sendErrorProd = (err, req, res) => {
  // API
  if (req.originalUrl.startsWith('/api')) {
    // A) Operational, trusted error: send message to client
    if (err.isOperational) {
      return res.status(err.statusCode).json({
        status: err.status,
        message: err.message,
        timestamp: new Date().toISOString(),
        requestId: req.id || 'unknown'
      });
    }
    
    // B) Programming or other unknown error: don't leak error details
    // 1) Log error
    console.error('ERROR 💥', err);
    
    // 2) Send generic message
    return res.status(500).json({
      status: 'error',
      message: 'Something went wrong!',
      timestamp: new Date().toISOString(),
      requestId: req.id || 'unknown'
    });
  }

  // RENDERED WEBSITE
  // A) Operational, trusted error: send message to client
  if (err.isOperational) {
    console.log(err);
    return res.status(err.statusCode).render('error', {
      title: 'Something went wrong!',
      msg: err.message
    });
  }
  
  // B) Programming or other unknown error: don't leak error details
  // 1) Log error
  console.error('ERROR 💥', err);
  
  // 2) Send generic message
  return res.status(err.statusCode).render('error', {
    title: 'Something went wrong!',
    msg: 'Please try again later.'
  });
};

// Handle Rate Limiting Errors
const handleRateLimitError = () => {
  return new AppError('Too many requests from this IP. Please try again later.', 429);
};

// Handle File Upload Errors
const handleMulterError = (err) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return new AppError('File too large. Please upload a smaller file.', 400);
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return new AppError('Unexpected file field. Please check your file upload.', 400);
  }
  return new AppError('File upload error. Please try again.', 400);
};

// Main Error Handling Middleware
const globalErrorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Log error details for monitoring
  console.error('Global Error Handler:', {
    message: err.message,
    statusCode: err.statusCode,
    path: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString(),
    stack: err.stack
  });

  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(err, req, res);
  } else if (process.env.NODE_ENV === 'production') {
    let error = { ...err };
    error.message = err.message;

    // MongoDB Errors
    if (error.name === 'CastError') error = handleCastErrorDB(error);
    if (error.code === 11000) error = handleDuplicateFieldsDB(error);
    if (error.name === 'ValidationError') error = handleValidationErrorDB(error);
    
    // JWT Errors
    if (error.name === 'JsonWebTokenError') error = handleJWTError();
    if (error.name === 'TokenExpiredError') error = handleJWTExpiredError();
    
    // Rate Limiting Errors
    if (error.name === 'TooManyRequestsError') error = handleRateLimitError();
    
    // File Upload Errors
    if (error.name === 'MulterError') error = handleMulterError(error);

    sendErrorProd(error, req, res);
  }
};

// Catch Async Errors
const catchAsync = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
};

// Handle 404 Errors
const notFound = (req, res, next) => {
  const error = new AppError(`Route ${req.originalUrl} not found`, 404);
  next(error);
};

// Validation Error Response
const validationError = (errors) => {
  const message = errors.map(err => err.msg).join('. ');
  return new AppError(message, 400);
};

// Database Connection Error Handler
const handleDBConnectionError = (error) => {
  console.error('Database connection failed:', error.message);
  
  if (error.name === 'MongooseServerSelectionError') {
    console.error('MongoDB server selection failed. Please check if MongoDB is running.');
  } else if (error.name === 'MongoNetworkError') {
    console.error('MongoDB network error. Please check your connection.');
  } else if (error.name === 'MongooseTimeoutError') {
    console.error('MongoDB connection timeout. Please check your network.');
  }
  
  return new AppError('Database connection failed', 503);
};

// Business Logic Error Handlers
const businessLogicErrors = {
  INSUFFICIENT_PERMISSIONS: (message = 'Insufficient permissions') => 
    new AppError(message, 403),
  
  RESOURCE_NOT_FOUND: (resource = 'Resource') => 
    new AppError(`${resource} not found`, 404),
  
  DUPLICATE_RESOURCE: (resource = 'Resource') => 
    new AppError(`${resource} already exists`, 409),
  
  INVALID_OPERATION: (message = 'Invalid operation') => 
    new AppError(message, 400),
  
  PRECONDITION_FAILED: (message = 'Precondition failed') => 
    new AppError(message, 412),
  
  ACCOUNT_LOCKED: () => 
    new AppError('Account is locked due to too many failed attempts', 423),
  
  ACCOUNT_SUSPENDED: () => 
    new AppError('Account has been suspended', 403),
  
  INVALID_CREDENTIALS: () => 
    new AppError('Invalid username or password', 401),
  
  TOKEN_EXPIRED: () => 
    new AppError('Token has expired', 401),
  
  RATE_LIMITED: (retryAfter = 60) => {
    const error = new AppError('Too many requests. Please try again later.', 429);
    error.retryAfter = retryAfter;
    return error;
  },
  
  MAINTENANCE_MODE: () => 
    new AppError('System is under maintenance. Please try again later.', 503)
};

// Request logging for errors
const logRequest = (req, res, next) => {
  req.requestTime = new Date().toISOString();
  req.id = Math.random().toString(36).substr(2, 9);
  
  console.log(`[${req.requestTime}] ${req.method} ${req.originalUrl} - IP: ${req.ip} - ID: ${req.id}`);
  
  next();
};

// Response time tracking
const responseTime = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${req.id}] Response time: ${duration}ms - Status: ${res.statusCode}`);
  });
  
  next();
};

// Health check error handler
const healthCheckError = (service) => {
  return new AppError(`${service} service is unavailable`, 503);
};

module.exports = {
  // Error Classes
  AppError,
  
  // Main Error Handler
  globalErrorHandler,
  
  // Utility Functions
  catchAsync,
  notFound,
  validationError,
  handleDBConnectionError,
  healthCheckError,
  
  // Business Logic Errors
  businessLogicErrors,
  
  // Middleware
  logRequest,
  responseTime,
  
  // Error Types for Reference
  ERROR_TYPES: {
    VALIDATION: 'VALIDATION_ERROR',
    AUTHENTICATION: 'AUTHENTICATION_ERROR',
    AUTHORIZATION: 'AUTHORIZATION_ERROR',
    NOT_FOUND: 'NOT_FOUND_ERROR',
    DUPLICATE: 'DUPLICATE_ERROR',
    RATE_LIMIT: 'RATE_LIMIT_ERROR',
    DATABASE: 'DATABASE_ERROR',
    EXTERNAL_SERVICE: 'EXTERNAL_SERVICE_ERROR',
    BUSINESS_LOGIC: 'BUSINESS_LOGIC_ERROR'
  }
};
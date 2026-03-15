const jwt = require('jsonwebtoken');
const { User } = require('../models');

// Generate JWT Token
const generateToken = (userId, role) => {
  return jwt.sign(
    { 
      id: userId,
      role: role,
      iat: Math.floor(Date.now() / 1000)
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRE || '24h'
    }
  );
};

// Verify JWT Token
const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new Error('Token has expired');
    } else if (error.name === 'JsonWebTokenError') {
      throw new Error('Invalid token');
    } else {
      throw new Error('Token verification failed');
    }
  }
};

// Authentication Middleware
const authenticate = async (req, res, next) => {
  try {
    let token;

    // Check for token in Authorization header (Bearer token)
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      try {
        // Get token from header
        token = req.headers.authorization.split(' ')[1];
      } catch (error) {
        return res.status(401).json({
          success: false,
          message: 'Invalid authorization header format'
        });
      }
    }

    // Check if token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided'
      });
    }

    try {
      // Verify token
      const decoded = verifyToken(token);

      // Get user from database
      const user = await User.findById(decoded.id).select('-password').populate('mechanicProfile');
      
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Token invalid. User not found'
        });
      }

      if (user.status !== 'active') {
        return res.status(401).json({
          success: false,
          message: 'Account has been deactivated'
        });
      }

      // Add user to request
      req.user = {
        id: user._id,
        username: user.username,
        role: user.role,
        status: user.status
      };

      next();

    } catch (error) {
      return res.status(401).json({
        success: false,
        message: error.message || 'Token verification failed'
      });
    }

  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during authentication'
    });
  }
};

// Authorization Middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. User not authenticated'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient permissions'
      });
    }

    next();
  };
};

// Rate limiting middleware for authentication endpoints
const authRateLimit = (maxAttempts, windowMs) => {
  const attempts = new Map();
  
  return (req, res, next) => {
    const key = req.ip + req.route.path;
    const now = Date.now();
    const windowStart = now - windowMs;
    
    // Clean old attempts
    for (const [k, v] of attempts.entries()) {
      if (v.timestamp < windowStart) {
        attempts.delete(k);
      }
    }
    
    // Check current attempts
    const currentAttempts = attempts.get(key);
    if (currentAttempts && currentAttempts.count >= maxAttempts) {
      return res.status(429).json({
        success: false,
        message: 'Too many authentication attempts. Please try again later.'
      });
    }
    
    // Increment attempts
    if (currentAttempts) {
      currentAttempts.count++;
    } else {
      attempts.set(key, { count: 1, timestamp: now });
    }
    
    next();
  };
};

module.exports = {
  generateToken,
  verifyToken,
  authenticate,
  authorize,
  authRateLimit
};
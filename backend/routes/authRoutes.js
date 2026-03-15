const express = require('express');
const {
  login,
  register,
  getProfile,
  changePassword,
  logout
} = require('../controllers/authController');
const { authenticate, authorize } = require('../middleware/auth');
const { 
  validateLogin,
  validateRegistration,
  validatePasswordChange
} = require('../middleware/validation');

const router = express.Router();

// Authentication routes
router.post('/login', validateLogin, login);
router.post('/register', authenticate, authorize('admin'), validateRegistration, register);
router.get('/profile', authenticate, getProfile);
router.get('/me', authenticate, getProfile);
router.put('/change-password', authenticate, validatePasswordChange, changePassword);
router.post('/logout', authenticate, logout);

module.exports = router;
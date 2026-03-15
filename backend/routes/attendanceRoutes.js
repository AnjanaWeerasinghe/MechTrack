const express = require('express');
const {
  clockIn,
  clockOut,
  getAttendanceStatus,
  getAttendanceHistory,
  getAttendanceReport,
  markAttendanceManually
} = require('../controllers/attendanceController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateAttendance } = require('../middleware/validation');

const router = express.Router();

// Protect all routes
router.use(authenticate);

// Attendance routes
router.post('/clock-in', authorize('mechanic'), clockIn);
router.post('/clock-out', authorize('mechanic'), clockOut);
router.get('/status', authorize('mechanic'), getAttendanceStatus);
router.get('/history', getAttendanceHistory);
router.get('/report', authorize('admin'), getAttendanceReport);
router.post('/manual', authorize('admin'), validateAttendance, markAttendanceManually);

module.exports = router;
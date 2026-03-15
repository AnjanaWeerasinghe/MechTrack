const express = require('express');
const {
  createJob,
  getAllJobs,
  getJob,
  updateJob,
  deleteJob,
  assignJob,
  getJobStats
} = require('../controllers/jobController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateJob, validateJobUpdate, validateJobAssignment } = require('../middleware/validation');

const router = express.Router();

// Protect all routes
router.use(authenticate);

// Job management routes
router.route('/')
  .post(authorize('admin'), validateJob, createJob)
  .get(getAllJobs);

router.get('/stats', authorize('admin'), getJobStats);

router.route('/:id')
  .get(getJob)
  .put(validateJobUpdate, updateJob)
  .delete(authorize('admin'), deleteJob);

router.put('/:id/assign', authorize('admin'), validateJobAssignment, assignJob);

module.exports = router;
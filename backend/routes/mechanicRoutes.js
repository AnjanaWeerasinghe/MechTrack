const express = require('express');
const {
  createMechanic,
  getAllMechanics,
  getMechanic,
  updateMechanic,
  deactivateMechanic,
  getMechanicsBySkill,
  getMechanicStats
} = require('../controllers/mechanicController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateMechanic, validateMechanicUpdate } = require('../middleware/validation');

const router = express.Router();

// Protect all routes
router.use(authenticate);

// Mechanic management routes
router.route('/')
  .post(authorize('admin'), validateMechanic, createMechanic)
  .get(authorize('admin'), getAllMechanics);

router.route('/:id')
  .get(getMechanic)
  .put(validateMechanicUpdate, updateMechanic)
  .delete(authorize('admin'), deactivateMechanic);

router.get('/skills/:skill', authorize('admin'), getMechanicsBySkill);
router.get('/:id/stats', getMechanicStats);

module.exports = router;
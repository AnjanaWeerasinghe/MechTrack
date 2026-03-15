const Joi = require('joi');

// Validation middleware function
const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }
    next();
  };
};

// ObjectId validation middleware
const validateObjectId = (paramName) => {
  return (req, res, next) => {
    const id = req.params[paramName];
    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid ${paramName} format`
      });
    }
    next();
  };
};

// Schema definitions
const schemas = {
  // Authentication schemas
  login: Joi.object({
    username: Joi.string().required(),
    password: Joi.string().min(6).required()
  }),

  registration: Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    username: Joi.string().trim().min(3).max(20).pattern(/^[a-zA-Z0-9_]+$/).required(),
    password: Joi.string().min(8).required(),
    role: Joi.string().valid('admin', 'mechanic').default('admin')
  }),

  passwordChange: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(8).required()
  }),

  // Mechanic schemas
  mechanic: Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required(),
    contactNumber: Joi.string().pattern(/^[\+]?[0-9\s\-\(\)]{10,15}$/).required(),
    skills: Joi.array().items(Joi.string()).default([]),
    experience: Joi.number().min(0).default(0),
    hourlyRate: Joi.number().min(0).default(0),
    joiningDate: Joi.date().default(Date.now)
  }),

  mechanicUpdate: Joi.object({
    name: Joi.string().trim().min(2).max(100),
    contactNumber: Joi.string().pattern(/^[\+]?[0-9\s\-\(\)]{10,15}$/),
    skills: Joi.array().items(Joi.string()),
    experience: Joi.number().min(0),
    hourlyRate: Joi.number().min(0),
    status: Joi.string().valid('active', 'inactive')
  }),

  // Job schemas
  job: Joi.object({
    vehicleNumber: Joi.string().trim().required(),
    vehicleType: Joi.string().trim().required(),
    problemDescription: Joi.string().trim().required(),
    assignedMechanic: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
    priority: Joi.string().valid('low', 'medium', 'high').default('medium'),
    estimatedHours: Joi.number().min(0),
    customerName: Joi.string().trim(),
    customerContact: Joi.string().pattern(/^[\+]?[0-9\s\-\(\)]{10,15}$/)
  }),

  jobUpdate: Joi.object({
    vehicleNumber: Joi.string().trim(),
    vehicleType: Joi.string().trim(),
    problemDescription: Joi.string().trim(),
    assignedMechanic: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
    priority: Joi.string().valid('low', 'medium', 'high'),
    estimatedHours: Joi.number().min(0),
    status: Joi.string().valid('pending', 'assigned', 'in-progress', 'completed'),
    customerName: Joi.string().trim(),
    customerContact: Joi.string().pattern(/^[\+]?[0-9\s\-\(\)]{10,15}$/),
    notes: Joi.string().trim()
  }),

  jobAssignment: Joi.object({
    mechanicId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required()
  }),

  // Attendance schemas
  attendance: Joi.object({
    mechanicId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
    date: Joi.date().required(),
    clockIn: Joi.date(),
    clockOut: Joi.date(),
    status: Joi.string().valid('present', 'absent', 'late', 'half-day').default('present'),
    hoursWorked: Joi.number().min(0).max(24)
  }),

  // Payroll schemas
  payrollGeneration: Joi.object({
    month: Joi.number().min(1).max(12).required(),
    year: Joi.number().min(2020).max(2030).required(),
    mechanicId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/)
  }),

  payrollUpdate: Joi.object({
    hoursWorked: Joi.number().min(0),
    hourlyRate: Joi.number().min(0),
    performanceBonus: Joi.number().min(0),
    deductions: Joi.number().min(0),
    notes: Joi.string().trim()
  })
};

// Validation middleware functions
const validateLogin = validate(schemas.login);
const validateRegistration = validate(schemas.registration);
const validatePasswordChange = validate(schemas.passwordChange);
const validateMechanic = validate(schemas.mechanic);
const validateMechanicUpdate = validate(schemas.mechanicUpdate);
const validateJob = validate(schemas.job);
const validateJobUpdate = validate(schemas.jobUpdate);
const validateJobAssignment = validate(schemas.jobAssignment);
const validateAttendance = validate(schemas.attendance);
const validatePayrollGeneration = validate(schemas.payrollGeneration);
const validatePayrollUpdate = validate(schemas.payrollUpdate);

module.exports = {
  validateLogin,
  validateRegistration,
  validatePasswordChange,
  validateMechanic,
  validateMechanicUpdate,
  validateJob,
  validateJobUpdate,
  validateJobAssignment,
  validateAttendance,
  validatePayrollGeneration,
  validatePayrollUpdate,
  validateObjectId
};
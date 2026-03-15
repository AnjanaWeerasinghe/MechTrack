/**
 * Standardized error messages and codes
 */

// Authentication & Authorization Errors
const authErrors = {
  INVALID_CREDENTIALS: {
    code: 'AUTH_001',
    message: 'Invalid email or password',
    statusCode: 401
  },
  TOKEN_NOT_PROVIDED: {
    code: 'AUTH_002',
    message: 'Access token is required',
    statusCode: 401
  },
  INVALID_TOKEN: {
    code: 'AUTH_003',
    message: 'Invalid or expired token',
    statusCode: 401
  },
  ACCESS_DENIED: {
    code: 'AUTH_004',
    message: 'Access denied. Insufficient permissions.',
    statusCode: 403
  },
  ACCOUNT_DISABLED: {
    code: 'AUTH_005',
    message: 'Account has been disabled',
    statusCode: 403
  }
};

// Validation Errors
const validationErrors = {
  REQUIRED_FIELD: {
    code: 'VAL_001',
    message: 'Required field is missing',
    statusCode: 400
  },
  INVALID_FORMAT: {
    code: 'VAL_002',
    message: 'Invalid data format',
    statusCode: 400
  },
  INVALID_ID: {
    code: 'VAL_003',
    message: 'Invalid ID format',
    statusCode: 400
  },
  DUPLICATE_ENTRY: {
    code: 'VAL_004', 
    message: 'Record already exists',
    statusCode: 409
  }
};

// Resource Errors
const resourceErrors = {
  NOT_FOUND: {
    code: 'RES_001',
    message: 'Resource not found',
    statusCode: 404
  },
  ALREADY_EXISTS: {
    code: 'RES_002',
    message: 'Resource already exists',
    statusCode: 409
  },
  UPDATE_FAILED: {
    code: 'RES_003',
    message: 'Failed to update resource',
    statusCode: 500
  },
  DELETE_FAILED: {
    code: 'RES_004',
    message: 'Failed to delete resource',
    statusCode: 500
  }
};

// Business Logic Errors
const businessLogicErrors = {
  ATTENDANCE_ALREADY_CLOCKED_IN: {
    code: 'BIZ_001',
    message: 'Already clocked in for today',
    statusCode: 400
  },
  ATTENDANCE_ALREADY_CLOCKED_OUT: {
    code: 'BIZ_002',
    message: 'Already clocked out for today',
    statusCode: 400
  },
  ATTENDANCE_NOT_CLOCKED_IN: {
    code: 'BIZ_003',
    message: 'Must clock in before clocking out',
    statusCode: 400
  },
  JOB_ALREADY_ASSIGNED: {
    code: 'BIZ_004',
    message: 'Job is already assigned to another mechanic',
    statusCode: 400
  },
  JOB_NOT_ASSIGNED: {
    code: 'BIZ_005',
    message: 'Job is not assigned to you',
    statusCode: 403
  },
  INSUFFICIENT_HOURS: {
    code: 'BIZ_006',
    message: 'Insufficient work hours for payroll calculation',
    statusCode: 400
  },
  PAYROLL_ALREADY_CALCULATED: {
    code: 'BIZ_007',
    message: 'Payroll already calculated for this period',
    statusCode: 400
  }
};

module.exports = {
  authErrors,
  validationErrors,
  resourceErrors,
  businessLogicErrors
};
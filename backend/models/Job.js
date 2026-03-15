const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  // Job Identification
  jobNumber: {
    type: String,
    required: [true, 'Job number is required'],
    unique: true,
    uppercase: true,
    match: [/^JOB\d{8}$/, 'Job number must follow format: JOB12345678']
  },
  
  // Vehicle Information
  vehicle: {
    licensePlate: {
      type: String,
      required: [true, 'License plate is required'],
      trim: true,
      uppercase: true,
      maxlength: [10, 'License plate cannot exceed 10 characters']
    },
    
    make: {
      type: String,
      required: [true, 'Vehicle make is required'],
      trim: true,
      maxlength: [50, 'Vehicle make cannot exceed 50 characters']
    },
    
    model: {
      type: String,
      required: [true, 'Vehicle model is required'],
      trim: true,
      maxlength: [50, 'Vehicle model cannot exceed 50 characters']
    },
    
    year: {
      type: Number,
      required: [true, 'Vehicle year is required'],
      min: [1900, 'Vehicle year must be after 1900'],
      max: [new Date().getFullYear() + 1, 'Vehicle year cannot be in the future'],
      validate: {
        validator: Number.isInteger,
        message: 'Vehicle year must be a whole number'
      }
    },
    
    type: {
      type: String,
      required: [true, 'Vehicle type is required'],
      enum: [
        'Sedan',
        'SUV',
        'Truck',
        'Van',
        'Coupe',
        'Convertible',
        'Motorcycle',
        'Bus',
        'Commercial Vehicle',
        'Other'
      ]
    },
    
    color: {
      type: String,
      trim: true,
      maxlength: [30, 'Vehicle color cannot exceed 30 characters']
    },
    
    vin: {
      type: String,
      trim: true,
      uppercase: true,
      match: [/^[A-HJ-NPR-Z0-9]{17}$/, 'VIN must be 17 alphanumeric characters (excluding I, O, Q)'],
      sparse: true // Allows multiple null values but enforces uniqueness when not null
    },
    
    mileage: {
      type: Number,
      min: [0, 'Mileage cannot be negative'],
      max: [1000000, 'Mileage cannot exceed 1,000,000']
    }
  },
  
  // Customer Information
  customer: {
    name: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      maxlength: [100, 'Customer name cannot exceed 100 characters']
    },
    
    phone: {
      type: String,
      required: [true, 'Customer phone is required'],
      trim: true,
      match: [/^\+?[\d\s\-\(\)]+$/, 'Please enter a valid phone number']
    },
    
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please enter a valid email address'
      ]
    },
    
    address: {
      street: { type: String, trim: true },
      city: { type: String, trim: true },
      province: { type: String, trim: true },
      postalCode: { type: String, trim: true }
    }
  },
  
  // Problem and Service Information
  problemDescription: {
    type: String,
    required: [true, 'Problem description is required'],
    trim: true,
    maxlength: [1000, 'Problem description cannot exceed 1000 characters']
  },
  
  serviceType: {
    type: String,
    required: [true, 'Service type is required'],
    enum: [
      'Regular Maintenance',
      'Oil Change',
      'Brake Service',
      'Engine Repair',
      'Transmission Service',
      'Electrical Diagnosis',
      'Air Conditioning',
      'Suspension Work',
      'Tire Service',
      'Body Work',
      'Diagnostic',
      'Emergency Repair',
      'Inspection',
      'Other'
    ]
  },
  
  category: {
    type: String,
    enum: ['Routine', 'Repair', 'Emergency', 'Warranty', 'Recall'],
    default: 'Repair'
  },
  
  // Assignment Information
  assignedMechanic: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Mechanic',
    required: [true, 'Assigned mechanic is required'],
    index: true
  },
  
  requiredSkills: [{
    type: String,
    enum: [
      'Engine Repair',
      'Transmission',
      'Brake Systems',
      'Electrical Systems',
      'Air Conditioning',
      'Suspension',
      'Exhaust Systems',
      'Diagnostic',
      'Body Work',
      'Painting',
      'Welding',
      'Tire Services',
      'Oil Change',
      'General Maintenance'
    ]
  }],
  
  // Priority and Timing
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Critical'],
    default: 'Medium'
  },
  
  estimatedHours: {
    type: Number,
    required: [true, 'Estimated hours is required'],
    min: [0.1, 'Estimated hours must be at least 0.1'],
    max: [100, 'Estimated hours cannot exceed 100']
  },
  
  actualHours: {
    type: Number,
    default: 0,
    min: [0, 'Actual hours cannot be negative'],
    max: [200, 'Actual hours cannot exceed 200']
  },
  
  // Status and Progress
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Waiting for Parts', 'Completed', 'On Hold', 'Cancelled'],
    default: 'Pending',
    index: true
  },
  
  progress: {
    type: Number,
    default: 0,
    min: [0, 'Progress cannot be negative'],
    max: [100, 'Progress cannot exceed 100%']
  },
  
  // Important Dates
  dateCreated: {
    type: Date,
    default: Date.now,
    immutable: true
  },
  
  dateAssigned: {
    type: Date,
    default: Date.now
  },
  
  expectedCompletionDate: {
    type: Date,
    validate: {
      validator: function(value) {
        return !value || value >= this.dateCreated;
      },
      message: 'Expected completion date cannot be before creation date'
    }
  },
  
  dateStarted: {
    type: Date,
    validate: {
      validator: function(value) {
        return !value || value >= this.dateCreated;
      },
      message: 'Start date cannot be before creation date'
    }
  },
  
  dateCompleted: {
    type: Date,
    validate: {
      validator: function(value) {
        return !value || (this.dateStarted ? value >= this.dateStarted : value >= this.dateCreated);
      },
      message: 'Completion date cannot be before start date'
    }
  },
  
  // Cost Information
  estimatedCost: {
    labor: {
      type: Number,
      default: 0,
      min: [0, 'Labor cost cannot be negative']
    },
    parts: {
      type: Number,
      default: 0,
      min: [0, 'Parts cost cannot be negative']
    },
    total: {
      type: Number,
      default: 0,
      min: [0, 'Total cost cannot be negative']
    }
  },
  
  actualCost: {
    labor: {
      type: Number,
      default: 0,
      min: [0, 'Labor cost cannot be negative']
    },
    parts: {
      type: Number,
      default: 0,
      min: [0, 'Parts cost cannot be negative']
    },
    total: {
      type: Number,
      default: 0,
      min: [0, 'Total cost cannot be negative']
    }
  },
  
  // Parts and Materials
  partsRequired: [{
    partName: {
      type: String,
      required: true,
      trim: true
    },
    partNumber: {
      type: String,
      trim: true
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1']
    },
    unitCost: {
      type: Number,
      default: 0,
      min: [0, 'Unit cost cannot be negative']
    },
    totalCost: {
      type: Number,
      default: 0,
      min: [0, 'Total cost cannot be negative']
    },
    supplier: {
      type: String,
      trim: true
    },
    status: {
      type: String,
      enum: ['Needed', 'Ordered', 'Received', 'Installed'],
      default: 'Needed'
    },
    orderDate: Date,
    expectedDelivery: Date,
    receivedDate: Date
  }],
  
  // Work Log and Updates
  workLog: [{
    timestamp: {
      type: Date,
      default: Date.now
    },
    mechanic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mechanic',
      required: true
    },
    hoursWorked: {
      type: Number,
      required: true,
      min: [0, 'Hours worked cannot be negative']
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: [500, 'Work description cannot exceed 500 characters']
    },
    progress: {
      type: Number,
      min: [0, 'Progress cannot be negative'],
      max: [100, 'Progress cannot exceed 100%']
    }
  }],
  
  // Notes and Comments
  notes: [{
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: [1000, 'Note cannot exceed 1000 characters']
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    type: {
      type: String,
      enum: ['General', 'Technical', 'Customer', 'Internal'],
      default: 'General'
    },
    isCustomerVisible: {
      type: Boolean,
      default: false
    }
  }],
  
  // Quality and Approval
  qualityCheck: {
    performed: {
      type: Boolean,
      default: false
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    performedAt: {
      type: Date
    },
    passed: {
      type: Boolean
    },
    issues: {
      type: String,
      maxlength: [500, 'Quality check issues cannot exceed 500 characters']
    }
  },
  
  customerApproval: {
    required: {
      type: Boolean,
      default: true
    },
    approved: {
      type: Boolean,
      default: false
    },
    approvedAt: {
      type: Date
    },
    approvalMethod: {
      type: String,
      enum: ['Phone', 'Email', 'In Person', 'Digital Signature']
    }
  },
  
  // System Tracking
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    immutable: true
  },
  
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
jobSchema.index({ jobNumber: 1 });
jobSchema.index({ status: 1, priority: 1 });
jobSchema.index({ assignedMechanic: 1, status: 1 });
jobSchema.index({ 'vehicle.licensePlate': 1 });
jobSchema.index({ serviceType: 1 });
jobSchema.index({ dateCreated: -1 });
jobSchema.index({ expectedCompletionDate: 1 });
jobSchema.index({ 'customer.phone': 1 });

// Compound index for mechanic dashboard queries
jobSchema.index({ assignedMechanic: 1, status: 1, priority: -1 });

// Virtual for vehicle display name
jobSchema.virtual('vehicleDisplayName').get(function() {
  return `${this.vehicle.year} ${this.vehicle.make} ${this.vehicle.model}`;
});

// Virtual for customer display name
jobSchema.virtual('customerDisplayInfo').get(function() {
  return `${this.customer.name} - ${this.customer.phone}`;
});

// Virtual for total estimated cost
jobSchema.virtual('totalEstimatedCost').get(function() {
  return this.estimatedCost.labor + this.estimatedCost.parts;
});

// Virtual for total actual cost
jobSchema.virtual('totalActualCost').get(function() {
  return this.actualCost.labor + this.actualCost.parts;
});

// Virtual for cost variance
jobSchema.virtual('costVariance').get(function() {
  return this.totalActualCost - this.totalEstimatedCost;
});

// Virtual for time variance
jobSchema.virtual('timeVariance').get(function() {
  return this.actualHours - this.estimatedHours;
});

// Virtual for job duration (in days)
jobSchema.virtual('jobDuration').get(function() {
  const endDate = this.dateCompleted || new Date();
  const startDate = this.dateStarted || this.dateCreated;
  const diffTime = Math.abs(endDate - startDate);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual for overdue status
jobSchema.virtual('isOverdue').get(function() {
  if (!this.expectedCompletionDate || this.status === 'Completed' || this.status === 'Cancelled') {
    return false;
  }
  return new Date() > this.expectedCompletionDate;
});

// Method to update job status
jobSchema.methods.updateStatus = function(newStatus, updatedBy, notes = '') {
  const validTransitions = {
    'Pending': ['In Progress', 'On Hold', 'Cancelled'],
    'In Progress': ['Waiting for Parts', 'Completed', 'On Hold', 'Cancelled'],
    'Waiting for Parts': ['In Progress', 'On Hold', 'Cancelled'],
    'On Hold': ['In Progress', 'Cancelled'],
    'Completed': [], // Terminal status
    'Cancelled': [] // Terminal status
  };
  
  if (!validTransitions[this.status].includes(newStatus)) {
    throw new Error(`Invalid status transition from ${this.status} to ${newStatus}`);
  }
  
  this.status = newStatus;
  this.lastModifiedBy = updatedBy;
  
  // Set specific dates based on status
  if (newStatus === 'In Progress' && !this.dateStarted) {
    this.dateStarted = new Date();
  } else if (newStatus === 'Completed') {
    this.dateCompleted = new Date();
    this.progress = 100;
  }
  
  // Add note about status change
  if (notes) {
    this.notes.push({
      content: `Status changed to ${newStatus}. ${notes}`,
      addedBy: updatedBy,
      type: 'Internal'
    });
  }
  
  return this.save();
};

// Method to add work log entry
jobSchema.methods.addWorkLog = function(mechanicId, hoursWorked, description, progressUpdate = null) {
  this.workLog.push({
    mechanic: mechanicId,
    hoursWorked: hoursWorked,
    description: description,
    progress: progressUpdate || this.progress
  });
  
  // Update actual hours
  this.actualHours += hoursWorked;
  
  // Update progress if provided
  if (progressUpdate !== null) {
    this.progress = progressUpdate;
  }
  
  // Auto-complete if progress reaches 100%
  if (this.progress >= 100 && this.status === 'In Progress') {
    this.status = 'Completed';
    this.dateCompleted = new Date();
  }
  
  return this.save();
};

// Method to calculate estimated completion date
jobSchema.methods.calculateEstimatedCompletion = function() {
  const startDate = this.dateStarted || new Date();
  const remainingHours = Math.max(0, this.estimatedHours - this.actualHours);
  
  // Assume 8 hours per working day
  const remainingDays = Math.ceil(remainingHours / 8);
  
  this.expectedCompletionDate = new Date(startDate);
  this.expectedCompletionDate.setDate(this.expectedCompletionDate.getDate() + remainingDays);
  
  return this.expectedCompletionDate;
};

// Static method to get job statistics
jobSchema.statics.getJobStats = function(dateFrom, dateTo, mechanicId = null) {
  const matchStage = {
    dateCreated: { $gte: new Date(dateFrom), $lte: new Date(dateTo) }
  };
  
  if (mechanicId) {
    matchStage.assignedMechanic = new mongoose.Types.ObjectId(mechanicId);
  }
  
  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalJobs: { $sum: 1 },
        completedJobs: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
        pendingJobs: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] } },
        inProgressJobs: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
        totalEstimatedHours: { $sum: '$estimatedHours' },
        totalActualHours: { $sum: '$actualHours' },
        averageCompletion: { $avg: '$progress' },
        totalRevenue: { $sum: '$actualCost.total' }
      }
    }
  ]);
};

// Pre-save middleware
jobSchema.pre('save', function(next) {
  // Auto-generate job number if not provided
  if (!this.jobNumber && this.isNew) {
    const timestamp = Date.now().toString();
    this.jobNumber = `JOB${timestamp.slice(-8)}`;
  }
  
  // Calculate total estimated cost
  this.estimatedCost.total = this.estimatedCost.labor + this.estimatedCost.parts;
  
  // Calculate total actual cost
  this.actualCost.total = this.actualCost.labor + this.actualCost.parts;
  
  // Update parts total costs
  this.partsRequired.forEach(part => {
    part.totalCost = part.quantity * part.unitCost;
  });
  
  next();
});

module.exports = mongoose.model('Job', jobSchema);
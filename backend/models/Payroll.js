const mongoose = require('mongoose');

const payrollSchema = new mongoose.Schema({
  // Employee Information
  mechanic: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Mechanic',
    required: [true, 'Mechanic reference is required'],
    index: true
  },
  
  // Pay Period Information
  payPeriod: {
    startDate: {
      type: Date,
      required: [true, 'Pay period start date is required']
    },
    endDate: {
      type: Date,
      required: [true, 'Pay period end date is required'],
      validate: {
        validator: function(value) {
          return value > this.payPeriod.startDate;
        },
        message: 'Pay period end date must be after start date'
      }
    },
    type: {
      type: String,
      enum: ['Weekly', 'Bi-Weekly', 'Monthly'],
      default: 'Bi-Weekly'
    }
  },
  
  // Working Hours Breakdown
  hours: {
    regular: {
      hours: {
        type: Number,
        default: 0,
        min: [0, 'Regular hours cannot be negative']
      },
      rate: {
        type: Number,
        required: [true, 'Regular hourly rate is required'],
        min: [0, 'Hourly rate cannot be negative']
      },
      amount: {
        type: Number,
        default: 0,
        min: [0, 'Regular amount cannot be negative']
      }
    },
    
    overtime: {
      hours: {
        type: Number,
        default: 0,
        min: [0, 'Overtime hours cannot be negative']
      },
      rate: {
        type: Number,
        default: 0,
        min: [0, 'Overtime rate cannot be negative']
      },
      amount: {
        type: Number,
        default: 0,
        min: [0, 'Overtime amount cannot be negative']
      }
    },
    
    holiday: {
      hours: {
        type: Number,
        default: 0,
        min: [0, 'Holiday hours cannot be negative']
      },
      rate: {
        type: Number,
        default: 0,
        min: [0, 'Holiday rate cannot be negative']
      },
      amount: {
        type: Number,
        default: 0,
        min: [0, 'Holiday amount cannot be negative']
      }
    },
    
    total: {
      hours: {
        type: Number,
        default: 0,
        min: [0, 'Total hours cannot be negative']
      },
      amount: {
        type: Number,
        default: 0,
        min: [0, 'Total amount cannot be negative']
      }
    }
  },
  
  // Performance-Based Incentives
  performance: {
    jobsCompleted: {
      type: Number,
      default: 0,
      min: [0, 'Jobs completed cannot be negative']
    },
    
    averageJobRating: {
      type: Number,
      default: 0,
      min: [0, 'Average rating cannot be negative'],
      max: [5, 'Average rating cannot exceed 5']
    },
    
    efficiencyRating: {
      type: Number,
      default: 0,
      min: [0, 'Efficiency rating cannot be negative'],
      max: [100, 'Efficiency rating cannot exceed 100%']
    },
    
    bonusRate: {
      type: Number,
      default: 0,
      min: [0, 'Bonus rate cannot be negative']
    },
    
    bonusAmount: {
      type: Number,
      default: 0,
      min: [0, 'Bonus amount cannot be negative']
    },
    
    qualityScore: {
      type: Number,
      default: 0,
      min: [0, 'Quality score cannot be negative'],
      max: [100, 'Quality score cannot exceed 100%']
    }
  },
  
  // Additional Earnings
  additionalEarnings: [{
    type: {
      type: String,
      enum: ['Bonus', 'Commission', 'Allowance', 'Reimbursement', 'Other'],
      required: true
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: [200, 'Description cannot exceed 200 characters']
    },
    amount: {
      type: Number,
      required: true,
      min: [0, 'Additional earnings amount cannot be negative']
    },
    taxable: {
      type: Boolean,
      default: true
    }
  }],
  
  // Deductions
  deductions: {
    // Taxes
    federalTax: {
      type: Number,
      default: 0,
      min: [0, 'Federal tax cannot be negative']
    },
    
    provincialTax: {
      type: Number,
      default: 0,
      min: [0, 'Provincial tax cannot be negative']
    },
    
    cpp: {
      type: Number,
      default: 0,
      min: [0, 'CPP contribution cannot be negative']
    },
    
    ei: {
      type: Number,
      default: 0,
      min: [0, 'EI contribution cannot be negative']
    },
    
    // Benefits
    healthInsurance: {
      type: Number,
      default: 0,
      min: [0, 'Health insurance cannot be negative']
    },
    
    dentalInsurance: {
      type: Number,
      default: 0,
      min: [0, 'Dental insurance cannot be negative']
    },
    
    // Other Deductions
    uniformFees: {
      type: Number,
      default: 0,
      min: [0, 'Uniform fees cannot be negative']
    },
    
    toolRental: {
      type: Number,
      default: 0,
      min: [0, 'Tool rental cannot be negative']
    },
    
    other: [{
      description: {
        type: String,
        required: true,
        trim: true,
        maxlength: [100, 'Deduction description cannot exceed 100 characters']
      },
      amount: {
        type: Number,
        required: true,
        min: [0, 'Deduction amount cannot be negative']
      },
      type: {
        type: String,
        enum: ['Pre-tax', 'Post-tax'],
        default: 'Post-tax'
      }
    }],
    
    total: {
      type: Number,
      default: 0,
      min: [0, 'Total deductions cannot be negative']
    }
  },
  
  // Pay Summary
  grossPay: {
    type: Number,
    default: 0,
    min: [0, 'Gross pay cannot be negative']
  },
  
  netPay: {
    type: Number,
    default: 0,
    min: [0, 'Net pay cannot be negative']
  },
  
  // YTD (Year to Date) Information
  ytd: {
    grossPay: {
      type: Number,
      default: 0,
      min: [0, 'YTD gross pay cannot be negative']
    },
    
    netPay: {
      type: Number,
      default: 0,
      min: [0, 'YTD net pay cannot be negative']
    },
    
    federalTax: {
      type: Number,
      default: 0,
      min: [0, 'YTD federal tax cannot be negative']
    },
    
    provincialTax: {
      type: Number,
      default: 0,
      min: [0, 'YTD provincial tax cannot be negative']
    },
    
    cpp: {
      type: Number,
      default: 0,
      min: [0, 'YTD CPP cannot be negative']
    },
    
    ei: {
      type: Number,
      default: 0,
      min: [0, 'YTD EI cannot be negative']
    }
  },
  
  // Attendance Summary
  attendanceSummary: {
    daysWorked: {
      type: Number,
      default: 0,
      min: [0, 'Days worked cannot be negative']
    },
    
    daysAbsent: {
      type: Number,
      default: 0,
      min: [0, 'Days absent cannot be negative']
    },
    
    lateDays: {
      type: Number,
      default: 0,
      min: [0, 'Late days cannot be negative']
    },
    
    leaveDays: {
      type: Number,
      default: 0,
      min: [0, 'Leave days cannot be negative']
    }
  },
  
  // Status and Approval
  status: {
    type: String,
    enum: ['Draft', 'Pending Approval', 'Approved', 'Paid', 'Cancelled'],
    default: 'Draft'
  },
  
  approvalInformation: {
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    
    approvedAt: {
      type: Date
    },
    
    approvalNotes: {
      type: String,
      maxlength: [500, 'Approval notes cannot exceed 500 characters']
    }
  },
  
  // Payment Information
  paymentInformation: {
    method: {
      type: String,
      enum: ['Direct Deposit', 'Cheque', 'Cash'],
      default: 'Direct Deposit'
    },
    
    paidAt: {
      type: Date
    },
    
    transactionId: {
      type: String,
      trim: true
    },
    
    payslipGenerated: {
      type: Boolean,
      default: false
    },
    
    payslipPath: {
      type: String
    }
  },
  
  // Tax Information
  taxYear: {
    type: Number,
    required: true,
    validate: {
      validator: function(value) {
        const currentYear = new Date().getFullYear();
        return value >= currentYear - 10 && value <= currentYear + 1;
      },
      message: 'Tax year must be within reasonable range'
    }
  },
  
  // Adjustment and Correction Information
  adjustments: [{
    type: {
      type: String,
      enum: ['Correction', 'Retroactive Pay', 'Bonus Adjustment', 'Deduction Adjustment'],
      required: true
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: [300, 'Adjustment description cannot exceed 300 characters']
    },
    amount: {
      type: Number,
      required: true
    },
    appliedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    appliedAt: {
      type: Date,
      default: Date.now
    },
    reason: {
      type: String,
      required: true,
      trim: true
    }
  }],
  
  // Notes and Comments
  notes: {
    type: String,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  },
  
  // System Tracking
  generatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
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
payrollSchema.index({ mechanic: 1, 'payPeriod.startDate': -1 });
payrollSchema.index({ 'payPeriod.startDate': 1, 'payPeriod.endDate': 1 });
payrollSchema.index({ status: 1 });
payrollSchema.index({ taxYear: 1, mechanic: 1 });

// Unique constraint to prevent duplicate payroll for same period
payrollSchema.index(
  { mechanic: 1, 'payPeriod.startDate': 1, 'payPeriod.endDate': 1 },
  { unique: true }
);

// Virtual for pay period display
payrollSchema.virtual('payPeriodDisplay').get(function() {
  const start = this.payPeriod.startDate.toLocaleDateString();
  const end = this.payPeriod.endDate.toLocaleDateString();
  return `${start} - ${end}`;
});

// Virtual for total additional earnings
payrollSchema.virtual('totalAdditionalEarnings').get(function() {
  return this.additionalEarnings.reduce((total, earning) => total + earning.amount, 0);
});

// Virtual for total other deductions
payrollSchema.virtual('totalOtherDeductions').get(function() {
  return this.deductions.other.reduce((total, deduction) => total + deduction.amount, 0);
});

// Virtual for tax rate
payrollSchema.virtual('effectiveTaxRate').get(function() {
  if (this.grossPay === 0) return 0;
  const totalTax = this.deductions.federalTax + this.deductions.provincialTax;
  return (totalTax / this.grossPay) * 100;
});

// Method to calculate performance bonus
payrollSchema.methods.calculatePerformanceBonus = function() {
  let bonusAmount = 0;
  
  // Base bonus on jobs completed
  if (this.performance.jobsCompleted > 0) {
    bonusAmount += this.performance.jobsCompleted * this.performance.bonusRate;
  }
  
  // Quality bonus (if quality score > 90%)
  if (this.performance.qualityScore > 90) {
    bonusAmount += this.hours.regular.amount * 0.02; // 2% quality bonus
  }
  
  // Efficiency bonus (if efficiency > 100%)
  if (this.performance.efficiencyRating > 100) {
    const efficiencyBonus = (this.performance.efficiencyRating - 100) / 100;
    bonusAmount += this.hours.regular.amount * efficiencyBonus * 0.01;
  }
  
  this.performance.bonusAmount = Math.round(bonusAmount * 100) / 100; // Round to 2 decimal places
  return this.performance.bonusAmount;
};

// Method to calculate taxes (simplified Canadian tax calculation)
payrollSchema.methods.calculateTaxes = function() {
  const taxableIncome = this.grossPay;
  
  // Simplified federal tax calculation (basic rate: 15% up to $50,000)
  if (taxableIncome <= 50197) {
    this.deductions.federalTax = taxableIncome * 0.15;
  } else {
    this.deductions.federalTax = 50197 * 0.15 + (taxableIncome - 50197) * 0.205;
  }
  
  // Simplified provincial tax calculation (Ontario rates as example: 5.05% up to $50,000)
  if (taxableIncome <= 50000) {
    this.deductions.provincialTax = taxableIncome * 0.0505;
  } else {
    this.deductions.provincialTax = 50000 * 0.0505 + (taxableIncome - 50000) * 0.0915;
  }
  
  // CPP calculation (5.95% on income between $3,500 and $66,600 for 2023)
  const cppableIncome = Math.min(Math.max(taxableIncome - 3500, 0), 66600 - 3500);
  this.deductions.cpp = cppableIncome * 0.0595;
  
  // EI calculation (1.63% on income up to $63,750 for 2023)
  const eiableIncome = Math.min(taxableIncome, 63750);
  this.deductions.ei = eiableIncome * 0.0163;
  
  // Calculate total deductions
  this.calculateTotalDeductions();
};

// Method to calculate total deductions
payrollSchema.methods.calculateTotalDeductions = function() {
  this.deductions.total = 
    this.deductions.federalTax +
    this.deductions.provincialTax +
    this.deductions.cpp +
    this.deductions.ei +
    this.deductions.healthInsurance +
    this.deductions.dentalInsurance +
    this.deductions.uniformFees +
    this.deductions.toolRental +
    this.totalOtherDeductions;
  
  return this.deductions.total;
};

// Method to calculate gross and net pay
payrollSchema.methods.calculatePay = function() {
  // Calculate total hours and amounts
  this.hours.total.hours = 
    this.hours.regular.hours + 
    this.hours.overtime.hours + 
    this.hours.holiday.hours;
  
  this.hours.regular.amount = this.hours.regular.hours * this.hours.regular.rate;
  this.hours.overtime.amount = this.hours.overtime.hours * this.hours.overtime.rate;
  this.hours.holiday.amount = this.hours.holiday.hours * this.hours.holiday.rate;
  
  this.hours.total.amount = 
    this.hours.regular.amount + 
    this.hours.overtime.amount + 
    this.hours.holiday.amount;
  
  // Calculate performance bonus
  this.calculatePerformanceBonus();
  
  // Calculate gross pay
  this.grossPay = 
    this.hours.total.amount + 
    this.performance.bonusAmount + 
    this.totalAdditionalEarnings;
  
  // Calculate taxes and deductions
  this.calculateTaxes();
  
  // Calculate net pay
  this.netPay = this.grossPay - this.deductions.total;
  
  return {
    grossPay: this.grossPay,
    netPay: this.netPay,
    totalDeductions: this.deductions.total
  };
};

// Method to approve payroll
payrollSchema.methods.approve = function(approvedBy, notes = '') {
  if (this.status !== 'Pending Approval') {
    throw new Error('Payroll can only be approved when status is Pending Approval');
  }
  
  this.status = 'Approved';
  this.approvalInformation.approvedBy = approvedBy;
  this.approvalInformation.approvedAt = new Date();
  this.approvalInformation.approvalNotes = notes;
  this.lastModifiedBy = approvedBy;
  
  return this.save();
};

// Method to mark as paid
payrollSchema.methods.markAsPaid = function(paymentMethod, transactionId = null) {
  if (this.status !== 'Approved') {
    throw new Error('Payroll can only be marked as paid when status is Approved');
  }
  
  this.status = 'Paid';
  this.paymentInformation.method = paymentMethod;
  this.paymentInformation.paidAt = new Date();
  this.paymentInformation.transactionId = transactionId;
  
  return this.save();
};

// Static method to generate payroll for mechanic
payrollSchema.statics.generatePayroll = async function(mechanicId, startDate, endDate, generatedBy) {
  const Attendance = mongoose.model('Attendance');
  const Job = mongoose.model('Job');
  const Mechanic = mongoose.model('Mechanic');
  
  // Get mechanic details
  const mechanic = await Mechanic.findById(mechanicId);
  if (!mechanic) {
    throw new Error('Mechanic not found');
  }
  
  // Get attendance records for the period
  const attendanceRecords = await Attendance.find({
    mechanic: mechanicId,
    date: { $gte: startDate, $lte: endDate }
  });
  
  // Calculate total hours
  const totalHours = attendanceRecords.reduce((sum, record) => sum + record.hoursWorked, 0);
  const regularHours = Math.min(totalHours, 80); // Assuming 80 regular hours per pay period
  const overtimeHours = Math.max(0, totalHours - 80);
  
  // Get job performance data
  const completedJobs = await Job.countDocuments({
    assignedMechanic: mechanicId,
    status: 'Completed',
    dateCompleted: { $gte: startDate, $lte: endDate }
  });
  
  // Create payroll record
  const payroll = new this({
    mechanic: mechanicId,
    payPeriod: {
      startDate: startDate,
      endDate: endDate,
      type: 'Bi-Weekly'
    },
    hours: {
      regular: {
        hours: regularHours,
        rate: mechanic.hourlyRate
      },
      overtime: {
        hours: overtimeHours,
        rate: mechanic.overtimeRate || mechanic.hourlyRate * 1.5
      }
    },
    performance: {
      jobsCompleted: completedJobs,
      bonusRate: mechanic.performanceBonusRate || 0
    },
    attendanceSummary: {
      daysWorked: attendanceRecords.filter(r => r.status === 'Present').length,
      daysAbsent: attendanceRecords.filter(r => r.status === 'Absent').length,
      lateDays: attendanceRecords.filter(r => r.status === 'Late').length,
      leaveDays: attendanceRecords.filter(r => r.status === 'On Leave').length
    },
    taxYear: new Date().getFullYear(),
    generatedBy: generatedBy
  });
  
  // Calculate all pay components
  payroll.calculatePay();
  
  return payroll.save();
};

// Pre-save middleware
payrollSchema.pre('save', function(next) {
  // Auto-calculate pay if hours or rates are modified
  if (this.isModified('hours') || this.isModified('performance') || this.isModified('additionalEarnings')) {
    this.calculatePay();
  }
  
  next();
});

module.exports = mongoose.model('Payroll', payrollSchema);
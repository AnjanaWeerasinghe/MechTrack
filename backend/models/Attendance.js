const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  // Mechanic Reference
  mechanic: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Mechanic',
    required: [true, 'Mechanic reference is required'],
    index: true
  },
  
  // Date Information
  date: {
    type: Date,
    required: [true, 'Date is required'],
    validate: {
      validator: function(value) {
        // Ensure date is not in the future
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        return value <= today;
      },
      message: 'Attendance date cannot be in the future'
    }
  },
  
  // Clock In/Out Times
  clockIn: {
    time: {
      type: Date,
      required: [true, 'Clock in time is required']
    },
    location: {
      type: String,
      enum: ['Office', 'Shop Floor', 'Field Work', 'Remote'],
      default: 'Shop Floor'
    },
    ipAddress: {
      type: String,
      validate: {
        validator: function(v) {
          return !v || /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(v);
        },
        message: 'Invalid IP address format'
      }
    },
    notes: {
      type: String,
      maxlength: [200, 'Clock in notes cannot exceed 200 characters']
    }
  },
  
  clockOut: {
    time: {
      type: Date,
      validate: {
        validator: function(value) {
          if (!value) return true; // Optional field
          return value > this.clockIn.time;
        },
        message: 'Clock out time must be after clock in time'
      }
    },
    location: {
      type: String,
      enum: ['Office', 'Shop Floor', 'Field Work', 'Remote'],
      default: 'Shop Floor'
    },
    ipAddress: {
      type: String,
      validate: {
        validator: function(v) {
          return !v || /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(v);
        },
        message: 'Invalid IP address format'
      }
    },
    notes: {
      type: String,
      maxlength: [200, 'Clock out notes cannot exceed 200 characters']
    }
  },
  
  // Break Times
  breaks: [{
    startTime: {
      type: Date,
      required: true
    },
    endTime: {
      type: Date,
      validate: {
        validator: function(value) {
          return !value || value > this.startTime;
        },
        message: 'Break end time must be after break start time'
      }
    },
    type: {
      type: String,
      enum: ['Lunch', 'Coffee', 'Personal', 'Meeting'],
      default: 'Coffee'
    },
    duration: {
      type: Number, // in minutes
      default: 0
    },
    notes: {
      type: String,
      maxlength: [100, 'Break notes cannot exceed 100 characters']
    }
  }],
  
  // Calculated Time Values (in minutes)
  hoursWorked: {
    type: Number,
    default: 0,
    min: [0, 'Hours worked cannot be negative'],
    max: [24, 'Hours worked cannot exceed 24 hours']
  },
  
  regularHours: {
    type: Number,
    default: 0,
    min: [0, 'Regular hours cannot be negative']
  },
  
  overtimeHours: {
    type: Number,
    default: 0,
    min: [0, 'Overtime hours cannot be negative']
  },
  
  totalBreakTime: {
    type: Number, // in minutes
    default: 0,
    min: [0, 'Total break time cannot be negative']
  },
  
  // Status and Type
  status: {
    type: String,
    enum: ['Present', 'Absent', 'Late', 'Half Day', 'On Leave'],
    default: 'Present'
  },
  
  attendanceType: {
    type: String,
    enum: ['Regular', 'Overtime', 'Holiday', 'Weekend'],
    default: 'Regular'
  },
  
  // Leave Information (if applicable)
  leaveType: {
    type: String,
    enum: ['Sick', 'Vacation', 'Personal', 'Maternity', 'Paternity', 'Bereavement', 'Other'],
    validate: {
      validator: function(value) {
        return this.status !== 'On Leave' || !!value;
      },
      message: 'Leave type is required when status is On Leave'
    }
  },
  
  leaveReason: {
    type: String,
    maxlength: [500, 'Leave reason cannot exceed 500 characters'],
    validate: {
      validator: function(value) {
        return this.status !== 'On Leave' || !!value;
      },
      message: 'Leave reason is required when status is On Leave'
    }
  },
  
  // Approval and Management
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  approvalStatus: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'],
    default: 'Approved'
  },
  
  approvalNotes: {
    type: String,
    maxlength: [300, 'Approval notes cannot exceed 300 characters']
  },
  
  // System Tracking
  isManualEntry: {
    type: Boolean,
    default: false
  },
  
  manualEntryReason: {
    type: String,
    maxlength: [200, 'Manual entry reason cannot exceed 200 characters'],
    validate: {
      validator: function(value) {
        return !this.isManualEntry || !!value;
      },
      message: 'Manual entry reason is required for manual entries'
    }
  },
  
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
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

// Compound indexes for performance
attendanceSchema.index({ mechanic: 1, date: -1 });
attendanceSchema.index({ date: -1, status: 1 });
attendanceSchema.index({ mechanic: 1, createdAt: -1 });
attendanceSchema.index({ status: 1, attendanceType: 1 });

// Unique constraint to prevent duplicate attendance records
attendanceSchema.index(
  { mechanic: 1, date: 1 }, 
  { 
    unique: true,
    partialFilterExpression: { status: { $ne: 'Absent' } }
  }
);

// Virtual for total worked time in hours (formatted)
attendanceSchema.virtual('totalWorkedHours').get(function() {
  const hours = Math.floor(this.hoursWorked);
  const minutes = Math.round((this.hoursWorked - hours) * 60);
  return `${hours}h ${minutes}m`;
});

// Virtual for formatted clock times
attendanceSchema.virtual('workPeriod').get(function() {
  if (!this.clockIn.time) return 'Not clocked in';
  
  const clockInTime = this.clockIn.time.toTimeString().substr(0, 5);
  const clockOutTime = this.clockOut.time 
    ? this.clockOut.time.toTimeString().substr(0, 5)
    : 'Not clocked out';
  
  return `${clockInTime} - ${clockOutTime}`;
});

// Virtual for late status
attendanceSchema.virtual('isLate').get(function() {
  if (!this.clockIn.time) return false;
  
  const clockInTime = new Date(this.clockIn.time);
  const scheduledStart = new Date(this.date);
  scheduledStart.setHours(8, 0, 0, 0); // Assuming 8 AM start time
  
  return clockInTime > scheduledStart;
});

// Virtual for early departure
attendanceSchema.virtual('isEarlyDeparture').get(function() {
  if (!this.clockOut.time) return false;
  
  const clockOutTime = new Date(this.clockOut.time);
  const scheduledEnd = new Date(this.date);
  scheduledEnd.setHours(17, 0, 0, 0); // Assuming 5 PM end time
  
  return clockOutTime < scheduledEnd;
});

// Method to calculate hours worked
attendanceSchema.methods.calculateHoursWorked = function() {
  if (!this.clockIn.time || !this.clockOut.time) {
    this.hoursWorked = 0;
    this.regularHours = 0;
    this.overtimeHours = 0;
    return;
  }
  
  // Calculate total time worked in milliseconds
  const totalMs = this.clockOut.time.getTime() - this.clockIn.time.getTime();
  
  // Subtract break time
  const breakTimeMs = this.totalBreakTime * 60 * 1000;
  const workTimeMs = Math.max(0, totalMs - breakTimeMs);
  
  // Convert to hours
  const totalHours = workTimeMs / (1000 * 60 * 60);
  
  // Calculate regular vs overtime (8 hours regular, rest is overtime)
  const regularHoursCap = 8;
  this.regularHours = Math.min(totalHours, regularHoursCap);
  this.overtimeHours = Math.max(0, totalHours - regularHoursCap);
  this.hoursWorked = totalHours;
  
  return this.hoursWorked;
};

// Method to add a break
attendanceSchema.methods.addBreak = function(breakData) {
  this.breaks.push(breakData);
  this.calculateTotalBreakTime();
  return this.save();
};

// Method to calculate total break time
attendanceSchema.methods.calculateTotalBreakTime = function() {
  this.totalBreakTime = this.breaks.reduce((total, breakItem) => {
    if (breakItem.endTime && breakItem.startTime) {
      const breakDuration = (breakItem.endTime.getTime() - breakItem.startTime.getTime()) / (1000 * 60);
      breakItem.duration = Math.round(breakDuration);
      return total + breakDuration;
    }
    return total;
  }, 0);
  
  return this.totalBreakTime;
};

// Method to clock out
attendanceSchema.methods.clockOutMechanic = function(clockOutData = {}) {
  if (this.clockOut.time) {
    throw new Error('Already clocked out');
  }
  
  this.clockOut = {
    time: new Date(),
    location: clockOutData.location || 'Shop Floor',
    ipAddress: clockOutData.ipAddress,
    notes: clockOutData.notes
  };
  
  this.calculateTotalBreakTime();
  this.calculateHoursWorked();
  
  // Determine attendance status
  if (this.isLate && this.hoursWorked < 4) {
    this.status = 'Half Day';
  } else if (this.isLate) {
    this.status = 'Late';
  } else {
    this.status = 'Present';
  }
  
  return this.save();
};

// Static method to get daily attendance summary
attendanceSchema.statics.getDailySummary = function(date) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  
  return this.aggregate([
    {
      $match: {
        date: { $gte: startOfDay, $lte: endOfDay }
      }
    },
    {
      $group: {
        _id: null,
        totalMechanics: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
        absent: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } },
        late: { $sum: { $cond: [{ $eq: ['$status', 'Late'] }, 1, 0] } },
        halfDay: { $sum: { $cond: [{ $eq: ['$status', 'Half Day'] }, 1, 0] } },
        onLeave: { $sum: { $cond: [{ $eq: ['$status', 'On Leave'] }, 1, 0] } },
        totalHours: { $sum: '$hoursWorked' },
        totalOvertimeHours: { $sum: '$overtimeHours' }
      }
    }
  ]);
};

// Pre-save middleware
attendanceSchema.pre('save', function(next) {
  // Calculate break time and hours worked
  if (this.isModified('breaks') || this.isModified('clockOut.time')) {
    this.calculateTotalBreakTime();
    this.calculateHoursWorked();
  }
  
  // Set date from clock in time if not provided
  if (!this.date && this.clockIn.time) {
    this.date = new Date(this.clockIn.time);
    this.date.setHours(0, 0, 0, 0);
  }
  
  next();
});

module.exports = mongoose.model('Attendance', attendanceSchema);
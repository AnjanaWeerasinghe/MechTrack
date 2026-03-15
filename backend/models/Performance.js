const mongoose = require('mongoose');

const performanceSchema = new mongoose.Schema({
  // Employee Information
  mechanic: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Mechanic',
    required: [true, 'Mechanic reference is required'],
    index: true
  },
  
  // Performance Period
  period: {
    startDate: {
      type: Date,
      required: [true, 'Performance period start date is required']
    },
    endDate: {
      type: Date,
      required: [true, 'Performance period end date is required'],
      validate: {
        validator: function(value) {
          return value > this.period.startDate;
        },
        message: 'Performance period end date must be after start date'
      }
    },
    type: {
      type: String,
      enum: ['Weekly', 'Monthly', 'Quarterly', 'Annual'],
      default: 'Monthly'
    }
  },
  
  // Job Performance Metrics
  jobMetrics: {
    totalJobsAssigned: {
      type: Number,
      default: 0,
      min: [0, 'Total jobs assigned cannot be negative']
    },
    
    jobsCompleted: {
      type: Number,
      default: 0,
      min: [0, 'Jobs completed cannot be negative']
    },
    
    jobsInProgress: {
      type: Number,
      default: 0,
      min: [0, 'Jobs in progress cannot be negative']
    },
    
    jobsPending: {
      type: Number,
      default: 0,
      min: [0, 'Jobs pending cannot be negative']
    },
    
    averageJobCompletionTime: {
      type: Number, // in hours
      default: 0,
      min: [0, 'Average completion time cannot be negative']
    },
    
    estimatedVsActualHours: {
      totalEstimated: {
        type: Number,
        default: 0,
        min: [0, 'Total estimated hours cannot be negative']
      },
      totalActual: {
        type: Number,
        default: 0,
        min: [0, 'Total actual hours cannot be negative']
      },
      variance: {
        type: Number,
        default: 0
      },
      accuracyPercentage: {
        type: Number,
        default: 0,
        min: [0, 'Accuracy percentage cannot be negative'],
        max: [100, 'Accuracy percentage cannot exceed 100%']
      }
    }
  },
  
  // Quality Metrics
  qualityMetrics: {
    customerSatisfactionRating: {
      type: Number,
      default: 0,
      min: [0, 'Customer satisfaction rating cannot be negative'],
      max: [5, 'Customer satisfaction rating cannot exceed 5']
    },
    
    reworkJobs: {
      count: {
        type: Number,
        default: 0,
        min: [0, 'Rework jobs count cannot be negative']
      },
      percentage: {
        type: Number,
        default: 0,
        min: [0, 'Rework percentage cannot be negative'],
        max: [100, 'Rework percentage cannot exceed 100%']
      }
    },
    
    qualityChecksPassed: {
      type: Number,
      default: 0,
      min: [0, 'Quality checks passed cannot be negative']
    },
    
    qualityChecksFailed: {
      type: Number,
      default: 0,
      min: [0, 'Quality checks failed cannot be negative']
    },
    
    qualityScore: {
      type: Number,
      default: 0,
      min: [0, 'Quality score cannot be negative'],
      max: [100, 'Quality score cannot exceed 100%']
    }
  },
  
  // Efficiency Metrics
  efficiencyMetrics: {
    productivityScore: {
      type: Number,
      default: 0,
      min: [0, 'Productivity score cannot be negative'],
      max: [100, 'Productivity score cannot exceed 100%']
    },
    
    utilizationRate: {
      type: Number, // Percentage of time actively working vs available
      default: 0,
      min: [0, 'Utilization rate cannot be negative'],
      max: [100, 'Utilization rate cannot exceed 100%']
    },
    
    averageHoursPerJob: {
      type: Number,
      default: 0,
      min: [0, 'Average hours per job cannot be negative']
    },
    
    jobsPerDay: {
      type: Number,
      default: 0,
      min: [0, 'Jobs per day cannot be negative']
    },
    
    overtimeHours: {
      type: Number,
      default: 0,
      min: [0, 'Overtime hours cannot be negative']
    },
    
    efficiencyRating: {
      type: Number, // Overall efficiency percentage
      default: 0,
      min: [0, 'Efficiency rating cannot be negative']
    }
  },
  
  // Attendance Metrics
  attendanceMetrics: {
    totalWorkingDays: {
      type: Number,
      default: 0,
      min: [0, 'Total working days cannot be negative']
    },
    
    daysPresent: {
      type: Number,
      default: 0,
      min: [0, 'Days present cannot be negative']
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
    
    attendanceRate: {
      type: Number, // Percentage
      default: 0,
      min: [0, 'Attendance rate cannot be negative'],
      max: [100, 'Attendance rate cannot exceed 100%']
    },
    
    punctualityRate: {
      type: Number, // Percentage
      default: 0,
      min: [0, 'Punctuality rate cannot be negative'],
      max: [100, 'Punctuality rate cannot exceed 100%']
    },
    
    totalHoursWorked: {
      type: Number,
      default: 0,
      min: [0, 'Total hours worked cannot be negative']
    }
  },
  
  // Skill Development and Training
  skillMetrics: {
    newSkillsAcquired: [{
      skillName: {
        type: String,
        required: true,
        trim: true
      },
      dateAcquired: {
        type: Date,
        required: true
      },
      proficiencyLevel: {
        type: String,
        enum: ['Beginner', 'Intermediate', 'Advanced'],
        required: true
      },
      certificationObtained: {
        type: Boolean,
        default: false
      }
    }],
    
    trainingHoursCompleted: {
      type: Number,
      default: 0,
      min: [0, 'Training hours cannot be negative']
    },
    
    certificationsEarned: {
      type: Number,
      default: 0,
      min: [0, 'Certifications earned cannot be negative']
    },
    
    skillDevelopmentScore: {
      type: Number,
      default: 0,
      min: [0, 'Skill development score cannot be negative'],
      max: [100, 'Skill development score cannot exceed 100%']
    }
  },
  
  // Financial Performance
  financialMetrics: {
    revenueGenerated: {
      type: Number,
      default: 0,
      min: [0, 'Revenue generated cannot be negative']
    },
    
    costEfficiency: {
      type: Number, // Revenue per hour worked
      default: 0,
      min: [0, 'Cost efficiency cannot be negative']
    },
    
    profitMargin: {
      type: Number, // Percentage
      default: 0,
      min: [0, 'Profit margin cannot be negative']
    },
    
    bonusEarned: {
      type: Number,
      default: 0,
      min: [0, 'Bonus earned cannot be negative']
    }
  },
  
  // Goals and Targets
  goals: {
    jobCompletionTarget: {
      type: Number,
      default: 0,
      min: [0, 'Job completion target cannot be negative']
    },
    
    qualityTarget: {
      type: Number,
      default: 90, // 90% quality target
      min: [0, 'Quality target cannot be negative'],
      max: [100, 'Quality target cannot exceed 100%']
    },
    
    attendanceTarget: {
      type: Number,
      default: 95, // 95% attendance target
      min: [0, 'Attendance target cannot be negative'],
      max: [100, 'Attendance target cannot exceed 100%']
    },
    
    revenueTarget: {
      type: Number,
      default: 0,
      min: [0, 'Revenue target cannot be negative']
    }
  },
  
  // Achievement Status
  achievements: [{
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: [100, 'Achievement title cannot exceed 100 characters']
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: [300, 'Achievement description cannot exceed 300 characters']
    },
    achievedDate: {
      type: Date,
      required: true
    },
    category: {
      type: String,
      enum: ['Quality', 'Productivity', 'Attendance', 'Skill Development', 'Customer Service'],
      required: true
    },
    points: {
      type: Number,
      default: 0,
      min: [0, 'Achievement points cannot be negative']
    }
  }],
  
  // Overall Performance Score
  overallScore: {
    composite: {
      type: Number,
      default: 0,
      min: [0, 'Composite score cannot be negative'],
      max: [100, 'Composite score cannot exceed 100%']
    },
    
    grade: {
      type: String,
      enum: ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F'],
      default: 'C'
    },
    
    ranking: {
      type: Number, // Position among all mechanics
      min: [1, 'Ranking cannot be less than 1']
    },
    
    improvement: {
      type: Number, // Percentage change from previous period
      default: 0
    }
  },
  
  // Feedback and Comments
  feedback: {
    managerComments: {
      type: String,
      maxlength: [1000, 'Manager comments cannot exceed 1000 characters']
    },
    
    selfEvaluation: {
      type: String,
      maxlength: [1000, 'Self evaluation cannot exceed 1000 characters']
    },
    
    customerFeedback: [{
      jobId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Job'
      },
      rating: {
        type: Number,
        min: [1, 'Rating must be at least 1'],
        max: [5, 'Rating cannot exceed 5']
      },
      comment: {
        type: String,
        maxlength: [500, 'Customer feedback comment cannot exceed 500 characters']
      },
      date: {
        type: Date,
        default: Date.now
      }
    }],
    
    peerFeedback: [{
      fromMechanic: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Mechanic'
      },
      rating: {
        type: Number,
        min: [1, 'Rating must be at least 1'],
        max: [5, 'Rating cannot exceed 5']
      },
      comment: {
        type: String,
        maxlength: [300, 'Peer feedback comment cannot exceed 300 characters']
      },
      date: {
        type: Date,
        default: Date.now
      }
    }]
  },
  
  // Areas for Improvement
  improvementAreas: [{
    area: {
      type: String,
      required: true,
      enum: ['Time Management', 'Quality Control', 'Communication', 'Technical Skills', 'Attendance', 'Teamwork']
    },
    description: {
      type: String,
      required: true,
      maxlength: [300, 'Improvement area description cannot exceed 300 characters']
    },
    actionPlan: {
      type: String,
      maxlength: [500, 'Action plan cannot exceed 500 characters']
    },
    targetDate: {
      type: Date
    },
    status: {
      type: String,
      enum: ['Identified', 'In Progress', 'Completed'],
      default: 'Identified'
    }
  }],
  
  // System Tracking
  generatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  status: {
    type: String,
    enum: ['Draft', 'Reviewed', 'Approved', 'Published'],
    default: 'Draft'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
performanceSchema.index({ mechanic: 1, 'period.startDate': -1 });
performanceSchema.index({ 'period.type': 1, 'period.startDate': -1 });
performanceSchema.index({ 'overallScore.composite': -1 });
performanceSchema.index({ status: 1 });

// Unique constraint to prevent duplicate performance records
performanceSchema.index(
  { mechanic: 1, 'period.startDate': 1, 'period.endDate': 1, 'period.type': 1 },
  { unique: true }
);

// Virtual for completion rate
performanceSchema.virtual('completionRate').get(function() {
  if (this.jobMetrics.totalJobsAssigned === 0) return 0;
  return (this.jobMetrics.jobsCompleted / this.jobMetrics.totalJobsAssigned) * 100;
});

// Virtual for period display
performanceSchema.virtual('periodDisplay').get(function() {
  const start = this.period.startDate.toLocaleDateString();
  const end = this.period.endDate.toLocaleDateString();
  return `${start} - ${end}`;
});

// Virtual for quality score calculation
performanceSchema.virtual('calculatedQualityScore').get(function() {
  const totalChecks = this.qualityMetrics.qualityChecksPassed + this.qualityMetrics.qualityChecksFailed;
  if (totalChecks === 0) return 0;
  return (this.qualityMetrics.qualityChecksPassed / totalChecks) * 100;
});

// Virtual for days worked
performanceSchema.virtual('daysWorked').get(function() {
  return this.attendanceMetrics.daysPresent;
});

// Method to calculate overall performance score
performanceSchema.methods.calculateOverallScore = function() {
  // Weighted scoring system
  const weights = {
    jobCompletion: 0.25,    // 25%
    quality: 0.25,          // 25%
    attendance: 0.20,       // 20%
    efficiency: 0.20,       // 20%
    skillDevelopment: 0.10  // 10%
  };
  
  // Calculate individual scores
  const completionScore = Math.min(this.completionRate, 100);
  const qualityScore = this.qualityMetrics.qualityScore;
  const attendanceScore = this.attendanceMetrics.attendanceRate;
  const efficiencyScore = this.efficiencyMetrics.efficiencyRating;
  const skillScore = this.skillMetrics.skillDevelopmentScore;
  
  // Calculate weighted composite score
  this.overallScore.composite = 
    (completionScore * weights.jobCompletion) +
    (qualityScore * weights.quality) +
    (attendanceScore * weights.attendance) +
    (efficiencyScore * weights.efficiency) +
    (skillScore * weights.skillDevelopment);
  
  // Determine grade based on score
  if (this.overallScore.composite >= 95) this.overallScore.grade = 'A+';
  else if (this.overallScore.composite >= 90) this.overallScore.grade = 'A';
  else if (this.overallScore.composite >= 85) this.overallScore.grade = 'A-';
  else if (this.overallScore.composite >= 80) this.overallScore.grade = 'B+';
  else if (this.overallScore.composite >= 75) this.overallScore.grade = 'B';
  else if (this.overallScore.composite >= 70) this.overallScore.grade = 'B-';
  else if (this.overallScore.composite >= 65) this.overallScore.grade = 'C+';
  else if (this.overallScore.composite >= 60) this.overallScore.grade = 'C';
  else if (this.overallScore.composite >= 55) this.overallScore.grade = 'C-';
  else if (this.overallScore.composite >= 50) this.overallScore.grade = 'D';
  else this.overallScore.grade = 'F';
  
  return this.overallScore.composite;
};

// Method to calculate job metrics
performanceSchema.methods.calculateJobMetrics = function() {
  // Calculate variance
  this.jobMetrics.estimatedVsActualHours.variance = 
    this.jobMetrics.estimatedVsActualHours.totalActual - 
    this.jobMetrics.estimatedVsActualHours.totalEstimated;
  
  // Calculate accuracy percentage
  if (this.jobMetrics.estimatedVsActualHours.totalEstimated > 0) {
    const accuracy = 100 - Math.abs(
      (this.jobMetrics.estimatedVsActualHours.variance / 
       this.jobMetrics.estimatedVsActualHours.totalEstimated) * 100
    );
    this.jobMetrics.estimatedVsActualHours.accuracyPercentage = Math.max(0, accuracy);
  }
};

// Method to calculate attendance metrics
performanceSchema.methods.calculateAttendanceMetrics = function() {
  // Calculate attendance rate
  if (this.attendanceMetrics.totalWorkingDays > 0) {
    this.attendanceMetrics.attendanceRate = 
      (this.attendanceMetrics.daysPresent / this.attendanceMetrics.totalWorkingDays) * 100;
  }
  
  // Calculate punctuality rate
  if (this.attendanceMetrics.daysPresent > 0) {
    const punctualDays = this.attendanceMetrics.daysPresent - this.attendanceMetrics.lateDays;
    this.attendanceMetrics.punctualityRate = 
      (punctualDays / this.attendanceMetrics.daysPresent) * 100;
  }
};

// Method to add achievement
performanceSchema.methods.addAchievement = function(achievementData) {
  this.achievements.push(achievementData);
  return this.save();
};

// Method to add improvement area
performanceSchema.methods.addImprovementArea = function(improvementData) {
  this.improvementAreas.push(improvementData);
  return this.save();
};

// Static method to generate performance report for mechanic
performanceSchema.statics.generatePerformanceReport = async function(mechanicId, startDate, endDate, generatedBy) {
  const Attendance = mongoose.model('Attendance');
  const Job = mongoose.model('Job');
  
  // Get job data for the period
  const jobs = await Job.find({
    assignedMechanic: mechanicId,
    dateCreated: { $gte: startDate, $lte: endDate }
  });
  
  const completedJobs = jobs.filter(job => job.status === 'Completed');
  const inProgressJobs = jobs.filter(job => job.status === 'In Progress');
  const pendingJobs = jobs.filter(job => job.status === 'Pending');
  
  // Get attendance data
  const attendanceRecords = await Attendance.find({
    mechanic: mechanicId,
    date: { $gte: startDate, $lte: endDate }
  });
  
  // Calculate working days in period
  const totalWorkingDays = this.calculateWorkingDays(startDate, endDate);
  
  // Create performance record
  const performance = new this({
    mechanic: mechanicId,
    period: {
      startDate: startDate,
      endDate: endDate,
      type: this.determinePeriodType(startDate, endDate)
    },
    jobMetrics: {
      totalJobsAssigned: jobs.length,
      jobsCompleted: completedJobs.length,
      jobsInProgress: inProgressJobs.length,
      jobsPending: pendingJobs.length,
      estimatedVsActualHours: {
        totalEstimated: jobs.reduce((sum, job) => sum + job.estimatedHours, 0),
        totalActual: completedJobs.reduce((sum, job) => sum + job.actualHours, 0)
      }
    },
    attendanceMetrics: {
      totalWorkingDays: totalWorkingDays,
      daysPresent: attendanceRecords.filter(r => r.status === 'Present').length,
      daysAbsent: attendanceRecords.filter(r => r.status === 'Absent').length,
      lateDays: attendanceRecords.filter(r => r.status === 'Late').length,
      totalHoursWorked: attendanceRecords.reduce((sum, record) => sum + record.hoursWorked, 0)
    },
    generatedBy: generatedBy
  });
  
  // Calculate all metrics
  performance.calculateJobMetrics();
  performance.calculateAttendanceMetrics();
  performance.calculateOverallScore();
  
  return performance.save();
};

// Static method to calculate working days between dates
performanceSchema.statics.calculateWorkingDays = function(startDate, endDate) {
  let count = 0;
  const curDate = new Date(startDate);
  while (curDate <= endDate) {
    const dayOfWeek = curDate.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) count++; // Exclude weekends
    curDate.setDate(curDate.getDate() + 1);
  }
  return count;
};

// Static method to determine period type
performanceSchema.statics.determinePeriodType = function(startDate, endDate) {
  const diffTime = Math.abs(endDate - startDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays <= 7) return 'Weekly';
  else if (diffDays <= 31) return 'Monthly';
  else if (diffDays <= 93) return 'Quarterly';
  else return 'Annual';
};

// Pre-save middleware
performanceSchema.pre('save', function(next) {
  // Calculate all metrics before saving
  this.calculateJobMetrics();
  this.calculateAttendanceMetrics();
  this.calculateOverallScore();
  
  next();
});

module.exports = mongoose.model('Performance', performanceSchema);
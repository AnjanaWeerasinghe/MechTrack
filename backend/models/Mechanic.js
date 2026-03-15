const mongoose = require('mongoose');

const mechanicSchema = new mongoose.Schema({
  // Basic Information
  employeeId: {
    type: String,
    required: [true, 'Employee ID is required'],
    unique: true,
    uppercase: true,
    match: [/^[A-Z0-9]{6,10}$/, 'Employee ID must be 6-10 alphanumeric characters']
  },
  
  // Personal Information
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  
  dateOfBirth: {
    type: Date,
    validate: {
      validator: function(value) {
        const age = (Date.now() - value.getTime()) / (1000 * 60 * 60 * 24 * 365);
        return age >= 18 && age <= 70;
      },
      message: 'Mechanic must be between 18 and 70 years old'
    }
  },
  
  // Contact Information
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
    match: [/^\+?[\d\s\-\(\)]+$/, 'Please enter a valid phone number']
  },
  
  email: {
    type: String,
    trim: true,
    lowercase: true,
    sparse: true, // Allows multiple null values but enforces uniqueness when not null
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please enter a valid email address'
    ]
  },
  
  address: {
    street: { type: String, trim: true },
    city: { type: String, trim: true },
    province: { type: String, trim: true },
    postalCode: { type: String, trim: true },
    country: { type: String, trim: true, default: 'Canada' }
  },
  
  // Emergency Contact
  emergencyContact: {
    name: { 
      type: String, 
      required: [true, 'Emergency contact name is required'],
      trim: true 
    },
    relationship: { 
      type: String, 
      required: [true, 'Emergency contact relationship is required'],
      trim: true 
    },
    phone: { 
      type: String, 
      required: [true, 'Emergency contact phone is required'],
      trim: true,
      match: [/^\+?[\d\s\-\(\)]+$/, 'Please enter a valid phone number']
    }
  },
  
  // Professional Information
  skills: [{
    name: {
      type: String,
      required: true,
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
    },
    level: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
      required: true
    },
    yearsOfExperience: {
      type: Number,
      min: 0,
      max: 50
    }
  }],
  
  certifications: [{
    name: { type: String, required: true, trim: true },
    issuingBody: { type: String, required: true, trim: true },
    issueDate: { type: Date, required: true },
    expiryDate: { type: Date },
    certificateNumber: { type: String, trim: true }
  }],
  
  totalExperience: {
    type: Number,
    required: [true, 'Years of experience is required'],
    min: [0, 'Experience cannot be negative'],
    max: [50, 'Experience cannot exceed 50 years']
  },
  
  specializations: [{
    type: String,
    enum: [
      'Luxury Vehicles',
      'Classic Cars',
      'Heavy Duty Vehicles',
      'Motorcycles',
      'Electric Vehicles',
      'Hybrid Vehicles',
      'Diesel Engines',
      'Performance Tuning',
      'Collision Repair'
    ]
  }],
  
  // Employment Information
  joiningDate: {
    type: Date,
    required: [true, 'Joining date is required'],
    validate: {
      validator: function(value) {
        return value <= new Date();
      },
      message: 'Joining date cannot be in the future'
    }
  },
  
  employmentType: {
    type: String,
    enum: ['Full-Time', 'Part-Time', 'Contract', 'Apprentice'],
    default: 'Full-Time'
  },
  
  department: {
    type: String,
    enum: ['Service', 'Diagnostics', 'Body Shop', 'Parts'],
    default: 'Service'
  },
  
  shift: {
    type: String,
    enum: ['Morning', 'Evening', 'Night', 'Rotating'],
    default: 'Morning'
  },
  
  // Compensation
  hourlyRate: {
    type: Number,
    required: [true, 'Hourly rate is required'],
    min: [15, 'Hourly rate must be at least $15'],
    max: [100, 'Hourly rate cannot exceed $100']
  },
  
  overtimeRate: {
    type: Number,
    default: function() {
      return this.hourlyRate * 1.5;
    }
  },
  
  // Performance Bonus Structure
  performanceBonusRate: {
    type: Number,
    default: 0,
    min: 0,
    max: 50 // Maximum $50 per hour bonus
  },
  
  // Status and Account Management
  status: {
    type: String,
    enum: ['Active', 'Inactive', 'On Leave', 'Terminated'],
    default: 'Active'
  },
  
  terminationDate: {
    type: Date,
    validate: {
      validator: function(value) {
        if (this.status === 'Terminated') {
          return value && value >= this.joiningDate;
        }
        return !value; // Should be null if not terminated
      },
      message: 'Termination date is required when status is Terminated and must be after joining date'
    }
  },
  
  terminationReason: {
    type: String,
    enum: ['Resignation', 'Retirement', 'Layoff', 'Termination with Cause', 'Other'],
    validate: {
      validator: function(value) {
        if (this.status === 'Terminated') {
          return !!value;
        }
        return !value;
      },
      message: 'Termination reason is required when status is Terminated'
    }
  },
  
  // Profile and Documents
  profilePicture: {
    type: String,
    default: null
  },
  
  documents: [{
    type: {
      type: String,
      enum: ['ID', 'SIN', 'License', 'Certificate', 'Resume', 'Other'],
      required: true
    },
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    uploadDate: { type: Date, default: Date.now },
    size: { type: Number }
  }],
  
  // User Account Reference
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  
  // Notes and Comments (Admin only)
  notes: [{
    content: { type: String, required: true },
    addedBy: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true 
    },
    addedAt: { type: Date, default: Date.now },
    category: {
      type: String,
      enum: ['General', 'Performance', 'Disciplinary', 'Achievement'],
      default: 'General'
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
mechanicSchema.index({ employeeId: 1 });
mechanicSchema.index({ status: 1 });
mechanicSchema.index({ 'skills.name': 1 });
mechanicSchema.index({ department: 1 });
mechanicSchema.index({ joiningDate: -1 });
mechanicSchema.index({ firstName: 1, lastName: 1 });

// Virtual for full name
mechanicSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for age
mechanicSchema.virtual('age').get(function() {
  if (!this.dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
});

// Virtual for years of service
mechanicSchema.virtual('yearsOfService').get(function() {
  const endDate = this.status === 'Terminated' && this.terminationDate 
    ? this.terminationDate 
    : new Date();
  const startDate = this.joiningDate;
  const years = (endDate - startDate) / (1000 * 60 * 60 * 24 * 365);
  return Math.round(years * 10) / 10; // Round to 1 decimal place
});

// Virtual for skill summary
mechanicSchema.virtual('skillSummary').get(function() {
  return this.skills.map(skill => `${skill.name} (${skill.level})`).join(', ');
});

// Method to check if mechanic has specific skill
mechanicSchema.methods.hasSkill = function(skillName, minLevel = 'Beginner') {
  const levelHierarchy = { 'Beginner': 1, 'Intermediate': 2, 'Advanced': 3, 'Expert': 4 };
  const skill = this.skills.find(s => s.name === skillName);
  
  if (!skill) return false;
  
  return levelHierarchy[skill.level] >= levelHierarchy[minLevel];
};

// Method to get highest skill level
mechanicSchema.methods.getHighestSkillLevel = function() {
  if (this.skills.length === 0) return 'None';
  
  const levelHierarchy = { 'Beginner': 1, 'Intermediate': 2, 'Advanced': 3, 'Expert': 4 };
  const highestLevel = Math.max(...this.skills.map(s => levelHierarchy[s.level]));
  
  return Object.keys(levelHierarchy).find(key => levelHierarchy[key] === highestLevel);
};

// Static method to find mechanics by skill
mechanicSchema.statics.findBySkill = function(skillName, minLevel = 'Beginner') {
  const levelHierarchy = { 'Beginner': 1, 'Intermediate': 2, 'Advanced': 3, 'Expert': 4 };
  
  return this.find({
    status: 'Active',
    skills: {
      $elemMatch: {
        name: skillName,
        level: { $in: Object.keys(levelHierarchy).filter(level => 
          levelHierarchy[level] >= levelHierarchy[minLevel]
        )}
      }
    }
  });
};

// Pre-save middleware
mechanicSchema.pre('save', function(next) {
  // Auto-generate employee ID if not provided
  if (!this.employeeId && this.isNew) {
    const timestamp = Date.now().toString().slice(-6);
    const initials = (this.firstName.charAt(0) + this.lastName.charAt(0)).toUpperCase();
    this.employeeId = `MECH${initials}${timestamp}`;
  }
  
  // Calculate overtime rate
  if (this.isModified('hourlyRate')) {
    this.overtimeRate = this.hourlyRate * 1.5;
  }
  
  next();
});

module.exports = mongoose.model('Mechanic', mechanicSchema);
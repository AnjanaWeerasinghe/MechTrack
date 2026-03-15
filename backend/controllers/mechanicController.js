const bcrypt = require('bcryptjs');
const { User, Mechanic } = require('../models');

// @desc    Create new mechanic
// @route   POST /api/mechanics
// @access  Private (Admin only)
const createMechanic = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      contactNumber,
      skills,
      experience,
      hourlyRate,
      joiningDate
    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email'
      });
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user account
    const user = await User.create({
      username: email.split('@')[0], // Use email prefix as username
      email,
      password: hashedPassword,
      firstName,
      lastName,
      role: 'mechanic'
    });

    // Create mechanic profile
    const mechanic = await Mechanic.create({
      user: user._id,
      firstName,
      lastName,
      email,
      phone: contactNumber,
      skills: skills || [],
      totalExperience: experience || 0,
      hourlyRate: hourlyRate || 25,
      joiningDate: joiningDate || new Date(),
      employeeId: `MEC${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`,
      emergencyContact: {
        name: 'Emergency Contact',
        relationship: 'Family',
        phone: contactNumber || '+1234567890'
      }
    });

    // Populate user data and return
    await mechanic.populate('user', 'username role status');

    res.status(201).json({
      success: true,
      message: 'Mechanic created successfully',
      data: { mechanic }
    });

  } catch (error) {
    console.error('Create mechanic error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating mechanic'
    });
  }
};

// @desc    Get all mechanics
// @route   GET /api/mechanics
// @access  Private (Admin only)
const getAllMechanics = async (req, res) => {
  try {
    const { status, skill, page = 1, limit = 10 } = req.query;

    // Build filter
    let filter = {};
    if (status) {
      filter.status = status;
    }
    if (skill) {
      filter.skills = { $in: [skill] };
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Get mechanics with pagination
    const mechanics = await Mechanic.find(filter)
      .populate('user', 'username role status')
      .sort({ joiningDate: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Mechanic.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: {
        mechanics,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get all mechanics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching mechanics'
    });
  }
};

// @desc    Get single mechanic
// @route   GET /api/mechanics/:id
// @access  Private
const getMechanic = async (req, res) => {
  try {
    const { id } = req.params;

    const mechanic = await Mechanic.findById(id)
      .populate('user', 'username role status');

    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic not found'
      });
    }

    // If user is mechanic, only allow viewing own profile
    if (req.user.role === 'mechanic' && mechanic.user._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.status(200).json({
      success: true,
      data: { mechanic }
    });

  } catch (error) {
    console.error('Get mechanic error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching mechanic'
    });
  }
};

// @desc    Update mechanic profile
// @route   PUT /api/mechanics/:id
// @access  Private (Admin or own profile)
const updateMechanic = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      contactNumber,
      skills,
      experience,
      hourlyRate,
      status
    } = req.body;

    const mechanic = await Mechanic.findById(id);
    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic not found'
      });
    }

    // Check permissions
    if (req.user.role === 'mechanic' && mechanic.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Mechanics can't update their own hourlyRate or status
    const updateData = {
      name,
      contactNumber,
      skills,
      experience
    };

    // Only admin can update hourlyRate and status
    if (req.user.role === 'admin') {
      if (hourlyRate !== undefined) updateData.hourlyRate = hourlyRate;
      if (status !== undefined) updateData.status = status;
    }

    const updatedMechanic = await Mechanic.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('user', 'username role status');

    // Update user name if provided
    if (firstName && lastName) {
      await User.findByIdAndUpdate(mechanic.user, { firstName, lastName });
    }

    res.status(200).json({
      success: true,
      message: 'Mechanic updated successfully',
      data: { mechanic: updatedMechanic }
    });

  } catch (error) {
    console.error('Update mechanic error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating mechanic'
    });
  }
};

// @desc    Deactivate mechanic
// @route   DELETE /api/mechanics/:id
// @access  Private (Admin only)
const deactivateMechanic = async (req, res) => {
  try {
    const { id } = req.params;

    const mechanic = await Mechanic.findById(id);
    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic not found'
      });
    }

    // Soft delete - update status to inactive
    await Mechanic.findByIdAndUpdate(id, { status: 'inactive' });
    await User.findByIdAndUpdate(mechanic.user, { isActive: false });

    res.status(200).json({
      success: true,
      message: 'Mechanic deactivated successfully'
    });

  } catch (error) {
    console.error('Deactivate mechanic error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deactivating mechanic'
    });
  }
};

// @desc    Get mechanics by skills
// @route   GET /api/mechanics/skills/:skill
// @access  Private (Admin only)
const getMechanicsBySkill = async (req, res) => {
  try {
    const { skill } = req.params;

    const mechanics = await Mechanic.find({
      skills: { $in: [skill] },
      status: 'active'
    })
      .populate('user', 'username role status')
      .sort({ experience: -1 });

    res.status(200).json({
      success: true,
      data: { mechanics }
    });

  } catch (error) {
    console.error('Get mechanics by skill error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching mechanics by skill'
    });
  }
};

// @desc    Get mechanic statistics
// @route   GET /api/mechanics/:id/stats
// @access  Private
const getMechanicStats = async (req, res) => {
  try {
    const { id } = req.params;

    const mechanic = await Mechanic.findById(id);
    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic not found'
      });
    }

    // Check permissions
    if (req.user.role === 'mechanic' && mechanic.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Get various statistics
    const { Job, Attendance, Performance } = require('../models');
    
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    // Job statistics
    const totalJobs = await Job.countDocuments({ assignedMechanic: id });
    const completedJobs = await Job.countDocuments({ 
      assignedMechanic: id, 
      status: 'completed' 
    });

    // Current month jobs
    const monthlyJobs = await Job.countDocuments({
      assignedMechanic: id,
      createdAt: {
        $gte: new Date(currentYear, currentMonth, 1),
        $lt: new Date(currentYear, currentMonth + 1, 1)
      }
    });

    // Attendance statistics for current month
    const attendanceRecords = await Attendance.find({
      mechanicId: id,
      date: {
        $gte: new Date(currentYear, currentMonth, 1),
        $lt: new Date(currentYear, currentMonth + 1, 1)
      }
    });

    const totalHours = attendanceRecords.reduce((sum, record) => 
      sum + (record.hoursWorked || 0), 0
    );

    // Performance metrics
    const performance = await Performance.findOne({ mechanicId: id });

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalJobs,
          completedJobs,
          monthlyJobs,
          totalHoursThisMonth: totalHours,
          attendanceDays: attendanceRecords.length,
          averageCompletionTime: performance?.averageCompletionTime || 0,
          productivityScore: performance?.productivityScore || 0
        }
      }
    });

  } catch (error) {
    console.error('Get mechanic stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching mechanic statistics'
    });
  }
};

module.exports = {
  createMechanic,
  getAllMechanics,
  getMechanic,
  updateMechanic,
  deactivateMechanic,
  getMechanicsBySkill,
  getMechanicStats
};

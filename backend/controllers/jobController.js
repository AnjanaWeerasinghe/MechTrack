const { Job, Mechanic, Performance } = require('../models');

// @desc    Create new job
// @route   POST /api/jobs
// @access  Private (Admin only)
const createJob = async (req, res) => {
  try {
    const {
      vehicleNumber,
      vehicleType,
      problemDescription,
      assignedMechanic,
      priority = 'medium',
      estimatedHours,
      customerName,
      customerContact
    } = req.body;

    // Validate assigned mechanic exists and is active
    if (assignedMechanic) {
      const mechanic = await Mechanic.findById(assignedMechanic);
      if (!mechanic || mechanic.status !== 'active') {
        return res.status(400).json({
          success: false,
          message: 'Invalid or inactive mechanic selected'
        });
      }
    }

    const job = await Job.create({
      vehicleNumber,
      vehicleType,
      problemDescription,
      assignedMechanic,
      priority,
      estimatedHours: estimatedHours || 0,
      customerName,
      customerContact,
      createdBy: req.user.id,
      createdDate: new Date()
    });

    await job.populate([
      { path: 'assignedMechanic', select: 'name skills' },
      { path: 'createdBy', select: 'name' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Job created successfully',
      data: { job }
    });

  } catch (error) {
    console.error('Create job error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating job'
    });
  }
};

// @desc    Get all jobs
// @route   GET /api/jobs
// @access  Private
const getAllJobs = async (req, res) => {
  try {
    const { 
      status, 
      assignedMechanic, 
      priority, 
      vehicleType,
      page = 1, 
      limit = 10,
      sortBy = 'createdDate',
      sortOrder = 'desc'
    } = req.query;

    const userId = req.user.id;

    // Build filter
    let filter = {};
    
    // If user is mechanic, only show their assigned jobs
    if (req.user.role === 'mechanic') {
      const mechanic = await Mechanic.findOne({ userId });
      if (!mechanic) {
        return res.status(404).json({
          success: false,
          message: 'Mechanic profile not found'
        });
      }
      filter.assignedMechanic = mechanic._id;
    } else if (assignedMechanic) {
      // Admin can filter by specific mechanic
      filter.assignedMechanic = assignedMechanic;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (vehicleType) filter.vehicleType = vehicleType;

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj = {};
    sortObj[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Get jobs
    const jobs = await Job.find(filter)
      .populate('assignedMechanic', 'name skills')
      .populate('createdBy', 'name')
      .sort(sortObj)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Job.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: {
        jobs,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get all jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching jobs'
    });
  }
};

// @desc    Get single job
// @route   GET /api/jobs/:id
// @access  Private
const getJob = async (req, res) => {
  try {
    const { id } = req.params;

    const job = await Job.findById(id)
      .populate('assignedMechanic', 'name skills hourlyRate')
      .populate('createdBy', 'name');

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    // If user is mechanic, only allow viewing assigned jobs
    if (req.user.role === 'mechanic') {
      const mechanic = await Mechanic.findOne({ userId: req.user.id });
      if (!mechanic || job.assignedMechanic._id.toString() !== mechanic._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
    }

    res.status(200).json({
      success: true,
      data: { job }
    });

  } catch (error) {
    console.error('Get job error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching job'
    });
  }
};

// @desc    Update job
// @route   PUT /api/jobs/:id
// @access  Private
const updateJob = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      vehicleNumber,
      vehicleType,
      problemDescription,
      assignedMechanic,
      priority,
      estimatedHours,
      status,
      customerName,
      customerContact,
      notes
    } = req.body;

    const job = await Job.findById(id);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    // Check permissions
    if (req.user.role === 'mechanic') {
      const mechanic = await Mechanic.findOne({ userId: req.user.id });
      if (!mechanic || job.assignedMechanic.toString() !== mechanic._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
      // Mechanics can only update status and notes
      if (status) job.status = status;
      if (notes) job.notes = notes;
      
      // Auto-set completion date when marking as completed
      if (status === 'completed' && !job.completedDate) {
        job.completedDate = new Date();
      }
    } else {
      // Admin can update all fields
      if (vehicleNumber) job.vehicleNumber = vehicleNumber;
      if (vehicleType) job.vehicleType = vehicleType;
      if (problemDescription) job.problemDescription = problemDescription;
      if (assignedMechanic) job.assignedMechanic = assignedMechanic;
      if (priority) job.priority = priority;
      if (estimatedHours !== undefined) job.estimatedHours = estimatedHours;
      if (status) job.status = status;
      if (customerName) job.customerName = customerName;
      if (customerContact) job.customerContact = customerContact;
      if (notes) job.notes = notes;

      // Auto-set dates based on status
      if (status === 'in-progress' && !job.startedDate) {
        job.startedDate = new Date();
      }
      if (status === 'completed' && !job.completedDate) {
        job.completedDate = new Date();
      }
    }

    await job.save();
    await job.populate([
      { path: 'assignedMechanic', select: 'name skills' },
      { path: 'createdBy', select: 'name' }
    ]);

    // Update performance metrics if job is completed
    if (status === 'completed' && job.assignedMechanic) {
      await updatePerformanceMetrics(job.assignedMechanic._id);
    }

    res.status(200).json({
      success: true,
      message: 'Job updated successfully',
      data: { job }
    });

  } catch (error) {
    console.error('Update job error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating job'
    });
  }
};

// @desc    Delete job
// @route   DELETE /api/jobs/:id
// @access  Private (Admin only)
const deleteJob = async (req, res) => {
  try {
    const { id } = req.params;

    const job = await Job.findById(id);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    await Job.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Job deleted successfully'
    });

  } catch (error) {
    console.error('Delete job error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting job'
    });
  }
};

// @desc    Assign job to mechanic
// @route   PUT /api/jobs/:id/assign
// @access  Private (Admin only)
const assignJob = async (req, res) => {
  try {
    const { id } = req.params;
    const { mechanicId } = req.body;

    const job = await Job.findById(id);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    // Validate mechanic
    const mechanic = await Mechanic.findById(mechanicId);
    if (!mechanic || mechanic.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Invalid or inactive mechanic'
      });
    }

    job.assignedMechanic = mechanicId;
    if (job.status === 'pending') {
      job.status = 'assigned';
    }
    await job.save();

    await job.populate([
      { path: 'assignedMechanic', select: 'name skills' },
      { path: 'createdBy', select: 'name' }
    ]);

    res.status(200).json({
      success: true,
      message: 'Job assigned successfully',
      data: { job }
    });

  } catch (error) {
    console.error('Assign job error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while assigning job'
    });
  }
};

// @desc    Get job statistics
// @route   GET /api/jobs/stats
// @access  Private (Admin only)
const getJobStats = async (req, res) => {
  try {
    const { mechanicId, startDate, endDate } = req.query;

    let filter = {};
    
    // Date range filter
    if (startDate || endDate) {
      filter.createdDate = {};
      if (startDate) filter.createdDate.$gte = new Date(startDate);
      if (endDate) filter.createdDate.$lte = new Date(endDate);
    }

    if (mechanicId) {
      filter.assignedMechanic = mechanicId;
    }

    // Get counts by status
    const [
      totalJobs,
      pendingJobs,
      assignedJobs,
      inProgressJobs,
      completedJobs,
      jobsByPriority,
      jobsByVehicleType
    ] = await Promise.all([
      Job.countDocuments(filter),
      Job.countDocuments({ ...filter, status: 'pending' }),
      Job.countDocuments({ ...filter, status: 'assigned' }),
      Job.countDocuments({ ...filter, status: 'in-progress' }),
      Job.countDocuments({ ...filter, status: 'completed' }),
      Job.aggregate([
        { $match: filter },
        { $group: { _id: '$priority', count: { $sum: 1 } } }
      ]),
      Job.aggregate([
        { $match: filter },
        { $group: { _id: '$vehicleType', count: { $sum: 1 } } }
      ])
    ]);

    // Get average completion time for completed jobs
    const completedJobsWithTime = await Job.find({
      ...filter,
      status: 'completed',
      startedDate: { $exists: true },
      completedDate: { $exists: true }
    });

    let averageCompletionTime = 0;
    if (completedJobsWithTime.length > 0) {
      const totalTime = completedJobsWithTime.reduce((sum, job) => {
        return sum + (new Date(job.completedDate) - new Date(job.startedDate));
      }, 0);
      averageCompletionTime = totalTime / completedJobsWithTime.length / (1000 * 60 * 60); // Convert to hours
      averageCompletionTime = Math.round(averageCompletionTime * 100) / 100;
    }

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalJobs,
          pendingJobs,
          assignedJobs,
          inProgressJobs,
          completedJobs,
          averageCompletionTime,
          completionRate: totalJobs > 0 ? Math.round((completedJobs / totalJobs) * 100) : 0
        },
        breakdown: {
          byPriority: jobsByPriority,
          byVehicleType: jobsByVehicleType
        }
      }
    });

  } catch (error) {
    console.error('Get job stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching job statistics'
    });
  }
};

// Helper function to update performance metrics
const updatePerformanceMetrics = async (mechanicId) => {
  try {
    const completedJobs = await Job.find({
      assignedMechanic: mechanicId,
      status: 'completed',
      startedDate: { $exists: true },
      completedDate: { $exists: true }
    });

    if (completedJobs.length === 0) return;

    // Calculate average completion time
    const totalTime = completedJobs.reduce((sum, job) => {
      return sum + (new Date(job.completedDate) - new Date(job.startedDate));
    }, 0);

    const averageCompletionTime = totalTime / completedJobs.length / (1000 * 60 * 60); // Convert to hours

    // Calculate productivity score (jobs per week)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentJobs = completedJobs.filter(job => 
      new Date(job.completedDate) >= thirtyDaysAgo
    );

    const productivityScore = (recentJobs.length / 30) * 7; // Jobs per week

    // Update or create performance record
    await Performance.findOneAndUpdate(
      { mechanicId },
      {
        mechanicId,
        totalJobsCompleted: completedJobs.length,
        averageCompletionTime: Math.round(averageCompletionTime * 100) / 100,
        productivityScore: Math.round(productivityScore * 100) / 100,
        lastUpdated: new Date()
      },
      { upsert: true, new: true }
    );

  } catch (error) {
    console.error('Update performance metrics error:', error);
  }
};

module.exports = {
  createJob,
  getAllJobs,
  getJob,
  updateJob,
  deleteJob,
  assignJob,
  getJobStats
};
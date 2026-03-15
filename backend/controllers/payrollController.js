const { Payroll, Mechanic, Attendance, Performance } = require('../models');

// Calculate performance bonus based on productivity score
const calculatePerformanceBonus = (productivityScore, baseHours, hourlyRate) => {
  // Performance bonus calculation:
  // - Above 30 hours/week (4.3 hours/day): 10% bonus
  // - Above 35 hours/week (5 hours/day): 15% bonus
  // - Above 40 hours/week (5.7 hours/day): 20% bonus
  
  const weeklyHours = (baseHours / 30) * 7; // Convert monthly hours to weekly average
  let bonusPercentage = 0;

  if (weeklyHours >= 40) {
    bonusPercentage = 0.20; // 20%
  } else if (weeklyHours >= 35) {
    bonusPercentage = 0.15; // 15%
  } else if (weeklyHours >= 30) {
    bonusPercentage = 0.10; // 10%
  }

  const baseSalary = baseHours * hourlyRate;
  return Math.round(baseSalary * bonusPercentage * 100) / 100;
};

// @desc    Generate payroll for a specific month
// @route   POST /api/payroll/generate
// @access  Private (Admin only)
const generatePayroll = async (req, res) => {
  try {
    const { month, year, mechanicId } = req.body;

    // Validate month and year
    if (!month || !year || month < 1 || month > 12) {
      return res.status(400).json({
        success: false,
        message: 'Valid month (1-12) and year are required'
      });
    }

    // Check if payroll already exists
    let filter = { month, year };
    if (mechanicId) {
      filter.mechanicId = mechanicId;
    }

    const existingPayroll = await Payroll.find(filter);
    if (existingPayroll.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Payroll for ${month}/${year} already exists`
      });
    }

    // Get mechanics to process
    let mechanicsQuery = { status: 'active' };
    if (mechanicId) {
      mechanicsQuery._id = mechanicId;
    }

    const mechanics = await Mechanic.find(mechanicsQuery);

    if (mechanics.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No active mechanics found'
      });
    }

    // Date range for the month
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const payrollRecords = [];

    for (const mechanic of mechanics) {
      try {
        // Get attendance records for the month
        const attendanceRecords = await Attendance.find({
          mechanicId: mechanic._id,
          date: { $gte: startDate, $lte: endDate }
        });

        // Calculate total hours worked
        const totalHours = attendanceRecords.reduce((sum, record) => {
          return sum + (record.hoursWorked || 0);
        }, 0);

        // Get performance metrics
        const performance = await Performance.findOne({ mechanicId: mechanic._id });

        // Calculate base salary
        const baseSalary = totalHours * mechanic.hourlyRate;

        // Calculate performance bonus
        const performanceBonus = performance ? 
          calculatePerformanceBonus(performance.productivityScore, totalHours, mechanic.hourlyRate) : 0;

        // Calculate deductions (basic implementation)
        const deductions = Math.round(baseSalary * 0.02 * 100) / 100; // 2% basic deduction

        // Total salary
        const totalSalary = baseSalary + performanceBonus - deductions;

        // Create payroll record
        const payrollRecord = await Payroll.create({
          mechanicId: mechanic._id,
          month,
          year,
          hoursWorked: Math.round(totalHours * 100) / 100,
          hourlyRate: mechanic.hourlyRate,
          baseSalary: Math.round(baseSalary * 100) / 100,
          performanceBonus: Math.round(performanceBonus * 100) / 100,
          deductions: Math.round(deductions * 100) / 100,
          totalSalary: Math.round(totalSalary * 100) / 100,
          attendanceDays: attendanceRecords.filter(r => r.hoursWorked > 0).length,
          generatedBy: req.user.id,
          generatedDate: new Date()
        });

        await payrollRecord.populate('mechanicId', 'name contactNumber');
        payrollRecords.push(payrollRecord);

      } catch (mechanicError) {
        console.error(`Error processing payroll for mechanic ${mechanic._id}:`, mechanicError);
        // Continue with other mechanics
      }
    }

    res.status(201).json({
      success: true,
      message: `Payroll generated successfully for ${payrollRecords.length} mechanic(s)`,
      data: { payrollRecords }
    });

  } catch (error) {
    console.error('Generate payroll error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while generating payroll'
    });
  }
};

// @desc    Get payroll records
// @route   GET /api/payroll
// @access  Private
const getPayrollRecords = async (req, res) => {
  try {
    const { month, year, mechanicId, page = 1, limit = 10 } = req.query;
    const userId = req.user.id;

    let filter = {};

    // If user is mechanic, only show their own payroll
    if (req.user.role === 'mechanic') {
      const mechanic = await Mechanic.findOne({ userId });
      if (!mechanic) {
        return res.status(404).json({
          success: false,
          message: 'Mechanic profile not found'
        });
      }
      filter.mechanicId = mechanic._id;
    } else if (mechanicId) {
      // Admin can filter by specific mechanic
      filter.mechanicId = mechanicId;
    }

    if (month) filter.month = parseInt(month);
    if (year) filter.year = parseInt(year);

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Get payroll records
    const payrollRecords = await Payroll.find(filter)
      .populate('mechanicId', 'name contactNumber')
      .populate('generatedBy', 'name')
      .sort({ year: -1, month: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Payroll.countDocuments(filter);

    // Calculate summary
    const totalBaseSalary = payrollRecords.reduce((sum, record) => sum + record.baseSalary, 0);
    const totalBonus = payrollRecords.reduce((sum, record) => sum + record.performanceBonus, 0);
    const totalDeductions = payrollRecords.reduce((sum, record) => sum + record.deductions, 0);
    const totalAmount = payrollRecords.reduce((sum, record) => sum + record.totalSalary, 0);

    res.status(200).json({
      success: true,
      data: {
        payrollRecords,
        summary: {
          totalRecords: payrollRecords.length,
          totalBaseSalary: Math.round(totalBaseSalary * 100) / 100,
          totalBonus: Math.round(totalBonus * 100) / 100,
          totalDeductions: Math.round(totalDeductions * 100) / 100,
          totalAmount: Math.round(totalAmount * 100) / 100
        },
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get payroll records error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching payroll records'
    });
  }
};

// @desc    Get single payroll record
// @route   GET /api/payroll/:id
// @access  Private
const getPayrollRecord = async (req, res) => {
  try {
    const { id } = req.params;

    const payrollRecord = await Payroll.findById(id)
      .populate('mechanicId', 'name contactNumber hourlyRate')
      .populate('generatedBy', 'name');

    if (!payrollRecord) {
      return res.status(404).json({
        success: false,
        message: 'Payroll record not found'
      });
    }

    // Check permissions
    if (req.user.role === 'mechanic') {
      const mechanic = await Mechanic.findOne({ userId: req.user.id });
      if (!mechanic || payrollRecord.mechanicId._id.toString() !== mechanic._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
    }

    res.status(200).json({
      success: true,
      data: { payrollRecord }
    });

  } catch (error) {
    console.error('Get payroll record error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching payroll record'
    });
  }
};

// @desc    Update payroll record
// @route   PUT /api/payroll/:id
// @access  Private (Admin only)
const updatePayrollRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      hoursWorked,
      hourlyRate,
      performanceBonus,
      deductions,
      notes
    } = req.body;

    const payrollRecord = await Payroll.findById(id);
    if (!payrollRecord) {
      return res.status(404).json({
        success: false,
        message: 'Payroll record not found'
      });
    }

    // Recalculate if base values changed
    let baseSalary = payrollRecord.baseSalary;
    let totalSalary = payrollRecord.totalSalary;

    if (hoursWorked !== undefined || hourlyRate !== undefined) {
      const newHours = hoursWorked !== undefined ? hoursWorked : payrollRecord.hoursWorked;
      const newRate = hourlyRate !== undefined ? hourlyRate : payrollRecord.hourlyRate;
      baseSalary = newHours * newRate;
      
      // Recalculate total
      const newBonus = performanceBonus !== undefined ? performanceBonus : payrollRecord.performanceBonus;
      const newDeductions = deductions !== undefined ? deductions : payrollRecord.deductions;
      totalSalary = baseSalary + newBonus - newDeductions;
    } else if (performanceBonus !== undefined || deductions !== undefined) {
      const newBonus = performanceBonus !== undefined ? performanceBonus : payrollRecord.performanceBonus;
      const newDeductions = deductions !== undefined ? deductions : payrollRecord.deductions;
      totalSalary = baseSalary + newBonus - newDeductions;
    }

    // Update fields
    const updateData = {
      baseSalary: Math.round(baseSalary * 100) / 100,
      totalSalary: Math.round(totalSalary * 100) / 100
    };

    if (hoursWorked !== undefined) updateData.hoursWorked = hoursWorked;
    if (hourlyRate !== undefined) updateData.hourlyRate = hourlyRate;
    if (performanceBonus !== undefined) updateData.performanceBonus = performanceBonus;
    if (deductions !== undefined) updateData.deductions = deductions;
    if (notes !== undefined) updateData.notes = notes;

    const updatedPayroll = await Payroll.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate([
      { path: 'mechanicId', select: 'name contactNumber' },
      { path: 'generatedBy', select: 'name' }
    ]);

    res.status(200).json({
      success: true,
      message: 'Payroll record updated successfully',
      data: { payrollRecord: updatedPayroll }
    });

  } catch (error) {
    console.error('Update payroll record error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating payroll record'
    });
  }
};

// @desc    Delete payroll record
// @route   DELETE /api/payroll/:id
// @access  Private (Admin only)
const deletePayrollRecord = async (req, res) => {
  try {
    const { id } = req.params;

    const payrollRecord = await Payroll.findById(id);
    if (!payrollRecord) {
      return res.status(404).json({
        success: false,
        message: 'Payroll record not found'
      });
    }

    await Payroll.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Payroll record deleted successfully'
    });

  } catch (error) {
    console.error('Delete payroll record error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting payroll record'
    });
  }
};

// @desc    Get payroll statistics
// @route   GET /api/payroll/stats
// @access  Private (Admin only)
const getPayrollStats = async (req, res) => {
  try {
    const { year, mechanicId } = req.query;
    const currentYear = year || new Date().getFullYear();

    let filter = { year: parseInt(currentYear) };
    if (mechanicId) {
      filter.mechanicId = mechanicId;
    }

    // Get monthly breakdown
    const monthlyStats = await Payroll.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$month',
          totalAmount: { $sum: '$totalSalary' },
          totalBonus: { $sum: '$performanceBonus' },
          totalDeductions: { $sum: '$deductions' },
          employeeCount: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Get overall stats
    const overallStats = await Payroll.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalPayout: { $sum: '$totalSalary' },
          totalBonus: { $sum: '$performanceBonus' },
          totalDeductions: { $sum: '$deductions' },
          averageSalary: { $avg: '$totalSalary' },
          totalRecords: { $sum: 1 }
        }
      }
    ]);

    // Get top performers
    const topPerformers = await Payroll.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$mechanicId',
          totalEarnings: { $sum: '$totalSalary' },
          totalBonus: { $sum: '$performanceBonus' },
          monthsWorked: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'mechanics',
          localField: '_id',
          foreignField: '_id',
          as: 'mechanic'
        }
      },
      { $unwind: '$mechanic' },
      { $sort: { totalEarnings: -1 } },
      { $limit: 5 }
    ]);

    res.status(200).json({
      success: true,
      data: {
        year: currentYear,
        monthly: monthlyStats,
        overall: overallStats[0] || {
          totalPayout: 0,
          totalBonus: 0,
          totalDeductions: 0,
          averageSalary: 0,
          totalRecords: 0
        },
        topPerformers
      }
    });

  } catch (error) {
    console.error('Get payroll stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching payroll statistics'
    });
  }
};

// @desc    Get mechanic payslip
// @route   GET /api/payroll/payslip/:mechanicId/:month/:year
// @access  Private
const getPayslip = async (req, res) => {
  try {
    const { mechanicId, month, year } = req.params;

    // Check permissions
    if (req.user.role === 'mechanic') {
      const userMechanic = await Mechanic.findOne({ userId: req.user.id });
      if (!userMechanic || userMechanic._id.toString() !== mechanicId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
    }

    const payslip = await Payroll.findOne({
      mechanicId,
      month: parseInt(month),
      year: parseInt(year)
    }).populate('mechanicId', 'name contactNumber joinedDate');

    if (!payslip) {
      return res.status(404).json({
        success: false,
        message: 'Payslip not found'
      });
    }

    res.status(200).json({
      success: true,
      data: { payslip }
    });

  } catch (error) {
    console.error('Get payslip error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching payslip'
    });
  }
};

module.exports = {
  generatePayroll,
  getPayrollRecords,
  getPayrollRecord,
  updatePayrollRecord,
  deletePayrollRecord,
  getPayrollStats,
  getPayslip
};
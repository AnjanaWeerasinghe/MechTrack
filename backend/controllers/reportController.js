const { User, Mechanic, Job, Attendance, Payroll, Performance } = require('../models');

// @desc    Get admin dashboard data
// @route   GET /api/reports/dashboard/admin
// @access  Private (Admin only)
const getAdminDashboard = async (req, res) => {
  try {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
    const firstDayOfLastMonth = new Date(currentYear, currentMonth - 1, 1);
    const lastDayOfLastMonth = new Date(currentYear, currentMonth, 0);

    // Get basic counts
    const [
      totalMechanics,
      activeMechanics,
      totalJobs,
      pendingJobs,
      inProgressJobs,
      completedJobs,
      todayAttendance,
      monthlyAttendance,
      monthlyPayroll
    ] = await Promise.all([
      Mechanic.countDocuments(),
      Mechanic.countDocuments({ status: 'active' }),
      Job.countDocuments(),
      Job.countDocuments({ status: 'pending' }),
      Job.countDocuments({ status: 'in-progress' }),
      Job.countDocuments({ status: 'completed' }),
      Attendance.countDocuments({
        date: {
          $gte: new Date(currentDate.setHours(0, 0, 0, 0)),
          $lt: new Date(currentDate.setHours(23, 59, 59, 999))
        }
      }),
      Attendance.countDocuments({
        date: { $gte: firstDayOfMonth }
      }),
      Payroll.aggregate([
        {
          $match: {
            month: currentMonth + 1,
            year: currentYear
          }
        },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$totalSalary' },
            totalRecords: { $sum: 1 }
          }
        }
      ])
    ]);

    // Get recent jobs
    const recentJobs = await Job.find()
      .populate('assignedMechanic', 'name')
      .sort({ createdDate: -1 })
      .limit(5);

    // Get active mechanics with today's attendance
    const activeMechanicsWithAttendance = await Attendance.find({
      date: {
        $gte: new Date(currentDate.setHours(0, 0, 0, 0)),
        $lt: new Date(currentDate.setHours(23, 59, 59, 999))
      },
      clockOut: null
    })
      .populate('mechanicId', 'name')
      .limit(10);

    // Get monthly job completion trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyTrend = await Job.aggregate([
      {
        $match: {
          createdDate: { $gte: sixMonthsAgo },
          status: 'completed'
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$completedDate' },
            month: { $month: '$completedDate' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Get performance overview
    const topPerformers = await Performance.find()
      .populate('mechanicId', 'name')
      .sort({ productivityScore: -1 })
      .limit(5);

    // Calculate averages and percentages
    const jobCompletionRate = totalJobs > 0 ? Math.round((completedJobs / totalJobs) * 100) : 0;
    const activeRate = totalMechanics > 0 ? Math.round((activeMechanics / totalMechanics) * 100) : 0;

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalMechanics,
          activeMechanics,
          activeRate,
          totalJobs,
          pendingJobs,
          inProgressJobs,
          completedJobs,
          jobCompletionRate,
          todayAttendance,
          monthlyAttendance,
          monthlyPayrollAmount: monthlyPayroll[0]?.totalAmount || 0,
          monthlyPayrollRecords: monthlyPayroll[0]?.totalRecords || 0
        },
        recentJobs,
        activeMechanicsToday: activeMechanicsWithAttendance,
        monthlyTrend,
        topPerformers
      }
    });

  } catch (error) {
    console.error('Get admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while generating admin dashboard'
    });
  }
};

// @desc    Get mechanic dashboard data
// @route   GET /api/reports/dashboard/mechanic
// @access  Private (Mechanic only)
const getMechanicDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    // Find mechanic profile
    const mechanic = await Mechanic.findOne({ userId });
    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic profile not found'
      });
    }

    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);

    // Check if clocked in today
    const todayStart = new Date(currentDate.setHours(0, 0, 0, 0));
    const todayEnd = new Date(currentDate.setHours(23, 59, 59, 999));

    const todayAttendance = await Attendance.findOne({
      mechanicId: mechanic._id,
      date: { $gte: todayStart, $lte: todayEnd }
    });

    // Get jobs assigned to mechanic
    const [
      assignedJobs,
      inProgressJobs,
      completedJobs,
      pendingJobs
    ] = await Promise.all([
      Job.countDocuments({ assignedMechanic: mechanic._id }),
      Job.countDocuments({ assignedMechanic: mechanic._id, status: 'in-progress' }),
      Job.countDocuments({ assignedMechanic: mechanic._id, status: 'completed' }),
      Job.countDocuments({ 
        assignedMechanic: mechanic._id, 
        status: { $in: ['pending', 'assigned'] } 
      })
    ]);

    // Get current month attendance
    const monthlyAttendance = await Attendance.find({
      mechanicId: mechanic._id,
      date: { $gte: firstDayOfMonth }
    });

    const totalHoursThisMonth = monthlyAttendance.reduce((sum, record) => 
      sum + (record.hoursWorked || 0), 0
    );

    const workingDaysThisMonth = monthlyAttendance.filter(record => 
      record.hoursWorked > 0
    ).length;

    // Get recent jobs
    const recentJobs = await Job.find({ assignedMechanic: mechanic._id })
      .sort({ createdDate: -1 })
      .limit(5);

    // Get current month payslip
    const currentPayslip = await Payroll.findOne({
      mechanicId: mechanic._id,
      month: currentMonth + 1,
      year: currentYear
    });

    // Get performance data
    const performance = await Performance.findOne({ mechanicId: mechanic._id });

    // Get last 6 months job completion trend
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyJobTrend = await Job.aggregate([
      {
        $match: {
          assignedMechanic: mechanic._id,
          completedDate: { $gte: sixMonthsAgo },
          status: 'completed'
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$completedDate' },
            month: { $month: '$completedDate' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    res.status(200).json({
      success: true,
      data: {
        profile: {
          name: mechanic.name,
          contactNumber: mechanic.contactNumber,
          skills: mechanic.skills,
          experience: mechanic.experience,
          hourlyRate: mechanic.hourlyRate,
          joiningDate: mechanic.joiningDate
        },
        attendance: {
          isClockedIn: todayAttendance && !todayAttendance.clockOut,
          todayHours: todayAttendance?.hoursWorked || 0,
          monthlyHours: Math.round(totalHoursThisMonth * 100) / 100,
          workingDaysThisMonth,
          clockInTime: todayAttendance?.clockIn || null
        },
        jobs: {
          totalAssigned: assignedJobs,
          inProgress: inProgressJobs,
          completed: completedJobs,
          pending: pendingJobs,
          recentJobs
        },
        payroll: {
          currentMonth: currentPayslip || null,
          estimatedEarnings: totalHoursThisMonth * mechanic.hourlyRate
        },
        performance: {
          totalJobsCompleted: performance?.totalJobsCompleted || 0,
          averageCompletionTime: performance?.averageCompletionTime || 0,
          productivityScore: performance?.productivityScore || 0
        },
        trends: {
          monthlyJobs: monthlyJobTrend
        }
      }
    });

  } catch (error) {
    console.error('Get mechanic dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while generating mechanic dashboard'
    });
  }
};

// @desc    Generate attendance report
// @route   GET /api/reports/attendance
// @access  Private (Admin only)
const generateAttendanceReport = async (req, res) => {
  try {
    const { startDate, endDate, mechanicId, format = 'json' } = req.query;

    // Default date range (current month if not specified)
    const now = new Date();
    const start = startDate ? new Date(startDate) : new Date(now.getFullYear(), now.getMonth(), 1);
    const end = endDate ? new Date(endDate) : new Date(now.getFullYear(), now.getMonth() + 1, 0);

    let filter = {
      date: { $gte: start, $lte: end }
    };

    if (mechanicId) {
      filter.mechanicId = mechanicId;
    }

    const attendanceData = await Attendance.find(filter)
      .populate('mechanicId', 'name hourlyRate')
      .sort({ date: 1 });

    // Group by mechanic
    const reportData = {};

    attendanceData.forEach(record => {
      const mechanicId = record.mechanicId._id.toString();

      if (!reportData[mechanicId]) {
        reportData[mechanicId] = {
          mechanic: {
            id: record.mechanicId._id,
            name: record.mechanicId.name,
            hourlyRate: record.mechanicId.hourlyRate
          },
          records: [],
          summary: {
            totalDays: 0,
            totalHours: 0,
            averageHours: 0
          }
        };
      }

      reportData[mechanicId].records.push({
        date: record.date,
        clockIn: record.clockIn,
        clockOut: record.clockOut,
        hoursWorked: record.hoursWorked,
        status: record.status
      });

      if (record.hoursWorked > 0) {
        reportData[mechanicId].summary.totalDays += 1;
        reportData[mechanicId].summary.totalHours += record.hoursWorked;
      }
    });

    // Calculate averages
    Object.values(reportData).forEach(data => {
      if (data.summary.totalDays > 0) {
        data.summary.averageHours = Math.round((data.summary.totalHours / data.summary.totalDays) * 100) / 100;
      }
      data.summary.totalHours = Math.round(data.summary.totalHours * 100) / 100;
    });

    if (format === 'csv') {
      // Generate CSV format (simplified implementation)
      let csv = 'Mechanic Name,Date,Clock In,Clock Out,Hours Worked,Status\n';
      
      Object.values(reportData).forEach(data => {
        data.records.forEach(record => {
          csv += `${data.mechanic.name},${record.date.toDateString()},${record.clockIn || ''},${record.clockOut || ''},${record.hoursWorked || 0},${record.status}\n`;
        });
      });

      res.status(200)
        .header('Content-Type', 'text/csv')
        .header('Content-Disposition', 'attachment; filename=attendance-report.csv')
        .send(csv);
    } else {
      res.status(200).json({
        success: true,
        data: {
          report: Object.values(reportData),
          period: {
            start: start.toISOString().split('T')[0],
            end: end.toISOString().split('T')[0]
          },
          summary: {
            totalMechanics: Object.keys(reportData).length,
            totalRecords: attendanceData.length
          }
        }
      });
    }

  } catch (error) {
    console.error('Generate attendance report error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while generating attendance report'
    });
  }
};

// @desc    Generate job completion report
// @route   GET /api/reports/jobs
// @access  Private (Admin only)
const generateJobReport = async (req, res) => {
  try {
    const { startDate, endDate, status, mechanicId, format = 'json' } = req.query;

    // Default date range
    const now = new Date();
    const start = startDate ? new Date(startDate) : new Date(now.getFullYear(), now.getMonth(), 1);
    const end = endDate ? new Date(endDate) : new Date();

    let filter = {
      createdDate: { $gte: start, $lte: end }
    };

    if (status) filter.status = status;
    if (mechanicId) filter.assignedMechanic = mechanicId;

    const jobs = await Job.find(filter)
      .populate('assignedMechanic', 'name')
      .populate('createdBy', 'name')
      .sort({ createdDate: -1 });

    // Group by status and mechanic
    const stats = {
      byStatus: {},
      byMechanic: {},
      byPriority: {},
      byVehicleType: {}
    };

    jobs.forEach(job => {
      // By status
      if (!stats.byStatus[job.status]) {
        stats.byStatus[job.status] = 0;
      }
      stats.byStatus[job.status]++;

      // By mechanic
      if (job.assignedMechanic) {
        const mechanicName = job.assignedMechanic.name;
        if (!stats.byMechanic[mechanicName]) {
          stats.byMechanic[mechanicName] = 0;
        }
        stats.byMechanic[mechanicName]++;
      }

      // By priority
      if (!stats.byPriority[job.priority]) {
        stats.byPriority[job.priority] = 0;
      }
      stats.byPriority[job.priority]++;

      // By vehicle type
      if (!stats.byVehicleType[job.vehicleType]) {
        stats.byVehicleType[job.vehicleType] = 0;
      }
      stats.byVehicleType[job.vehicleType]++;
    });

    if (format === 'csv') {
      let csv = 'Job ID,Vehicle Number,Vehicle Type,Problem,Assigned Mechanic,Status,Priority,Created Date,Completed Date\n';
      
      jobs.forEach(job => {
        csv += `${job._id},${job.vehicleNumber},${job.vehicleType},"${job.problemDescription}",${job.assignedMechanic?.name || 'Unassigned'},${job.status},${job.priority},${job.createdDate},${job.completedDate || ''}\n`;
      });

      res.status(200)
        .header('Content-Type', 'text/csv')
        .header('Content-Disposition', 'attachment; filename=job-report.csv')
        .send(csv);
    } else {
      res.status(200).json({
        success: true,
        data: {
          jobs,
          statistics: stats,
          period: {
            start: start.toISOString().split('T')[0],
            end: end.toISOString().split('T')[0]
          },
          summary: {
            totalJobs: jobs.length,
            completedJobs: stats.byStatus.completed || 0,
            pendingJobs: (stats.byStatus.pending || 0) + (stats.byStatus.assigned || 0),
            inProgressJobs: stats.byStatus['in-progress'] || 0
          }
        }
      });
    }

  } catch (error) {
    console.error('Generate job report error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while generating job report'
    });
  }
};

// @desc    Generate payroll report
// @route   GET /api/reports/payroll
// @access  Private (Admin only)
const generatePayrollReport = async (req, res) => {
  try {
    const { year, month, mechanicId, format = 'json' } = req.query;

    const currentDate = new Date();
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();
    const targetMonth = month ? parseInt(month) : currentDate.getMonth() + 1;

    let filter = {
      year: targetYear,
      month: targetMonth
    };

    if (mechanicId) {
      filter.mechanicId = mechanicId;
    }

    const payrollData = await Payroll.find(filter)
      .populate('mechanicId', 'name contactNumber')
      .sort({ totalSalary: -1 });

    // Calculate totals
    const summary = {
      totalAmount: 0,
      totalBonus: 0,
      totalDeductions: 0,
      totalBaseSalary: 0,
      employeeCount: payrollData.length
    };

    payrollData.forEach(record => {
      summary.totalAmount += record.totalSalary;
      summary.totalBonus += record.performanceBonus;
      summary.totalDeductions += record.deductions;
      summary.totalBaseSalary += record.baseSalary;
    });

    // Round totals
    Object.keys(summary).forEach(key => {
      if (typeof summary[key] === 'number' && key !== 'employeeCount') {
        summary[key] = Math.round(summary[key] * 100) / 100;
      }
    });

    if (format === 'csv') {
      let csv = 'Mechanic Name,Hours Worked,Hourly Rate,Base Salary,Performance Bonus,Deductions,Total Salary\n';
      
      payrollData.forEach(record => {
        csv += `${record.mechanicId.name},${record.hoursWorked},${record.hourlyRate},${record.baseSalary},${record.performanceBonus},${record.deductions},${record.totalSalary}\n`;
      });

      res.status(200)
        .header('Content-Type', 'text/csv')
        .header('Content-Disposition', 'attachment; filename=payroll-report.csv')
        .send(csv);
    } else {
      res.status(200).json({
        success: true,
        data: {
          payrollRecords: payrollData,
          period: {
            month: targetMonth,
            year: targetYear
          },
          summary
        }
      });
    }

  } catch (error) {
    console.error('Generate payroll report error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while generating payroll report'
    });
  }
};

// @desc    Generate performance report
// @route   GET /api/reports/performance
// @access  Private (Admin only)
const generatePerformanceReport = async (req, res) => {
  try {
    const { mechanicId, startDate, endDate } = req.query;

    let filter = {};
    if (mechanicId) {
      filter.mechanicId = mechanicId;
    }

    const performanceData = await Performance.find(filter)
      .populate('mechanicId', 'name skills experience hourlyRate');

    // If date range specified, also get job completion data for the period
    let jobStats = [];
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);

      jobStats = await Job.aggregate([
        {
          $match: {
            assignedMechanic: { $exists: true },
            completedDate: { $gte: start, $lte: end },
            status: 'completed'
          }
        },
        {
          $group: {
            _id: '$assignedMechanic',
            jobsCompleted: { $sum: 1 },
            totalCompletionTime: {
              $sum: {
                $divide: [
                  { $subtract: ['$completedDate', '$startedDate'] },
                  1000 * 60 * 60 // Convert to hours
                ]
              }
            }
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
        { $unwind: '$mechanic' }
      ]);
    }

    res.status(200).json({
      success: true,
      data: {
        performanceMetrics: performanceData,
        periodStats: jobStats,
        period: startDate && endDate ? {
          start: startDate,
          end: endDate
        } : null
      }
    });

  } catch (error) {
    console.error('Generate performance report error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while generating performance report'
    });
  }
};

module.exports = {
  getAdminDashboard,
  getMechanicDashboard,
  generateAttendanceReport,
  generateJobReport,
  generatePayrollReport,
  generatePerformanceReport
};
const express = require('express');
const mongoose = require('mongoose');
const dayjs = require('dayjs');
const router = express.Router();

const Mechanic = require('../models/Mechanic');
const Attendance = require('../models/Attendance');
const Job = require('../models/Job');
const Payroll = require('../models/Payroll');
const Performance = require('../models/Performance');
const { authenticate, authorize } = require('../middleware/auth');
const catchAsync = require('../utils/catchAsync');
const { businessLogicErrors } = require('../utils/errors');

// Protect all routes
router.use(authenticate);

// Role middleware shorthands
const adminOnly = authorize('admin');
const mechanicOnly = authorize('mechanic');

// Query validation middleware
const validateQuery = (req, res, next) => {
  const { startDate, endDate } = req.query;
  if (startDate && endDate && dayjs(startDate).isAfter(dayjs(endDate))) {
    return res.status(400).json({
      status: 'fail',
      message: 'startDate must be before endDate'
    });
  }
  next();
};

/**
 * @route   GET /api/reports/dashboard/admin
 * @desc    Get admin dashboard overview
 * @access  Private (Admin only)
 */
router.get('/dashboard/admin',
  adminOnly,
  catchAsync(async (req, res) => {
    const { period = '30d' } = req.query;

    let startDate;
    const endDate = dayjs();

    switch (period) {
      case '7d':
        startDate = dayjs().subtract(7, 'days');
        break;
      case '30d':
        startDate = dayjs().subtract(30, 'days');
        break;
      case '90d':
        startDate = dayjs().subtract(90, 'days');
        break;
      case '1y':
        startDate = dayjs().subtract(1, 'year');
        break;
      default:
        startDate = dayjs().subtract(30, 'days');
    }

    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    const [
      totalMechanics,
      activeMechanics,
      mechanicsOnDuty,
      totalJobs,
      activeJobs,
      completedJobsToday,
      pendingJobs,
      attendanceToday,
      avgHoursThisPeriod,
      totalPayrollThisMonth,
      avgPerformanceScores
    ] = await Promise.all([
      Mechanic.countDocuments(),
      Mechanic.countDocuments({ status: 'Active' }),
      Attendance.countDocuments({
        date: {
          $gte: startOfToday,
          $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000)
        },
        clockOut: null
      }),
      Job.countDocuments(),
      Job.countDocuments({ status: { $in: ['In Progress', 'Assigned'] } }),
      Job.countDocuments({
        status: 'Completed',
        completedAt: {
          $gte: startOfToday,
          $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000)
        }
      }),
      Job.countDocuments({ status: 'Pending' }),
      Attendance.countDocuments({
        date: {
          $gte: startOfToday,
          $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000)
        }
      }),
      Attendance.aggregate([
        {
          $match: {
            date: { $gte: startDate.toDate(), $lte: endDate.toDate() },
            totalHours: { $gt: 0 }
          }
        },
        {
          $group: {
            _id: null,
            avgHours: { $avg: '$totalHours' }
          }
        }
      ]),
      Payroll.aggregate([
        {
          $match: {
            taxYear: today.getFullYear(),
            'payPeriod.endDate': {
              $gte: new Date(today.getFullYear(), today.getMonth(), 1),
              $lt: new Date(today.getFullYear(), today.getMonth() + 1, 1)
            }
          }
        },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$netPay' },
            count: { $sum: 1 }
          }
        }
      ]),
      Performance.aggregate([
        {
          $match: {
            evaluationDate: { $gte: startDate.toDate(), $lte: endDate.toDate() }
          }
        },
        {
          $group: {
            _id: null,
            avgScore: { $avg: '$overallScore' },
            count: { $sum: 1 }
          }
        }
      ])
    ]);

    const recentJobs = await Job.find({})
      .select('title status assignedTo customer createdAt')
      .populate('assignedTo', 'firstName lastName')
      .sort('-createdAt')
      .limit(5);

    const recentAttendance = await Attendance.find({
      date: {
        $gte: startOfToday,
        $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000)
      }
    })
      .select('mechanic clockIn totalHours')
      .populate('mechanic', 'firstName lastName')
      .sort('-clockIn')
      .limit(5);

    const prevStartDate = startDate.subtract(endDate.diff(startDate, 'days'), 'days');
    const prevEndDate = startDate;

    const [prevJobs, prevAttendanceAvg] = await Promise.all([
      Job.countDocuments({
        createdAt: {
          $gte: prevStartDate.toDate(),
          $lt: prevEndDate.toDate()
        }
      }),
      Attendance.aggregate([
        {
          $match: {
            date: {
              $gte: prevStartDate.toDate(),
              $lt: prevEndDate.toDate()
            },
            totalHours: { $gt: 0 }
          }
        },
        {
          $group: {
            _id: null,
            avgHours: { $avg: '$totalHours' }
          }
        }
      ])
    ]);

    const currentJobsInPeriod = await Job.countDocuments({
      createdAt: {
        $gte: startDate.toDate(),
        $lt: endDate.toDate()
      }
    });

    res.status(200).json({
      status: 'success',
      data: {
        period: {
          range: period,
          startDate: startDate.format('YYYY-MM-DD'),
          endDate: endDate.format('YYYY-MM-DD')
        },
        overview: {
          mechanics: {
            total: totalMechanics,
            active: activeMechanics,
            onDutyToday: mechanicsOnDuty
          },
          jobs: {
            total: totalJobs,
            active: activeJobs,
            completedToday: completedJobsToday,
            pending: pendingJobs
          },
          attendance: {
            clockedInToday: attendanceToday,
            avgHoursPerDay: avgHoursThisPeriod[0]?.avgHours || 0
          },
          payroll: {
            monthlyTotal: totalPayrollThisMonth[0]?.totalAmount || 0,
            monthlyCount: totalPayrollThisMonth[0]?.count || 0
          },
          performance: {
            avgScore: avgPerformanceScores[0]?.avgScore || 0,
            evaluationsCount: avgPerformanceScores[0]?.count || 0
          }
        },
        trends: {
          jobs: {
            current: currentJobsInPeriod,
            previous: prevJobs,
            change: prevJobs ? ((currentJobsInPeriod - prevJobs) / prevJobs * 100) : 0
          },
          avgHours: {
            current: avgHoursThisPeriod[0]?.avgHours || 0,
            previous: prevAttendanceAvg[0]?.avgHours || 0,
            change: prevAttendanceAvg[0]?.avgHours
              ? ((avgHoursThisPeriod[0]?.avgHours || 0) - prevAttendanceAvg[0].avgHours) / prevAttendanceAvg[0].avgHours * 100
              : 0
          }
        },
        recentActivity: {
          jobs: recentJobs,
          attendance: recentAttendance
        },
        generatedAt: new Date().toISOString()
      }
    });
  })
);

/**
 * @route   GET /api/reports/dashboard/mechanic
 * @desc    Get mechanic dashboard overview
 * @access  Private (Mechanic only)
 */
router.get('/dashboard/mechanic',
  mechanicOnly,
  catchAsync(async (req, res) => {
    if (!req.user.mechanicProfile) {
      return res.status(404).json({
        status: 'fail',
        message: 'No mechanic profile associated with this account'
      });
    }

    const mechanicId = req.user.mechanicProfile;
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const [
      assignedJobs,
      completedJobsThisMonth,
      attendanceThisMonth,
      latestPerformance
    ] = await Promise.all([
      Job.find({ assignedTo: mechanicId, status: { $in: ['Assigned', 'In Progress'] } })
        .select('title status priority dueDate')
        .sort('dueDate')
        .limit(5),
      Job.countDocuments({
        assignedTo: mechanicId,
        status: 'Completed',
        completedAt: { $gte: startOfMonth }
      }),
      Attendance.aggregate([
        {
          $match: {
            mechanic: new mongoose.Types.ObjectId(mechanicId),
            date: { $gte: startOfMonth }
          }
        },
        {
          $group: {
            _id: null,
            totalHours: { $sum: '$totalHours' },
            daysWorked: { $sum: 1 },
            totalOvertimeHours: { $sum: '$overtimeHours' }
          }
        }
      ]),
      Performance.findOne({ mechanic: mechanicId })
        .sort('-evaluationDate')
        .select('overallScore scores evaluationDate')
    ]);

    const todayAttendance = await Attendance.findOne({
      mechanic: mechanicId,
      date: { $gte: startOfToday }
    }).select('clockIn clockOut totalHours');

    res.status(200).json({
      status: 'success',
      data: {
        today: {
          attendance: todayAttendance || null
        },
        thisMonth: {
          completedJobs: completedJobsThisMonth,
          totalHours: attendanceThisMonth[0]?.totalHours || 0,
          daysWorked: attendanceThisMonth[0]?.daysWorked || 0,
          overtimeHours: attendanceThisMonth[0]?.totalOvertimeHours || 0
        },
        assignedJobs,
        latestPerformance: latestPerformance || null,
        generatedAt: new Date().toISOString()
      }
    });
  })
);

/**
 * @route   GET /api/reports/attendance
 * @desc    Get attendance analytics and reports
 * @access  Private (Admin only)
 */
router.get('/attendance',
  adminOnly,
  validateQuery,
  catchAsync(async (req, res) => {
    const {
      startDate,
      endDate,
      period = 'month',
      mechanicId,
      groupBy = 'day'
    } = req.query;

    let start, end;
    if (startDate && endDate) {
      start = dayjs(startDate);
      end = dayjs(endDate);
    } else {
      start = dayjs().startOf(period);
      end = dayjs().endOf(period);
    }

    let matchStage = {
      date: { $gte: start.toDate(), $lte: end.toDate() },
      totalHours: { $gt: 0 }
    };

    if (mechanicId) {
      matchStage.mechanic = new mongoose.Types.ObjectId(mechanicId);
    }

    const summary = await Attendance.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalRecords: { $sum: 1 },
          totalHours: { $sum: '$totalHours' },
          totalRegularHours: { $sum: '$regularHours' },
          totalOvertimeHours: { $sum: '$overtimeHours' },
          avgDailyHours: { $avg: '$totalHours' },
          maxDailyHours: { $max: '$totalHours' },
          minDailyHours: { $min: '$totalHours' },
          totalBreakTime: { $sum: { $size: '$breaks' } }
        }
      }
    ]);

    let groupByFormat;
    switch (groupBy) {
      case 'day':
        groupByFormat = { $dateToString: { format: '%Y-%m-%d', date: '$date' } };
        break;
      case 'week':
        groupByFormat = { $dateToString: { format: '%Y-W%V', date: '$date' } };
        break;
      case 'month':
        groupByFormat = { $dateToString: { format: '%Y-%m', date: '$date' } };
        break;
      default:
        groupByFormat = { $dateToString: { format: '%Y-%m-%d', date: '$date' } };
    }

    const trends = await Attendance.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: groupByFormat,
          totalHours: { $sum: '$totalHours' },
          avgHours: { $avg: '$totalHours' },
          attendanceCount: { $sum: 1 },
          uniqueMechanics: { $addToSet: '$mechanic' },
          totalOvertimeHours: { $sum: '$overtimeHours' }
        }
      },
      {
        $addFields: {
          uniqueMechanicsCount: { $size: '$uniqueMechanics' }
        }
      },
      { $project: { uniqueMechanics: 0 } },
      { $sort: { _id: 1 } }
    ]);

    const mechanicSummary = await Attendance.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$mechanic',
          totalHours: { $sum: '$totalHours' },
          avgDailyHours: { $avg: '$totalHours' },
          daysWorked: { $sum: 1 },
          totalOvertimeHours: { $sum: '$overtimeHours' },
          punctualityScore: {
            $avg: {
              $cond: [
                { $lte: [{ $hour: '$clockIn' }, 8] },
                100,
                { $subtract: [100, { $multiply: [{ $subtract: [{ $hour: '$clockIn' }, 8] }, 10] }] }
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
          as: 'mechanicInfo'
        }
      },
      { $unwind: '$mechanicInfo' },
      {
        $project: {
          mechanicName: { $concat: ['$mechanicInfo.firstName', ' ', '$mechanicInfo.lastName'] },
          employeeId: '$mechanicInfo.employeeId',
          department: '$mechanicInfo.department',
          totalHours: 1,
          avgDailyHours: 1,
          daysWorked: 1,
          totalOvertimeHours: 1,
          punctualityScore: 1,
          attendanceRate: {
            $divide: [
              '$daysWorked',
              { $divide: [{ $subtract: [end.toDate(), start.toDate()] }, 86400000] }
            ]
          }
        }
      },
      { $sort: { totalHours: -1 } }
    ]);

    const punctualityIssues = await Attendance.aggregate([
      {
        $match: {
          ...matchStage,
          $or: [
            { clockIn: { $gte: new Date('1970-01-01T08:30:00.000Z') } },
            { clockOut: { $lt: new Date('1970-01-01T17:00:00.000Z') } }
          ]
        }
      },
      {
        $lookup: {
          from: 'mechanics',
          localField: 'mechanic',
          foreignField: '_id',
          as: 'mechanicInfo'
        }
      },
      { $unwind: '$mechanicInfo' },
      {
        $project: {
          date: 1,
          clockIn: 1,
          clockOut: 1,
          totalHours: 1,
          mechanicName: { $concat: ['$mechanicInfo.firstName', ' ', '$mechanicInfo.lastName'] },
          employeeId: '$mechanicInfo.employeeId',
          lateArrival: {
            $cond: [
              { $gt: [{ $hour: '$clockIn' }, 8] },
              { $subtract: [{ $hour: '$clockIn' }, 8] },
              0
            ]
          },
          earlyDeparture: {
            $cond: [
              { $lt: [{ $hour: '$clockOut' }, 17] },
              { $subtract: [17, { $hour: '$clockOut' }] },
              0
            ]
          }
        }
      },
      {
        $match: {
          $or: [
            { lateArrival: { $gt: 0 } },
            { earlyDeparture: { $gt: 0 } }
          ]
        }
      },
      { $sort: { date: -1 } },
      { $limit: 50 }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        period: {
          startDate: start.format('YYYY-MM-DD'),
          endDate: end.format('YYYY-MM-DD'),
          groupBy
        },
        summary: summary[0] || {
          totalRecords: 0,
          totalHours: 0,
          totalRegularHours: 0,
          totalOvertimeHours: 0,
          avgDailyHours: 0,
          maxDailyHours: 0,
          minDailyHours: 0,
          totalBreakTime: 0
        },
        trends,
        mechanicSummary,
        punctualityIssues,
        generatedAt: new Date().toISOString()
      }
    });
  })
);

/**
 * @route   GET /api/reports/jobs
 * @desc    Get job analytics and reports
 * @access  Private (Admin only)
 */
router.get('/jobs',
  adminOnly,
  validateQuery,
  catchAsync(async (req, res) => {
    const {
      startDate,
      endDate,
      period = 'month',
      mechanicId
    } = req.query;

    let start, end;
    if (startDate && endDate) {
      start = dayjs(startDate);
      end = dayjs(endDate);
    } else {
      start = dayjs().startOf(period);
      end = dayjs().endOf(period);
    }

    const matchStage = {
      createdAt: { $gte: start.toDate(), $lte: end.toDate() },
      ...(mechanicId && { assignedTo: new mongoose.Types.ObjectId(mechanicId) })
    };

    const summary = await Job.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalJobs: { $sum: 1 },
          completedJobs: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
          pendingJobs: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] } },
          inProgressJobs: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
          avgEstimatedTime: { $avg: '$estimatedTime' },
          avgActualTime: { $avg: '$actualTime' },
          totalRevenue: { $sum: '$cost' }
        }
      }
    ]);

    const jobsByCategory = await Job.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
          totalRevenue: { $sum: '$cost' },
          avgActualTime: { $avg: '$actualTime' }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const dailyTrends = await Job.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          created: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        period: {
          startDate: start.format('YYYY-MM-DD'),
          endDate: end.format('YYYY-MM-DD')
        },
        summary: summary[0] || {
          totalJobs: 0,
          completedJobs: 0,
          pendingJobs: 0,
          inProgressJobs: 0,
          avgEstimatedTime: 0,
          avgActualTime: 0,
          totalRevenue: 0
        },
        jobsByCategory,
        dailyTrends,
        generatedAt: new Date().toISOString()
      }
    });
  })
);

/**
 * @route   GET /api/reports/payroll
 * @desc    Get payroll analytics and reports
 * @access  Private (Admin only)
 */
router.get('/payroll',
  adminOnly,
  validateQuery,
  catchAsync(async (req, res) => {
    const {
      startDate,
      endDate,
      period = 'month'
    } = req.query;

    let start, end;
    if (startDate && endDate) {
      start = dayjs(startDate);
      end = dayjs(endDate);
    } else {
      start = dayjs().startOf(period);
      end = dayjs().endOf(period);
    }

    const matchStage = {
      'payPeriod.endDate': { $gte: start.toDate(), $lte: end.toDate() }
    };

    const summary = await Payroll.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalRecords: { $sum: 1 },
          totalGrossPay: { $sum: '$grossPay' },
          totalNetPay: { $sum: '$netPay' },
          totalDeductions: { $sum: '$deductions.total' },
          totalFederalTax: { $sum: '$deductions.federalTax' },
          totalProvincialTax: { $sum: '$deductions.provincialTax' },
          totalCPP: { $sum: '$deductions.cpp' },
          totalEI: { $sum: '$deductions.ei' },
          avgGrossPay: { $avg: '$grossPay' },
          avgNetPay: { $avg: '$netPay' }
        }
      }
    ]);

    const payrollByStatus = await Payroll.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalNetPay: { $sum: '$netPay' }
        }
      }
    ]);

    const topEarners = await Payroll.aggregate([
      { $match: { ...matchStage, status: { $in: ['Approved', 'Paid'] } } },
      {
        $group: {
          _id: '$mechanic',
          totalGrossPay: { $sum: '$grossPay' },
          totalNetPay: { $sum: '$netPay' },
          periods: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'mechanics',
          localField: '_id',
          foreignField: '_id',
          as: 'mechanicInfo'
        }
      },
      { $unwind: '$mechanicInfo' },
      {
        $project: {
          mechanicName: { $concat: ['$mechanicInfo.firstName', ' ', '$mechanicInfo.lastName'] },
          employeeId: '$mechanicInfo.employeeId',
          totalGrossPay: 1,
          totalNetPay: 1,
          periods: 1
        }
      },
      { $sort: { totalGrossPay: -1 } },
      { $limit: 10 }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        period: {
          startDate: start.format('YYYY-MM-DD'),
          endDate: end.format('YYYY-MM-DD')
        },
        summary: summary[0] || {
          totalRecords: 0,
          totalGrossPay: 0,
          totalNetPay: 0,
          totalDeductions: 0,
          totalFederalTax: 0,
          totalProvincialTax: 0,
          totalCPP: 0,
          totalEI: 0,
          avgGrossPay: 0,
          avgNetPay: 0
        },
        payrollByStatus,
        topEarners,
        generatedAt: new Date().toISOString()
      }
    });
  })
);

/**
 * @route   GET /api/reports/performance
 * @desc    Get performance analytics and reports
 * @access  Private (Admin only)
 */
router.get('/performance',
  adminOnly,
  validateQuery,
  catchAsync(async (req, res) => {
    const {
      startDate,
      endDate,
      mechanicId,
      period = 'quarter'
    } = req.query;

    let start, end;
    if (startDate && endDate) {
      start = dayjs(startDate);
      end = dayjs(endDate);
    } else {
      start = dayjs().startOf(period);
      end = dayjs().endOf(period);
    }

    let matchStage = {
      evaluationDate: { $gte: start.toDate(), $lte: end.toDate() }
    };

    if (mechanicId) {
      matchStage.mechanic = new mongoose.Types.ObjectId(mechanicId);
    }

    const performanceSummary = await Performance.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalEvaluations: { $sum: 1 },
          avgOverallScore: { $avg: '$overallScore' },
          avgTechnicalSkills: { $avg: '$scores.technicalSkills' },
          avgProblemSolving: { $avg: '$scores.problemSolving' },
          avgCommunication: { $avg: '$scores.communication' },
          avgTeamwork: { $avg: '$scores.teamwork' },
          avgPunctuality: { $avg: '$scores.punctuality' },
          avgQuality: { $avg: '$scores.qualityOfWork' },
          maxScore: { $max: '$overallScore' },
          minScore: { $min: '$overallScore' }
        }
      }
    ]);

    const mechanicPerformance = await Performance.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$mechanic',
          evaluations: { $sum: 1 },
          avgScore: { $avg: '$overallScore' },
          latestScore: { $last: '$overallScore' },
          latestEvaluation: { $last: '$evaluationDate' },
          improvement: {
            $subtract: [{ $last: '$overallScore' }, { $first: '$overallScore' }]
          },
          scores: { $last: '$scores' }
        }
      },
      {
        $lookup: {
          from: 'mechanics',
          localField: '_id',
          foreignField: '_id',
          as: 'mechanicInfo'
        }
      },
      { $unwind: '$mechanicInfo' },
      {
        $project: {
          mechanicName: { $concat: ['$mechanicInfo.firstName', ' ', '$mechanicInfo.lastName'] },
          employeeId: '$mechanicInfo.employeeId',
          department: '$mechanicInfo.department',
          evaluations: 1,
          avgScore: 1,
          latestScore: 1,
          latestEvaluation: 1,
          improvement: 1,
          scores: 1,
          performanceLevel: {
            $switch: {
              branches: [
                { case: { $gte: ['$avgScore', 90] }, then: 'Excellent' },
                { case: { $gte: ['$avgScore', 80] }, then: 'Good' },
                { case: { $gte: ['$avgScore', 70] }, then: 'Satisfactory' },
                { case: { $gte: ['$avgScore', 60] }, then: 'Needs Improvement' }
              ],
              default: 'Unsatisfactory'
            }
          }
        }
      },
      { $sort: { avgScore: -1 } }
    ]);

    const skillTrends = await Performance.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: { month: { $dateToString: { format: '%Y-%m', date: '$evaluationDate' } } },
          avgTechnicalSkills: { $avg: '$scores.technicalSkills' },
          avgProblemSolving: { $avg: '$scores.problemSolving' },
          avgCommunication: { $avg: '$scores.communication' },
          avgTeamwork: { $avg: '$scores.teamwork' },
          avgPunctuality: { $avg: '$scores.punctuality' },
          avgQuality: { $avg: '$scores.qualityOfWork' },
          evaluationCount: { $sum: 1 }
        }
      },
      { $sort: { '_id.month': 1 } }
    ]);

    const topPerformers = mechanicPerformance.slice(0, 5);
    const bottomPerformers = mechanicPerformance.filter(m => m.avgScore < 70).slice(-5);

    const performanceDistribution = await Performance.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            $switch: {
              branches: [
                { case: { $gte: ['$overallScore', 90] }, then: 'Excellent (90-100)' },
                { case: { $gte: ['$overallScore', 80] }, then: 'Good (80-89)' },
                { case: { $gte: ['$overallScore', 70] }, then: 'Satisfactory (70-79)' },
                { case: { $gte: ['$overallScore', 60] }, then: 'Needs Improvement (60-69)' }
              ],
              default: 'Unsatisfactory (Below 60)'
            }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        period: {
          startDate: start.format('YYYY-MM-DD'),
          endDate: end.format('YYYY-MM-DD')
        },
        summary: performanceSummary[0] || {
          totalEvaluations: 0,
          avgOverallScore: 0,
          avgTechnicalSkills: 0,
          avgProblemSolving: 0,
          avgCommunication: 0,
          avgTeamwork: 0,
          avgPunctuality: 0,
          avgQuality: 0,
          maxScore: 0,
          minScore: 0
        },
        mechanicPerformance,
        skillTrends,
        topPerformers,
        bottomPerformers,
        performanceDistribution,
        generatedAt: new Date().toISOString()
      }
    });
  })
);

/**
 * @route   GET /api/reports/productivity
 * @desc    Get productivity analytics (jobs, hours, efficiency)
 * @access  Private (Admin only)
 */
router.get('/productivity',
  adminOnly,
  validateQuery,
  catchAsync(async (req, res) => {
    const {
      startDate,
      endDate,
      period = 'month',
      mechanicId
    } = req.query;

    let start, end;
    if (startDate && endDate) {
      start = dayjs(startDate);
      end = dayjs(endDate);
    } else {
      start = dayjs().startOf(period);
      end = dayjs().endOf(period);
    }

    const jobMetrics = await Job.aggregate([
      {
        $match: {
          $or: [
            { createdAt: { $gte: start.toDate(), $lte: end.toDate() } },
            { completedAt: { $gte: start.toDate(), $lte: end.toDate() } }
          ],
          ...(mechanicId && { assignedTo: new mongoose.Types.ObjectId(mechanicId) })
        }
      },
      {
        $group: {
          _id: null,
          totalJobs: { $sum: 1 },
          completedJobs: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] }
          },
          avgCompletionTime: {
            $avg: {
              $cond: [
                { $and: [{ $ne: ['$completedAt', null] }, { $ne: ['$startedAt', null] }] },
                { $subtract: ['$completedAt', '$startedAt'] },
                null
              ]
            }
          },
          totalEstimatedHours: { $sum: '$estimatedTime' },
          totalActualHours: { $sum: '$actualTime' }
        }
      }
    ]);

    const mechanicProductivity = await Job.aggregate([
      {
        $match: {
          completedAt: { $gte: start.toDate(), $lte: end.toDate() },
          status: 'Completed',
          ...(mechanicId && { assignedTo: new mongoose.Types.ObjectId(mechanicId) })
        }
      },
      {
        $group: {
          _id: '$assignedTo',
          completedJobs: { $sum: 1 },
          totalActualTime: { $sum: '$actualTime' },
          totalEstimatedTime: { $sum: '$estimatedTime' }
        }
      },
      {
        $addFields: {
          efficiencyRatio: {
            $cond: [
              { $gt: ['$totalActualTime', 0] },
              { $divide: ['$totalEstimatedTime', '$totalActualTime'] },
              0
            ]
          }
        }
      },
      {
        $lookup: {
          from: 'mechanics',
          localField: '_id',
          foreignField: '_id',
          as: 'mechanicInfo'
        }
      },
      { $unwind: '$mechanicInfo' },
      {
        $project: {
          mechanicName: { $concat: ['$mechanicInfo.firstName', ' ', '$mechanicInfo.lastName'] },
          employeeId: '$mechanicInfo.employeeId',
          completedJobs: 1,
          totalActualTime: 1,
          totalEstimatedTime: 1,
          efficiencyRatio: 1,
          avgTimePerJob: { $divide: ['$totalActualTime', '$completedJobs'] }
        }
      },
      { $sort: { completedJobs: -1 } }
    ]);

    const dailyTrends = await Job.aggregate([
      {
        $match: {
          completedAt: { $gte: start.toDate(), $lte: end.toDate() },
          status: 'Completed'
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
          jobsCompleted: { $sum: 1 },
          totalTime: { $sum: '$actualTime' },
          avgTimePerJob: { $avg: '$actualTime' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const jobTypeProductivity = await Job.aggregate([
      {
        $match: {
          completedAt: { $gte: start.toDate(), $lte: end.toDate() },
          status: 'Completed'
        }
      },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          avgActualTime: { $avg: '$actualTime' },
          avgEstimatedTime: { $avg: '$estimatedTime' },
          totalRevenue: { $sum: '$cost' }
        }
      },
      {
        $addFields: {
          efficiencyRatio: {
            $cond: [
              { $gt: ['$avgActualTime', 0] },
              { $divide: ['$avgEstimatedTime', '$avgActualTime'] },
              0
            ]
          }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const attendanceHours = await Attendance.aggregate([
      {
        $match: {
          date: { $gte: start.toDate(), $lte: end.toDate() },
          ...(mechanicId && { mechanic: new mongoose.Types.ObjectId(mechanicId) })
        }
      },
      {
        $group: {
          _id: mechanicId ? '$mechanic' : null,
          totalHours: { $sum: '$totalHours' },
          workingDays: { $sum: 1 }
        }
      }
    ]);

    const utilizationMetrics = await Promise.all([
      Job.aggregate([
        {
          $match: {
            completedAt: { $gte: start.toDate(), $lte: end.toDate() },
            status: 'Completed'
          }
        },
        {
          $group: {
            _id: null,
            totalBillableTime: { $sum: '$actualTime' }
          }
        }
      ]),
      Attendance.aggregate([
        {
          $match: {
            date: { $gte: start.toDate(), $lte: end.toDate() }
          }
        },
        {
          $group: {
            _id: null,
            totalAttendanceHours: { $sum: '$totalHours' }
          }
        }
      ])
    ]);

    const utilizationData = {
      billableHours: utilizationMetrics[0][0]?.totalBillableTime || 0,
      attendanceHours: utilizationMetrics[1][0]?.totalAttendanceHours || 0,
      utilizationRate: 0
    };

    if (utilizationData.attendanceHours > 0) {
      utilizationData.utilizationRate =
        (utilizationData.billableHours / utilizationData.attendanceHours) * 100;
    }

    res.status(200).json({
      status: 'success',
      data: {
        period: {
          startDate: start.format('YYYY-MM-DD'),
          endDate: end.format('YYYY-MM-DD')
        },
        jobMetrics: jobMetrics[0] || {
          totalJobs: 0,
          completedJobs: 0,
          avgCompletionTime: 0,
          totalEstimatedHours: 0,
          totalActualHours: 0
        },
        mechanicProductivity,
        dailyTrends,
        jobTypeProductivity,
        utilization: utilizationData,
        attendanceMetrics: {
          totalHours: attendanceHours[0]?.totalHours || 0,
          workingDays: attendanceHours[0]?.workingDays || 0,
          avgHoursPerDay: attendanceHours[0]
            ? attendanceHours[0].totalHours / attendanceHours[0].workingDays
            : 0
        },
        generatedAt: new Date().toISOString()
      }
    });
  })
);

/**
 * @route   GET /api/reports/financial
 * @desc    Get financial analytics and reports
 * @access  Private (Admin only)
 */
router.get('/financial',
  adminOnly,
  validateQuery,
  catchAsync(async (req, res) => {
    const {
      startDate,
      endDate,
      period = 'month'
    } = req.query;

    let start, end;
    if (startDate && endDate) {
      start = dayjs(startDate);
      end = dayjs(endDate);
    } else {
      start = dayjs().startOf(period);
      end = dayjs().endOf(period);
    }

    const revenueMetrics = await Job.aggregate([
      {
        $match: {
          completedAt: { $gte: start.toDate(), $lte: end.toDate() },
          status: 'Completed',
          cost: { $gt: 0 }
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$cost' },
          jobCount: { $sum: 1 },
          avgJobValue: { $avg: '$cost' },
          maxJobValue: { $max: '$cost' },
          minJobValue: { $min: '$cost' }
        }
      }
    ]);

    const payrollCosts = await Payroll.aggregate([
      {
        $match: {
          'payPeriod.endDate': { $gte: start.toDate(), $lte: end.toDate() },
          status: { $in: ['Approved', 'Paid'] }
        }
      },
      {
        $group: {
          _id: null,
          totalPayrollCost: { $sum: '$netPay' },
          totalGrossPay: { $sum: '$grossPay' },
          totalDeductions: { $sum: '$deductions.total' },
          payrollCount: { $sum: 1 }
        }
      }
    ]);

    const revenueByCategory = await Job.aggregate([
      {
        $match: {
          completedAt: { $gte: start.toDate(), $lte: end.toDate() },
          status: 'Completed',
          cost: { $gt: 0 }
        }
      },
      {
        $group: {
          _id: '$category',
          revenue: { $sum: '$cost' },
          jobCount: { $sum: 1 },
          avgRevenue: { $avg: '$cost' }
        }
      },
      { $sort: { revenue: -1 } }
    ]);

    const monthlyTrends = await Job.aggregate([
      {
        $match: {
          completedAt: { $gte: start.toDate(), $lte: end.toDate() },
          status: 'Completed',
          cost: { $gt: 0 }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$completedAt' } },
          monthlyRevenue: { $sum: '$cost' },
          jobCount: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'payrolls',
          let: { month: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: [{ $dateToString: { format: '%Y-%m', date: '$payPeriod.endDate' } }, '$$month'] },
                    { $in: ['$status', ['Approved', 'Paid']] }
                  ]
                }
              }
            },
            {
              $group: {
                _id: null,
                totalPayroll: { $sum: '$netPay' }
              }
            }
          ],
          as: 'payrollData'
        }
      },
      {
        $addFields: {
          monthlyPayroll: { $ifNull: [{ $arrayElemAt: ['$payrollData.totalPayroll', 0] }, 0] },
          profit: {
            $subtract: [
              '$monthlyRevenue',
              { $ifNull: [{ $arrayElemAt: ['$payrollData.totalPayroll', 0] }, 0] }
            ]
          }
        }
      },
      { $project: { payrollData: 0 } },
      { $sort: { _id: 1 } }
    ]);

    const currentRevenue = revenueMetrics[0]?.totalRevenue || 0;
    const currentPayroll = payrollCosts[0]?.totalPayrollCost || 0;
    const profit = currentRevenue - currentPayroll;
    const profitMargin = currentRevenue > 0 ? (profit / currentRevenue) * 100 : 0;

    res.status(200).json({
      status: 'success',
      data: {
        period: {
          startDate: start.format('YYYY-MM-DD'),
          endDate: end.format('YYYY-MM-DD')
        },
        revenue: revenueMetrics[0] || {
          totalRevenue: 0,
          jobCount: 0,
          avgJobValue: 0,
          maxJobValue: 0,
          minJobValue: 0
        },
        payroll: payrollCosts[0] || {
          totalPayrollCost: 0,
          totalGrossPay: 0,
          totalDeductions: 0,
          payrollCount: 0
        },
        profitability: {
          revenue: currentRevenue,
          costs: currentPayroll,
          profit,
          profitMargin: Math.round(profitMargin * 100) / 100
        },
        revenueByCategory,
        monthlyTrends,
        generatedAt: new Date().toISOString()
      }
    });
  })
);

module.exports = router;
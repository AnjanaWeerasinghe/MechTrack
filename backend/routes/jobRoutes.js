const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const Payroll = require('../models/Payroll');
const Mechanic = require('../models/Mechanic');
const { authenticate, authorize } = require('../middleware/auth');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const { businessLogicErrors } = require('../utils/errors');
const { validateObjectId } = require('../middleware/validation');

// Protect all routes
router.use(authenticate);

// Role middleware shorthands
const adminOnly = authorize('admin');
const mechanicOrAdmin = authorize('mechanic', 'admin');

/**
 * @route   GET /api/payroll
 * @desc    Get all payroll records (admin) or own records (mechanic)
 * @access  Private
 */
router.get('/',
  mechanicOrAdmin,
  catchAsync(async (req, res) => {
    const {
      page = 1,
      limit = 10,
      sort = '-payPeriod.endDate',
      mechanicId,
      status,
      taxYear,
      startDate,
      endDate
    } = req.query;

    // Build filter
    let filter = {};

    // Mechanics can only see their own payroll
    if (req.user.role === 'mechanic') {
      if (!req.user.mechanicProfile) {
        throw new AppError('No mechanic profile associated with this account', 404);
      }
      filter.mechanic = req.user.mechanicProfile;
    } else if (mechanicId) {
      filter.mechanic = mechanicId;
    }

    // Apply filters
    if (status) {
      filter.status = status;
    }

    if (taxYear) {
      filter.taxYear = parseInt(taxYear);
    }

    // Date range filter for pay period
    if (startDate && endDate) {
      filter['payPeriod.endDate'] = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Get payroll records
    const payrollRecords = await Payroll.find(filter)
      .populate('mechanic', 'firstName lastName employeeId hourlyRate')
      .populate('generatedBy', 'firstName lastName username')
      .populate('lastModifiedBy', 'firstName lastName username')
      .populate('approvalInformation.approvedBy', 'firstName lastName username')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Payroll.countDocuments(filter);

    // Calculate summary for current query
    const summary = await Payroll.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalRecords: { $sum: 1 },
          totalGrossPay: { $sum: '$grossPay' },
          totalNetPay: { $sum: '$netPay' },
          totalDeductions: { $sum: '$deductions.total' },
          averageGrossPay: { $avg: '$grossPay' },
          averageNetPay: { $avg: '$netPay' }
        }
      }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        payroll: payrollRecords,
        summary: summary[0] || {
          totalRecords: 0,
          totalGrossPay: 0,
          totalNetPay: 0,
          totalDeductions: 0,
          averageGrossPay: 0,
          averageNetPay: 0
        },
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalItems: total,
          itemsPerPage: parseInt(limit),
          hasNextPage: page < Math.ceil(total / limit),
          hasPreviousPage: page > 1
        }
      }
    });
  })
);

/**
 * @route   GET /api/payroll/stats
 * @desc    Get payroll statistics
 * @access  Private (Admin only)
 */
router.get('/stats',
  adminOnly,
  catchAsync(async (req, res) => {
    const { year = new Date().getFullYear() } = req.query;

    const stats = await Payroll.aggregate([
      { $match: { taxYear: parseInt(year) } },
      {
        $group: {
          _id: null,
          totalPayrollRecords: { $sum: 1 },
          totalGrossPay: { $sum: '$grossPay' },
          totalNetPay: { $sum: '$netPay' },
          totalDeductions: { $sum: '$deductions.total' },
          averageGrossPay: { $avg: '$grossPay' },
          averageNetPay: { $avg: '$netPay' }
        }
      }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        stats: stats[0] || {
          totalPayrollRecords: 0,
          totalGrossPay: 0,
          totalNetPay: 0,
          totalDeductions: 0,
          averageGrossPay: 0,
          averageNetPay: 0
        }
      }
    });
  })
);

/**
 * @route   GET /api/payroll/reports/summary
 * @desc    Get payroll summary report
 * @access  Private (Admin only)
 */
router.get('/reports/summary',
  adminOnly,
  catchAsync(async (req, res) => {
    const { year = new Date().getFullYear(), month } = req.query;

    // Build date filter
    let dateFilter = { taxYear: parseInt(year) };

    if (month) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0, 23, 59, 59, 999);
      dateFilter['payPeriod.endDate'] = { $gte: startDate, $lte: endDate };
    }

    // Get summary statistics
    const summary = await Payroll.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: null,
          totalPayrollRecords: { $sum: 1 },
          totalGrossPay: { $sum: '$grossPay' },
          totalNetPay: { $sum: '$netPay' },
          totalDeductions: { $sum: '$deductions.total' },
          totalFederalTax: { $sum: '$deductions.federalTax' },
          totalProvincialTax: { $sum: '$deductions.provincialTax' },
          totalCPP: { $sum: '$deductions.cpp' },
          totalEI: { $sum: '$deductions.ei' },
          totalHours: { $sum: '$hours.total.hours' },
          totalOvertimeHours: { $sum: '$hours.overtime.hours' },
          averageGrossPay: { $avg: '$grossPay' },
          averageNetPay: { $avg: '$netPay' }
        }
      }
    ]);

    // Get payroll by status
    const statusBreakdown = await Payroll.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$netPay' }
        }
      }
    ]);

    // Get top earners
    const topEarners = await Payroll.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$mechanic',
          totalGrossPay: { $sum: '$grossPay' },
          totalNetPay: { $sum: '$netPay' },
          payPeriods: { $sum: 1 }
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
          payPeriods: 1,
          avgGrossPay: { $divide: ['$totalGrossPay', '$payPeriods'] }
        }
      },
      { $sort: { totalGrossPay: -1 } },
      { $limit: 10 }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        period: {
          year: parseInt(year),
          month: month ? parseInt(month) : null,
          description: month
            ? `${new Date(year, month - 1).toLocaleString('default', { month: 'long' })} ${year}`
            : `Year ${year}`
        },
        summary: summary[0] || {
          totalPayrollRecords: 0,
          totalGrossPay: 0,
          totalNetPay: 0,
          totalDeductions: 0,
          totalFederalTax: 0,
          totalProvincialTax: 0,
          totalCPP: 0,
          totalEI: 0,
          totalHours: 0,
          totalOvertimeHours: 0,
          averageGrossPay: 0,
          averageNetPay: 0
        },
        statusBreakdown,
        topEarners,
        generatedAt: new Date().toISOString()
      }
    });
  })
);

/**
 * @route   GET /api/payroll/mechanic/:mechanicId
 * @desc    Get payroll history for specific mechanic
 * @access  Private (Admin or self)
 */
router.get('/mechanic/:mechanicId',
  mechanicOrAdmin,
  validateObjectId('mechanicId'),
  catchAsync(async (req, res) => {
    const mechanicId = req.params.mechanicId;

    // Check if mechanic can access these payroll records
    if (req.user.role === 'mechanic' && mechanicId !== req.user.mechanicProfile.toString()) {
      throw businessLogicErrors.INSUFFICIENT_PERMISSIONS('You can only view your own payroll records');
    }

    const { taxYear, page = 1, limit = 12 } = req.query;

    let filter = { mechanic: mechanicId };
    if (taxYear) {
      filter.taxYear = parseInt(taxYear);
    }

    const skip = (page - 1) * limit;

    const payrollRecords = await Payroll.find(filter)
      .select('-adjustments -notes')
      .sort('-payPeriod.endDate')
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Payroll.countDocuments(filter);

    // Get YTD summary
    const currentYear = new Date().getFullYear();
    const ytdSummary = await Payroll.aggregate([
      {
        $match: {
          mechanic: new mongoose.Types.ObjectId(mechanicId),
          taxYear: currentYear,
          status: { $in: ['Approved', 'Paid'] }
        }
      },
      {
        $group: {
          _id: null,
          totalGrossPay: { $sum: '$grossPay' },
          totalNetPay: { $sum: '$netPay' },
          totalFederalTax: { $sum: '$deductions.federalTax' },
          totalProvincialTax: { $sum: '$deductions.provincialTax' },
          totalCPP: { $sum: '$deductions.cpp' },
          totalEI: { $sum: '$deductions.ei' },
          totalHours: { $sum: '$hours.total.hours' },
          totalRegularHours: { $sum: '$hours.regular.hours' },
          totalOvertimeHours: { $sum: '$hours.overtime.hours' },
          payPeriodsCount: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        payroll: payrollRecords,
        ytdSummary: ytdSummary[0] || {
          totalGrossPay: 0,
          totalNetPay: 0,
          totalFederalTax: 0,
          totalProvincialTax: 0,
          totalCPP: 0,
          totalEI: 0,
          totalHours: 0,
          totalRegularHours: 0,
          totalOvertimeHours: 0,
          payPeriodsCount: 0
        },
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalItems: total,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  })
);

/**
 * @route   GET /api/payroll/payslip/:mechanicId/:month/:year
 * @desc    Get payslip for a mechanic for a given month/year
 * @access  Private (Admin or self)
 */
router.get('/payslip/:mechanicId/:month/:year',
  mechanicOrAdmin,
  catchAsync(async (req, res) => {
    const { mechanicId, month, year } = req.params;

    // Mechanics can only view their own payslip
    if (req.user.role === 'mechanic' && mechanicId !== req.user.mechanicProfile.toString()) {
      throw businessLogicErrors.INSUFFICIENT_PERMISSIONS('You can only view your own payslip');
    }

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const payroll = await Payroll.findOne({
      mechanic: mechanicId,
      'payPeriod.endDate': { $gte: startDate, $lte: endDate }
    })
      .populate('mechanic', 'firstName lastName employeeId hourlyRate department')
      .populate('generatedBy', 'firstName lastName username')
      .populate('approvalInformation.approvedBy', 'firstName lastName username');

    if (!payroll) {
      throw businessLogicErrors.RESOURCE_NOT_FOUND('Payslip');
    }

    res.status(200).json({
      status: 'success',
      data: { payslip: payroll }
    });
  })
);

/**
 * @route   POST /api/payroll/generate
 * @desc    Generate payroll for a specific period
 * @access  Private (Admin only)
 */
router.post('/generate',
  adminOnly,
  catchAsync(async (req, res) => {
    const { mechanicId, startDate, endDate, payPeriodType = 'Bi-Weekly' } = req.body;

    if (!startDate || !endDate) {
      throw new AppError('Start date and end date are required', 400);
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start >= end) {
      throw new AppError('End date must be after start date', 400);
    }

    // If mechanicId provided, generate for specific mechanic
    if (mechanicId) {
      const existingPayroll = await Payroll.findOne({
        mechanic: mechanicId,
        'payPeriod.startDate': start,
        'payPeriod.endDate': end
      });

      if (existingPayroll) {
        throw businessLogicErrors.DUPLICATE_RESOURCE('Payroll for this period');
      }

      const payroll = await Payroll.generatePayroll(mechanicId, start, end, req.user.id);
      await payroll.populate('mechanic', 'firstName lastName employeeId hourlyRate');

      return res.status(201).json({
        status: 'success',
        message: 'Payroll generated successfully',
        data: { payroll }
      });
    }

    // Generate payroll for all active mechanics
    const activeMechanics = await Mechanic.find({ status: 'Active' });
    const results = [];
    const errors = [];

    for (const mechanic of activeMechanics) {
      try {
        const existingPayroll = await Payroll.findOne({
          mechanic: mechanic._id,
          'payPeriod.startDate': start,
          'payPeriod.endDate': end
        });

        if (existingPayroll) {
          errors.push({
            mechanicId: mechanic._id,
            mechanicName: mechanic.fullName,
            error: 'Payroll already exists for this period'
          });
          continue;
        }

        const payroll = await Payroll.generatePayroll(mechanic._id, start, end, req.user.id);
        results.push({
          mechanicId: mechanic._id,
          mechanicName: mechanic.fullName,
          payrollId: payroll._id,
          grossPay: payroll.grossPay,
          netPay: payroll.netPay
        });
      } catch (error) {
        errors.push({
          mechanicId: mechanic._id,
          mechanicName: mechanic.fullName,
          error: error.message
        });
      }
    }

    res.status(201).json({
      status: 'success',
      message: `Payroll generated for ${results.length} mechanics`,
      data: {
        successful: results,
        errors: errors,
        summary: {
          totalProcessed: results.length,
          totalErrors: errors.length,
          totalGrossPay: results.reduce((sum, r) => sum + r.grossPay, 0),
          totalNetPay: results.reduce((sum, r) => sum + r.netPay, 0)
        }
      }
    });
  })
);

/**
 * @route   GET /api/payroll/:id
 * @desc    Get payroll record by ID
 * @access  Private (Admin or self)
 */
router.get('/:id',
  mechanicOrAdmin,
  validateObjectId(),
  catchAsync(async (req, res) => {
    const payroll = await Payroll.findById(req.params.id)
      .populate('mechanic', 'firstName lastName employeeId hourlyRate department')
      .populate('generatedBy', 'firstName lastName username')
      .populate('lastModifiedBy', 'firstName lastName username')
      .populate('approvalInformation.approvedBy', 'firstName lastName username')
      .populate({
        path: 'adjustments.appliedBy',
        select: 'firstName lastName username'
      });

    if (!payroll) {
      throw businessLogicErrors.RESOURCE_NOT_FOUND('Payroll record');
    }

    // Check if mechanic can access this payroll
    if (req.user.role === 'mechanic') {
      if (payroll.mechanic._id.toString() !== req.user.mechanicProfile.toString()) {
        throw businessLogicErrors.INSUFFICIENT_PERMISSIONS('You can only view your own payroll records');
      }
    }

    res.status(200).json({
      status: 'success',
      data: { payroll }
    });
  })
);

/**
 * @route   PUT /api/payroll/:id
 * @desc    Update payroll record
 * @access  Private (Admin only)
 */
router.put('/:id',
  adminOnly,
  validateObjectId(),
  catchAsync(async (req, res) => {
    const payroll = await Payroll.findByIdAndUpdate(
      req.params.id,
      { ...req.body, lastModifiedBy: req.user.id },
      { new: true, runValidators: true }
    ).populate('mechanic', 'firstName lastName employeeId');

    if (!payroll) {
      throw businessLogicErrors.RESOURCE_NOT_FOUND('Payroll record');
    }

    res.status(200).json({
      status: 'success',
      message: 'Payroll record updated successfully',
      data: { payroll }
    });
  })
);

/**
 * @route   PUT /api/payroll/:id/approve
 * @desc    Approve payroll record
 * @access  Private (Admin only)
 */
router.put('/:id/approve',
  adminOnly,
  validateObjectId(),
  catchAsync(async (req, res) => {
    const { notes = '' } = req.body;

    const payroll = await Payroll.findById(req.params.id);
    if (!payroll) {
      throw businessLogicErrors.RESOURCE_NOT_FOUND('Payroll record');
    }

    if (payroll.status !== 'Pending Approval' && payroll.status !== 'Draft') {
      throw businessLogicErrors.INVALID_OPERATION('Payroll can only be approved when status is Draft or Pending Approval');
    }

    await payroll.approve(req.user.id, notes);

    await payroll.populate([
      { path: 'mechanic', select: 'firstName lastName employeeId' },
      { path: 'approvalInformation.approvedBy', select: 'firstName lastName username' }
    ]);

    res.status(200).json({
      status: 'success',
      message: 'Payroll approved successfully',
      data: {
        payroll: {
          id: payroll._id,
          status: payroll.status,
          mechanic: payroll.mechanic,
          grossPay: payroll.grossPay,
          netPay: payroll.netPay,
          approvedBy: payroll.approvalInformation.approvedBy,
          approvedAt: payroll.approvalInformation.approvedAt
        }
      }
    });
  })
);

/**
 * @route   PUT /api/payroll/:id/pay
 * @desc    Mark payroll as paid
 * @access  Private (Admin only)
 */
router.put('/:id/pay',
  adminOnly,
  validateObjectId(),
  catchAsync(async (req, res) => {
    const { paymentMethod = 'Direct Deposit', transactionId } = req.body;

    const payroll = await Payroll.findById(req.params.id);
    if (!payroll) {
      throw businessLogicErrors.RESOURCE_NOT_FOUND('Payroll record');
    }

    if (payroll.status !== 'Approved') {
      throw businessLogicErrors.INVALID_OPERATION('Payroll must be approved before marking as paid');
    }

    await payroll.markAsPaid(paymentMethod, transactionId);
    await payroll.populate('mechanic', 'firstName lastName employeeId');

    res.status(200).json({
      status: 'success',
      message: 'Payroll marked as paid successfully',
      data: {
        payroll: {
          id: payroll._id,
          status: payroll.status,
          mechanic: payroll.mechanic,
          netPay: payroll.netPay,
          paymentMethod: payroll.paymentInformation.method,
          paidAt: payroll.paymentInformation.paidAt,
          transactionId: payroll.paymentInformation.transactionId
        }
      }
    });
  })
);

/**
 * @route   POST /api/payroll/:id/adjustments
 * @desc    Add adjustment to payroll
 * @access  Private (Admin only)
 */
router.post('/:id/adjustments',
  adminOnly,
  validateObjectId(),
  catchAsync(async (req, res) => {
    const { type, description, amount, reason } = req.body;

    if (!type || !description || amount === undefined || !reason) {
      throw new AppError('Type, description, amount, and reason are required', 400);
    }

    const validTypes = ['Correction', 'Retroactive Pay', 'Bonus Adjustment', 'Deduction Adjustment'];
    if (!validTypes.includes(type)) {
      throw new AppError(`Type must be one of: ${validTypes.join(', ')}`, 400);
    }

    const payroll = await Payroll.findById(req.params.id);
    if (!payroll) {
      throw businessLogicErrors.RESOURCE_NOT_FOUND('Payroll record');
    }

    if (payroll.status === 'Paid') {
      throw businessLogicErrors.INVALID_OPERATION('Cannot adjust paid payroll');
    }

    payroll.adjustments.push({
      type,
      description,
      amount: parseFloat(amount),
      appliedBy: req.user.id,
      reason
    });

    payroll.calculatePay();
    await payroll.save();

    await payroll.populate({
      path: 'adjustments.appliedBy',
      select: 'firstName lastName username'
    });

    const newAdjustment = payroll.adjustments[payroll.adjustments.length - 1];

    res.status(201).json({
      status: 'success',
      message: 'Adjustment added successfully',
      data: {
        adjustment: newAdjustment,
        updatedPayroll: {
          grossPay: payroll.grossPay,
          netPay: payroll.netPay,
          totalDeductions: payroll.deductions.total
        }
      }
    });
  })
);

/**
 * @route   DELETE /api/payroll/:id
 * @desc    Delete payroll record (only if not paid)
 * @access  Private (Admin only)
 */
router.delete('/:id',
  adminOnly,
  validateObjectId(),
  catchAsync(async (req, res) => {
    const payroll = await Payroll.findById(req.params.id);

    if (!payroll) {
      throw businessLogicErrors.RESOURCE_NOT_FOUND('Payroll record');
    }

    if (payroll.status === 'Paid') {
      throw businessLogicErrors.INVALID_OPERATION('Cannot delete paid payroll records');
    }

    await Payroll.findByIdAndDelete(req.params.id);

    res.status(200).json({
      status: 'success',
      message: 'Payroll record deleted successfully'
    });
  })
);

module.exports = router;
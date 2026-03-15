const { Attendance, Mechanic } = require('../models');

// @desc    Clock in
// @route   POST /api/attendance/clock-in
// @access  Private (Mechanic only)
const clockIn = async (req, res) => {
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

    // Check if already clocked in today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const existingAttendance = await Attendance.findOne({
      mechanicId: mechanic._id,
      date: {
        $gte: today,
        $lt: tomorrow
      }
    });

    if (existingAttendance && existingAttendance.clockOut === null) {
      return res.status(400).json({
        success: false,
        message: 'You are already clocked in'
      });
    }

    // Create new attendance record
    const attendance = await Attendance.create({
      mechanicId: mechanic._id,
      date: new Date(),
      clockIn: new Date(),
      status: 'present'
    });

    await attendance.populate('mechanicId', 'name');

    res.status(201).json({
      success: true,
      message: 'Clocked in successfully',
      data: { attendance }
    });

  } catch (error) {
    console.error('Clock in error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during clock in'
    });
  }
};

// @desc    Clock out
// @route   POST /api/attendance/clock-out
// @access  Private (Mechanic only)
const clockOut = async (req, res) => {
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

    // Find today's attendance record
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const attendance = await Attendance.findOne({
      mechanicId: mechanic._id,
      date: {
        $gte: today,
        $lt: tomorrow
      },
      clockOut: null
    });

    if (!attendance) {
      return res.status(400).json({
        success: false,
        message: 'No active clock-in record found for today'
      });
    }

    // Calculate hours worked
    const clockOutTime = new Date();
    const hoursWorked = (clockOutTime - attendance.clockIn) / (1000 * 60 * 60);

    // Update attendance record
    attendance.clockOut = clockOutTime;
    attendance.hoursWorked = Math.round(hoursWorked * 100) / 100; // Round to 2 decimal places
    await attendance.save();

    await attendance.populate('mechanicId', 'name');

    res.status(200).json({
      success: true,
      message: 'Clocked out successfully',
      data: { attendance }
    });

  } catch (error) {
    console.error('Clock out error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during clock out'
    });
  }
};

// @desc    Get attendance status (check if clocked in)
// @route   GET /api/attendance/status
// @access  Private (Mechanic only)
const getAttendanceStatus = async (req, res) => {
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

    // Find today's attendance record
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const attendance = await Attendance.findOne({
      mechanicId: mechanic._id,
      date: {
        $gte: today,
        $lt: tomorrow
      }
    });

    const isClocked = attendance && !attendance.clockOut;

    res.status(200).json({
      success: true,
      data: {
        isClockedIn: Boolean(isClocked),
        attendance: attendance || null,
        todaysHours: attendance?.hoursWorked || 0
      }
    });

  } catch (error) {
    console.error('Get attendance status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching attendance status'
    });
  }
};

// @desc    Get attendance history
// @route   GET /api/attendance/history
// @access  Private
const getAttendanceHistory = async (req, res) => {
  try {
    const { mechanicId, startDate, endDate, page = 1, limit = 10 } = req.query;
    const userId = req.user.id;

    let filter = {};

    // If user is mechanic, only show their own records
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

    // Date range filter
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Get attendance records
    const attendanceRecords = await Attendance.find(filter)
      .populate('mechanicId', 'name')
      .sort({ date: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Attendance.countDocuments(filter);

    // Calculate summary
    const totalHours = attendanceRecords.reduce((sum, record) => 
      sum + (record.hoursWorked || 0), 0
    );

    const totalDays = attendanceRecords.filter(record => record.hoursWorked > 0).length;

    res.status(200).json({
      success: true,
      data: {
        attendanceRecords,
        summary: {
          totalHours: Math.round(totalHours * 100) / 100,
          totalDays,
          averageHoursPerDay: totalDays > 0 ? Math.round((totalHours / totalDays) * 100) / 100 : 0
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
    console.error('Get attendance history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching attendance history'
    });
  }
};

// @desc    Get attendance report
// @route   GET /api/attendance/report
// @access  Private (Admin only)
const getAttendanceReport = async (req, res) => {
  try {
    const { startDate, endDate, mechanicId } = req.query;

    let filter = {};

    // Date range filter (default to current month if not provided)
    const now = new Date();
    const start = startDate ? new Date(startDate) : new Date(now.getFullYear(), now.getMonth(), 1);
    const end = endDate ? new Date(endDate) : new Date(now.getFullYear(), now.getMonth() + 1, 0);

    filter.date = { $gte: start, $lte: end };

    if (mechanicId) {
      filter.mechanicId = mechanicId;
    }

    // Get attendance records
    const attendanceRecords = await Attendance.find(filter)
      .populate('mechanicId', 'name hourlyRate')
      .sort({ date: -1 });

    // Group by mechanic
    const reportData = {};
    
    attendanceRecords.forEach(record => {
      const mechanicId = record.mechanicId._id.toString();
      
      if (!reportData[mechanicId]) {
        reportData[mechanicId] = {
          mechanic: {
            id: record.mechanicId._id,
            name: record.mechanicId.name,
            hourlyRate: record.mechanicId.hourlyRate
          },
          totalHours: 0,
          totalDays: 0,
          records: []
        };
      }

      reportData[mechanicId].totalHours += record.hoursWorked || 0;
      if (record.hoursWorked > 0) {
        reportData[mechanicId].totalDays += 1;
      }
      reportData[mechanicId].records.push(record);
    });

    // Convert to array and add calculations
    const report = Object.values(reportData).map(data => ({
      ...data,
      totalHours: Math.round(data.totalHours * 100) / 100,
      averageHoursPerDay: data.totalDays > 0 ? Math.round((data.totalHours / data.totalDays) * 100) / 100 : 0,
      estimatedPay: Math.round(data.totalHours * data.mechanic.hourlyRate * 100) / 100
    }));

    // Overall summary
    const totalHours = report.reduce((sum, item) => sum + item.totalHours, 0);
    const totalMechanics = report.length;

    res.status(200).json({
      success: true,
      data: {
        report,
        summary: {
          totalHours: Math.round(totalHours * 100) / 100,
          totalMechanics,
          averageHoursPerMechanic: totalMechanics > 0 ? Math.round((totalHours / totalMechanics) * 100) / 100 : 0,
          period: {
            start: start.toISOString().split('T')[0],
            end: end.toISOString().split('T')[0]
          }
        }
      }
    });

  } catch (error) {
    console.error('Get attendance report error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while generating attendance report'
    });
  }
};

// @desc    Mark attendance manually (Admin only)
// @route   POST /api/attendance/manual
// @access  Private (Admin only)
const markAttendanceManually = async (req, res) => {
  try {
    const { mechanicId, date, clockIn, clockOut, status, hoursWorked } = req.body;

    // Check if attendance already exists for this date
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const existingAttendance = await Attendance.findOne({
      mechanicId,
      date: {
        $gte: targetDate,
        $lt: nextDay
      }
    });

    if (existingAttendance) {
      return res.status(400).json({
        success: false,
        message: 'Attendance record already exists for this date'
      });
    }

    // Calculate hours if not provided
    let calculatedHours = hoursWorked;
    if (!calculatedHours && clockIn && clockOut) {
      const clockInTime = new Date(clockIn);
      const clockOutTime = new Date(clockOut);
      calculatedHours = (clockOutTime - clockInTime) / (1000 * 60 * 60);
      calculatedHours = Math.round(calculatedHours * 100) / 100;
    }

    // Create attendance record
    const attendance = await Attendance.create({
      mechanicId,
      date: targetDate,
      clockIn: clockIn ? new Date(clockIn) : null,
      clockOut: clockOut ? new Date(clockOut) : null,
      hoursWorked: calculatedHours || 0,
      status: status || 'present'
    });

    await attendance.populate('mechanicId', 'name');

    res.status(201).json({
      success: true,
      message: 'Attendance marked successfully',
      data: { attendance }
    });

  } catch (error) {
    console.error('Mark attendance manually error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while marking attendance'
    });
  }
};

module.exports = {
  clockIn,
  clockOut,
  getAttendanceStatus,
  getAttendanceHistory,
  getAttendanceReport,
  markAttendanceManually
};
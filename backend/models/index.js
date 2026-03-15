// Model exports for MechTrack application
// This file provides centralized access to all database models

const User = require('./User');
const Mechanic = require('./Mechanic');
const Attendance = require('./Attendance');
const Job = require('./Job');
const Payroll = require('./Payroll');
const Performance = require('./Performance');

module.exports = {
  User,
  Mechanic,
  Attendance,
  Job,
  Payroll,
  Performance
};
import api from './api';

export const reportService = {
  // Get admin dashboard data
  getAdminDashboard: async () => {
    try {
      const response = await api.get('/reports/dashboard/admin');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get mechanic dashboard data
  getMechanicDashboard: async () => {
    try {
      const response = await api.get('/reports/dashboard/mechanic');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Generate attendance report
  generateAttendanceReport: async (params = {}) => {
    try {
      const response = await api.get('/reports/attendance', { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Generate job report
  generateJobReport: async (params = {}) => {
    try {
      const response = await api.get('/reports/jobs', { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Generate payroll report
  generatePayrollReport: async (params = {}) => {
    try {
      const response = await api.get('/reports/payroll', { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Generate performance report
  generatePerformanceReport: async (params = {}) => {
    try {
      const response = await api.get('/reports/performance', { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};
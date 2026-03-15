import api from './api';

export const attendanceService = {
  // Clock in
  clockIn: async () => {
    try {
      const response = await api.post('/attendance/clock-in');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Clock out
  clockOut: async () => {
    try {
      const response = await api.post('/attendance/clock-out');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get attendance status
  getStatus: async () => {
    try {
      const response = await api.get('/attendance/status');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get attendance history
  getHistory: async (params = {}) => {
    try {
      const response = await api.get('/attendance/history', { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get attendance report (admin only)
  getReport: async (params = {}) => {
    try {
      const response = await api.get('/attendance/report', { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Mark attendance manually (admin only)
  markManually: async (attendanceData) => {
    try {
      const response = await api.post('/attendance/manual', attendanceData);
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};
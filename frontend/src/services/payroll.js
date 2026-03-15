import api from './api';

export const payrollService = {
  // Generate payroll
  generate: async (payrollData) => {
    try {
      const response = await api.post('/payroll/generate', payrollData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get payroll records
  getRecords: async (params = {}) => {
    try {
      const response = await api.get('/payroll', { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get single payroll record
  getRecord: async (id) => {
    try {
      const response = await api.get(`/payroll/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Update payroll record
  updateRecord: async (id, data) => {
    try {
      const response = await api.put(`/payroll/${id}`, data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Delete payroll record
  deleteRecord: async (id) => {
    try {
      const response = await api.delete(`/payroll/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get payroll statistics
  getStats: async (params = {}) => {
    try {
      const response = await api.get('/payroll/stats', { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get payslip
  getPayslip: async (mechanicId, month, year) => {
    try {
      const response = await api.get(`/payroll/payslip/${mechanicId}/${month}/${year}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};
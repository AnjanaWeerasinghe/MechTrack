import api from './api';

export const jobService = {
  // Get all jobs
  getAll: async (params = {}) => {
    try {
      const response = await api.get('/jobs', { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get single job
  getById: async (id) => {
    try {
      const response = await api.get(`/jobs/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Create new job
  create: async (jobData) => {
    try {
      const response = await api.post('/jobs', jobData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Update job
  update: async (id, jobData) => {
    try {
      const response = await api.put(`/jobs/${id}`, jobData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Delete job
  delete: async (id) => {
    try {
      const response = await api.delete(`/jobs/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Assign job to mechanic
  assign: async (id, mechanicId) => {
    try {
      const response = await api.put(`/jobs/${id}/assign`, { mechanicId });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get job statistics
  getStats: async (params = {}) => {
    try {
      const response = await api.get('/jobs/stats', { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};
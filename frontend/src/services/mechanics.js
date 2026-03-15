import api from './api';

export const mechanicService = {
  // Get all mechanics
  getAll: async (params = {}) => {
    try {
      const response = await api.get('/mechanics', { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get single mechanic
  getById: async (id) => {
    try {
      const response = await api.get(`/mechanics/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Create new mechanic
  create: async (mechanicData) => {
    try {
      const response = await api.post('/mechanics', mechanicData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Update mechanic
  update: async (id, mechanicData) => {
    try {
      const response = await api.put(`/mechanics/${id}`, mechanicData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Deactivate mechanic
  deactivate: async (id) => {
    try {
      const response = await api.delete(`/mechanics/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get mechanics by skill
  getBySkill: async (skill) => {
    try {
      const response = await api.get(`/mechanics/skills/${skill}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get mechanic statistics
  getStats: async (id) => {
    try {
      const response = await api.get(`/mechanics/${id}/stats`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};
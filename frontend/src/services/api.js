import axios from 'axios';
import Cookies from 'js-cookie';
import toast from 'react-hot-toast';

// Create axios instance
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = Cookies.get('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const message = error.response?.data?.message || 'An error occurred';
    
    // Handle different error status codes
    switch (error.response?.status) {
      case 401:
        // Unauthorized - token expired or invalid
        Cookies.remove('token');
        toast.error('Session expired. Please login again.');
        // Redirect to login if not already there
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
        break;
      
      case 403:
        // Forbidden - insufficient permissions
        toast.error('Access denied. Insufficient permissions.');
        break;
      
      case 404:
        // Not found
        toast.error('Resource not found');
        break;
      
      case 422:
        // Validation error
        if (error.response.data.errors) {
          error.response.data.errors.forEach(err => toast.error(err));
        } else {
          toast.error(message);
        }
        break;
      
      case 429:
        // Too many requests
        toast.error('Too many requests. Please try again later.');
        break;
      
      case 500:
        // Server error
        toast.error('Server error. Please try again later.');
        break;
      
      default:
        // Other errors
        if (error.code === 'ECONNABORTED') {
          toast.error('Request timeout. Please check your connection.');
        } else if (error.message === 'Network Error') {
          toast.error('Network error. Please check your connection.');
        } else {
          toast.error(message);
        }
    }

    return Promise.reject(error);
  }
);

// API helper functions
export const apiHelpers = {
  // Handle file uploads
  uploadFile: async (endpoint, file, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);

    return api.post(endpoint, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress) {
          const progress = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(progress);
        }
      },
    });
  },

  // Download files
  downloadFile: async (endpoint, filename) => {
    try {
      const response = await api.get(endpoint, {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Build query string from params
  buildQueryString: (params) => {
    const searchParams = new URLSearchParams();
    
    Object.keys(params).forEach(key => {
      const value = params[key];
      if (value !== null && value !== undefined && value !== '') {
        if (Array.isArray(value)) {
          value.forEach(item => searchParams.append(key, item));
        } else {
          searchParams.append(key, value);
        }
      }
    });

    return searchParams.toString();
  },

  // Generic CRUD operations
  get: (endpoint, params = {}) => {
    const queryString = apiHelpers.buildQueryString(params);
    const url = queryString ? `${endpoint}?${queryString}` : endpoint;
    return api.get(url);
  },

  post: (endpoint, data) => api.post(endpoint, data),
  put: (endpoint, data) => api.put(endpoint, data),
  patch: (endpoint, data) => api.patch(endpoint, data),
  delete: (endpoint) => api.delete(endpoint),
};

export default api;
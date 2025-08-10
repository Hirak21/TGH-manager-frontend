import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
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
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  getMe: () => api.get('/auth/me'),
  setupAdmin: (userData) => api.post('/auth/setup', userData),
};

// Bookings API
export const bookingsAPI = {
  create: (bookingData) => api.post('/bookings', bookingData),
  getAll: (params) => api.get('/bookings', { params }),
  getById: (id) => api.get(`/bookings/${id}`),
  update: (id, data) => api.put(`/bookings/${id}`, data),
  delete: (id) => api.delete(`/bookings/${id}`),
  checkIn: (id, data) => api.put(`/bookings/${id}/checkin`, data),
  checkOut: (id, data) => api.put(`/bookings/${id}/checkout`, data),
  sendCheckInLink: (id) => api.post(`/bookings/${id}/send-checkin-link`),
  generateLink: () => api.get('/bookings/generate-link'),
};

// Services API
export const servicesAPI = {
  create: (serviceData) => api.post('/services', serviceData),
  getAll: (params) => api.get('/services', { params }),
  getById: (id) => api.get(`/services/${id}`),
  update: (id, data) => api.put(`/services/${id}`, data),
  delete: (id) => api.delete(`/services/${id}`),
};

// Chat API
export const chatAPI = {
  query: (data) => api.post('/chat/query', data),
  clearConversation: (id) => api.delete(`/chat/conversation/${id}`),
};

// Reports API
export const reportsAPI = {
  getMonthlyReport: (params) => api.get('/reports/monthly', { 
    params,
    responseType: 'blob' // For file download
  }),
  getSummary: (params) => api.get('/reports/summary', { params }),
};

export default api;


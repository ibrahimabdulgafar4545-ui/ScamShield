import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  loginWithGoogle: (data) => api.post('/auth/google', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
  get2FAStatus: () => api.get('/auth/2fa/status'),
  setup2FA: () => api.post('/auth/2fa/setup'),
  verify2FA: (data) => api.post('/auth/2fa/verify', data),
  disable2FA: (data) => api.post('/auth/2fa/disable', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  verifyEmail: (data) => api.post('/auth/verify-email', data),
  resendVerification: (data) => api.post('/auth/resend-verification', data),
  getNotifications: (params) => api.get('/notifications', { params }),
  markNotificationRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllNotificationsRead: () => api.patch('/notifications/read-all'),
  clearNotifications: () => api.delete('/notifications'),
  subscribePush: (subscription) => api.post('/notifications/push/subscribe', { subscription }),
  unsubscribePush: () => api.delete('/notifications/push/subscribe'),
  sendTestPush: () => api.post('/notifications/push/test'),
};

export const generalAPI = {
  submitContact: (data) => api.post('/contact', data),
  getDashboardStats: () => api.get('/dashboard/stats'),
  getMapReports: () => api.get('/reports/map'),
  phoneLocationLookup: (data) => api.post('/reports/phone-lookup', data),
  submitPhoneReport: (data) => api.post('/reports/phone', data),
};


export const investigationAPI = {
  create: (data) => api.post('/investigations', data),
  getAll: (params) => api.get('/investigations', { params }),
  getById: (id) => api.get(`/investigations/${id}`),
  update: (id, data) => api.put(`/investigations/${id}`, data),
  delete: (id) => api.delete(`/investigations/${id}`),
  addEvidence: (id, data) => api.post(`/investigations/${id}/evidence`, data),
  removeEvidence: (id, evidenceId) => api.delete(`/investigations/${id}/evidence/${evidenceId}`),
  analyze: (id) => api.post(`/investigations/${id}/analyze`),
  escalate: (id) => api.post(`/investigations/${id}/escalate`),
  getGraph: (id) => api.get(`/investigations/${id}/graph`),
  validatePhone: (data) => api.post('/investigations/phone', data),
  investigateUrl: (data) => api.post('/investigations/url', data),
  investigateEmail: (data) => api.post('/investigations/email', data),
  investigateText: (data) => api.post('/investigations/text', data),
};

export default api;

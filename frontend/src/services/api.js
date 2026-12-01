import axios from 'axios';
import { Capacitor } from '@capacitor/core';

let tokenGetter = null;

export const setTokenGetter = (fn) => {
  tokenGetter = fn;
};

const resolvedBaseURL = Capacitor.isNativePlatform()
  ? 'https://baxthifududeye.online/api'
  : (import.meta.env.VITE_API_URL || '/api');

const api = axios.create({
  baseURL: resolvedBaseURL,
  timeout: 60000,
  withCredentials: true, // Enables automatic cookie transmission
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to attach Clerk bearer token to all outgoing API calls
api.interceptors.request.use(
  async (config) => {
    let token = null;
    if (tokenGetter && typeof tokenGetter === 'function') {
      try {
        token = await tokenGetter();
      } catch (err) {
        // Continue request even if token retrieval fails
        console.warn('Could not retrieve Clerk token for request:', err.message);
      }
    }

    if (!token) {
      try {
        token = localStorage.getItem('baxthi_native_token');
      } catch (_) {}
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);


// Response interceptor for consistent error unwrapping
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Standardize error message extraction
    const customMessage = error.response?.data?.message;
    if (customMessage) {
      error.friendlyMessage = customMessage;
    }
    return Promise.reject(error);
  }
);

export default api;

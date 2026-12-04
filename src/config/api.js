// API Configuration
// Reads VITE_API_URL from .env when defined; falls back to local/production defaults.

const envApiUrl = typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL;
const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

// IMPORTANT: Update this with your deployed backend URL after deploying the server
const PRODUCTION_API_URL = envApiUrl || 'https://atspeaksplease.vercel.app'; // ⚠️ This should be your BACKEND URL, not frontend URL
const DEVELOPMENT_API_URL = envApiUrl || 'http://localhost:5000';

const API_URL = (envApiUrl || (isDevelopment ? DEVELOPMENT_API_URL : PRODUCTION_API_URL)).replace(/\/+$/, '');

console.log('🔗 API URL configured as:', API_URL);
console.log('🌍 Environment:', isDevelopment ? 'Development' : 'Production');

export const getApiUrl = () => {
  return API_URL;
};

export default API_URL;

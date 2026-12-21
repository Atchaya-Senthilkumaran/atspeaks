// API Configuration
// Reads VITE_API_URL from .env when defined; protects production builds from accidental localhost URLs.

const envApiUrl =
  typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL.trim().replace(/\/+$/, '')
    : '';

const isDevelopment =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const isEnvLocalhost = envApiUrl ? /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(envApiUrl) : false;

// Production backend URL on Vercel
const PRODUCTION_API_URL =
  envApiUrl && !isEnvLocalhost ? envApiUrl : 'https://atspeaksplease.vercel.app';
const DEVELOPMENT_API_URL = envApiUrl || 'http://localhost:5000';

const API_URL = isDevelopment ? DEVELOPMENT_API_URL : PRODUCTION_API_URL;

export const getApiUrl = () => {
  return API_URL;
};

export default API_URL;

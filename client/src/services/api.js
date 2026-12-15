/**
 * Axios API client.
 * Uses HTTP-only cookies (withCredentials: true) + in-memory CSRF token.
 */
import axios from 'axios';

let csrfToken = '';
let unauthorizedHandler = null;

export function setCsrfToken(token) {
  csrfToken = token || '';
}

export function clearCsrfToken() {
  csrfToken = '';
}

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = typeof fn === 'function' ? fn : null;
}

const MUTATING_METHODS = new Set(['post', 'put', 'patch', 'delete']);

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Attach CSRF token on state-changing requests
api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase();
  if (MUTATING_METHODS.has(method) && csrfToken) {
    config.headers['X-CSRF-Token'] = csrfToken;
  }
  return config;
});

// Handle expired/revoked sessions globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthProbe =
      url.includes('/auth/login') ||
      url.includes('/auth/me') ||
      url.includes('/auth/session');

    if (status === 401 && !isAuthProbe && unauthorizedHandler) {
      clearCsrfToken();
      unauthorizedHandler(error.response?.data?.error || 'Session expired. Please sign in again.');
    }
    return Promise.reject(error);
  }
);

export default api;

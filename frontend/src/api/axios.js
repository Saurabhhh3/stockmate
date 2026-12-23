import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

/**
 * Extracts a clean, user-friendly message from an Axios/Spring Boot ApiError response.
 */
export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  const data = error.response?.data;
  if (data) {
    if (typeof data.message === 'string' && data.message.trim()) {
      return data.message;
    }
    if (data.fieldErrors && typeof data.fieldErrors === 'object') {
      const messages = Object.values(data.fieldErrors).filter(Boolean);
      if (messages.length > 0) {
        return messages.join('; ');
      }
    }
    if (typeof data.error === 'string' && data.error.trim()) {
      return data.error;
    }
  }
  if (error.code === 'ERR_NETWORK') {
    return 'Cannot reach the StockMate API server. Make sure the backend is running on http://localhost:8080.';
  }
  return error.message || fallback;
}

export default api;

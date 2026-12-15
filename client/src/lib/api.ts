import axios from 'axios';

const envUrl = import.meta.env.VITE_API_URL;
function defaultApi() {
  if (typeof window === 'undefined') return '/api';
  // if running on vite dev port, talk to backend port directly
  if (window.location.port === '5173') return `${window.location.protocol}//${window.location.hostname}:5001/api`;
  // same-origin (production / single-server deploy / tunnel)
  return '/api';
}
const API_URL = envUrl || defaultApi();

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    if (config.headers) {
      delete (config.headers as any)['Content-Type'];
      delete (config.headers as any)['content-type'];
    }
  } else {
    config.headers = config.headers || {};
    (config.headers as any)['Content-Type'] = (config.headers as any)['Content-Type'] || 'application/json';
  }
  return config;
});

export function getErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.message || err.message || 'Something went wrong';
  }
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

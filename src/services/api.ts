import axios, { AxiosError } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { APP_CONFIG } from '../constants/config';
import { getSecureItem, deleteSecureItem } from './secureStorage';

export const TOKEN_KEY = '@ammaji_token';
export const USER_KEY = '@ammaji_user';

let onUnauthorizedCallback: ((reason: string) => void) | null = null;

export function setUnauthorizedHandler(cb: (reason: string) => void) {
  onUnauthorizedCallback = cb;
}

const api = axios.create({
  baseURL: APP_CONFIG.apiUrl.replace(/\/+$/, ''),
  timeout: 18000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async (config) => {
    const token = await getSecureItem(TOKEN_KEY);
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ detail?: unknown; message?: string }>) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/logout') ||
      url.includes('/auth/forgot-password') ||
      url.includes('/auth/reset-password');

    if (status === 401 && !isAuthEndpoint) {
      const token = await getSecureItem(TOKEN_KEY);
      if (token && !token.startsWith('demo-')) {
        await deleteSecureItem(TOKEN_KEY);
        await AsyncStorage.removeItem(USER_KEY);
        if (onUnauthorizedCallback) {
          const rawDetail = error.response?.data?.detail;
          const reason =
            typeof rawDetail === 'string' && rawDetail.trim()
              ? rawDetail.trim()
              : 'Your session expired or was signed out from another device.';
          onUnauthorizedCallback(reason);
        }
      }
    }
    return Promise.reject(error);
  }
);

export function extractApiError(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (typeof data === 'string' && data.trim()) return data.trim();
    if (data && typeof data === 'object') {
      const obj = data as { detail?: unknown; message?: string };
      if (typeof obj.detail === 'string' && obj.detail.trim()) return obj.detail.trim();
      // Handle FastAPI Pydantic 422 validation error arrays
      if (Array.isArray(obj.detail) && obj.detail.length > 0) {
        const first = obj.detail[0] as { msg?: string; loc?: Array<string | number> };
        if (first?.msg) {
          const field = Array.isArray(first.loc) ? first.loc[first.loc.length - 1] : null;
          return field ? `${String(field)}: ${first.msg}` : first.msg;
        }
      }
      if (typeof obj.message === 'string' && obj.message.trim()) return obj.message.trim();
    }
    if (error.code === 'ECONNABORTED') {
      return 'Server took too long to respond. Please try again in a moment.';
    }
    if (!error.response) {
      return 'Unable to reach Ammaji Fashions server. Please check your internet connection.';
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export const prewarmBackend = async (): Promise<boolean> => {
  try {
    await api.get('/ping', { timeout: 9000 });
    return true;
  } catch {
    return false;
  }
};

export default api;

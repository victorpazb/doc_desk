import axios, { type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/stores/auth.store';

export const http = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL ?? 'http://localhost:3000'}/api/v1`,
  timeout: 15_000,
});

http.interceptors.request.use((config) => {
  const auth = useAuthStore();
  if (auth.accessToken) {
    config.headers.Authorization = `Bearer ${auth.accessToken}`;
  }
  return config;
});

let refreshing: Promise<void> | null = null;

http.interceptors.response.use(
  (r) => r,
  async (error) => {
    const auth = useAuthStore();
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !original._retry && auth.refreshToken) {
      original._retry = true;
      refreshing ??= auth.refresh().finally(() => (refreshing = null));
      try {
        await refreshing;
        original.headers.Authorization = `Bearer ${auth.accessToken}`;
        return http(original);
      } catch {
        auth.logout();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

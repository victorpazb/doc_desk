import { http } from './http';
import type { AuthResponse, LoginInput } from '@doc-desk/shared';

export const authService = {
  login: (data: LoginInput) => http.post<AuthResponse>('/auth/login', data).then((r) => r.data),
  refresh: (refreshToken: string) =>
    http.post<AuthResponse>('/auth/refresh', { refreshToken }).then((r) => r.data),
  logout: (refreshToken: string) => http.post('/auth/logout', { refreshToken }),
};

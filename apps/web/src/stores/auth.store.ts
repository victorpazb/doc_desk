import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { authService } from '@/services/auth.service';
import type { AuthResponse, LoginInput } from '@doc-desk/shared';

const ACCESS_KEY = 'doc-desk:access';
const REFRESH_KEY = 'doc-desk:refresh';
const USER_KEY = 'doc-desk:user';

export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref<string | null>(localStorage.getItem(ACCESS_KEY));
  const refreshToken = ref<string | null>(localStorage.getItem(REFRESH_KEY));
  const user = ref<AuthResponse['user'] | null>(
    JSON.parse(localStorage.getItem(USER_KEY) ?? 'null')
  );

  const isAuthenticated = computed(() => Boolean(accessToken.value));

  function setSession(data: AuthResponse) {
    accessToken.value = data.accessToken;
    refreshToken.value = data.refreshToken;
    user.value = data.user;
    localStorage.setItem(ACCESS_KEY, data.accessToken);
    localStorage.setItem(REFRESH_KEY, data.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  }

  async function login(credentials: LoginInput) {
    const data = await authService.login(credentials);
    setSession(data);
  }

  async function refresh() {
    if (!refreshToken.value) throw new Error('No refresh token');
    const data = await authService.refresh(refreshToken.value);
    accessToken.value = data.accessToken;
    refreshToken.value = data.refreshToken;
    localStorage.setItem(ACCESS_KEY, data.accessToken);
    localStorage.setItem(REFRESH_KEY, data.refreshToken);
  }

  async function logout() {
    if (refreshToken.value) {
      await authService.logout(refreshToken.value).catch(() => null);
    }
    accessToken.value = null;
    refreshToken.value = null;
    user.value = null;
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  }

  return { accessToken, refreshToken, user, isAuthenticated, login, refresh, logout };
});

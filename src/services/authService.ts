import type {
  AuthResponse,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  ResetPasswordRequest,
} from '@/types/auth';
import type { ApiResponse } from '@/types/common';
import type { User } from '@/types/user';
import { ENDPOINTS, STORAGE_KEYS } from './apiConfig';
import { httpClient, unwrapApiResponse } from './httpClient';

export const authService = {
  async login(payload: LoginRequest): Promise<AuthResponse> {
    const response = await httpClient.post<ApiResponse<AuthResponse>>(ENDPOINTS.AUTH.LOGIN, payload);
    const data = unwrapApiResponse(response);
    persistSession(data);
    return data;
  },

  async getCurrentUser(): Promise<User> {
    const response = await httpClient.get<ApiResponse<User>>(ENDPOINTS.AUTH.ME);
    const user = unwrapApiResponse(response);
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    return user;
  },

  async logout(): Promise<void> {
    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    if (refreshToken) {
      try {
        await httpClient.post(ENDPOINTS.AUTH.LOGOUT, { refreshToken, allSessions: false });
      } catch {
        // Proceed with local token cleanup even if backend session already expired
      }
    }
    clearSession();
  },

  async changePassword(payload: ChangePasswordRequest): Promise<void> {
    await httpClient.post(ENDPOINTS.AUTH.CHANGE_PASSWORD, payload);
  },

  async forgotPassword(payload: ForgotPasswordRequest): Promise<void> {
    await httpClient.post(ENDPOINTS.AUTH.FORGOT_PASSWORD, payload);
  },

  async resetPassword(payload: ResetPasswordRequest): Promise<void> {
    await httpClient.post(ENDPOINTS.AUTH.RESET_PASSWORD, payload);
    // Backend revokes all refresh tokens after a reset; drop any stale local session.
    clearSession();
  },
};

export function persistSession(auth: AuthResponse): void {
  localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, auth.accessToken);
  localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, auth.refreshToken);
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(auth.user));
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
}

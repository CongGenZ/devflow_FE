import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { ApiResponse, ErrorResponse } from '@/types/common';
import type { AuthResponse } from '@/types/auth';
import { API_CONFIG, ENDPOINTS, STORAGE_KEYS } from './apiConfig';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly errorCode: string;
  public readonly fieldErrors?: Array<{ field: string; message: string }>;

  constructor(
    message: string,
    status = 500,
    errorCode = 'INTERNAL_ERROR',
    fieldErrors?: Array<{ field: string; message: string }>,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.errorCode = errorCode;
    this.fieldErrors = fieldErrors;
  }
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const httpClient = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let refreshWaiters: Array<(token: string | null) => void> = [];

function notifyRefreshWaiters(token: string | null): void {
  refreshWaiters.forEach((resolve) => resolve(token));
  refreshWaiters = [];
}

httpClient.interceptors.request.use((config) => {
  const accessToken = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
  if (accessToken && config.headers) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ErrorResponse>) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes(ENDPOINTS.AUTH.LOGIN) &&
      !originalRequest.url?.includes(ENDPOINTS.AUTH.REFRESH)
    ) {
      const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
      if (!refreshToken) {
        return Promise.reject(normalizeAxiosError(error));
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshWaiters.push((newToken) => {
            if (!newToken) {
              reject(normalizeAxiosError(error));
              return;
            }
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
            }
            resolve(httpClient(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshRes = await axios.post<ApiResponse<AuthResponse>>(
          `${API_CONFIG.BASE_URL}${ENDPOINTS.AUTH.REFRESH}`,
          { refreshToken },
          { headers: { 'Content-Type': 'application/json' } },
        );
        const tokens = refreshRes.data.data;
        localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken);
        localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, tokens.refreshToken);
        notifyRefreshWaiters(tokens.accessToken);
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${tokens.accessToken}`;
        }
        return httpClient(originalRequest);
      } catch {
        notifyRefreshWaiters(null);
        localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
        return Promise.reject(normalizeAxiosError(error));
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(normalizeAxiosError(error));
  },
);

export function normalizeAxiosError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }
  if (axios.isAxiosError<ErrorResponse>(error)) {
    const payload = error.response?.data;
    if (payload && typeof payload.message === 'string') {
      return new ApiClientError(
        payload.message,
        payload.status ?? error.response?.status ?? 500,
        payload.errorCode ?? 'API_ERROR',
        payload.errors,
      );
    }
    if (error.code === 'ECONNABORTED') {
      return new ApiClientError('Yêu cầu hết thời gian chờ khi kết nối tới máy chủ.', 408, 'TIMEOUT');
    }
    if (!error.response) {
      return new ApiClientError(
        'Không thể kết nối tới máy chủ DevFlow API. Hãy kiểm tra Spring Boot đang chạy.',
        503,
        'NETWORK_ERROR',
      );
    }
    return new ApiClientError(error.message, error.response.status, 'HTTP_ERROR');
  }
  if (error instanceof Error) {
    return new ApiClientError(error.message);
  }
  return new ApiClientError('Đã xảy ra lỗi không mong muốn');
}

export function unwrapApiResponse<T>(response: { data: ApiResponse<T> }): T {
  return response.data.data;
}


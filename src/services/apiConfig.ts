const STORAGE_KEYS = {
  ACCESS_TOKEN: 'devflow_access_token',
  REFRESH_TOKEN: 'devflow_refresh_token',
  CURRENT_USER: 'devflow_current_user',
  SIDEBAR_COLLAPSED: 'devflow_sidebar_collapsed',
  WORKSPACE_ID: 'devflow_active_workspace_id',
} as const;

export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
  TIMEOUT_MS: 15000,
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,
} as const;

export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
    CHANGE_PASSWORD: '/auth/change-password',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
  },
  USERS: {
    ROOT: '/users',
    BY_ID: (id: string) => `/users/${id}`,
    STATUS: (id: string) => `/users/${id}/status`,
    ROLE: (id: string) => `/users/${id}/role`,
    AVATAR: (id: string) => `/users/${id}/avatar`,
  },
  ORGANIZATIONS: {
    ROOT: '/organizations',
    BY_ID: (id: string) => `/organizations/${id}`,
    MEMBERS: (id: string) => `/organizations/${id}/members`,
    MEMBER_BY_USER: (id: string, userId: string) => `/organizations/${id}/members/${userId}`,
    TEAMS: (id: string) => `/organizations/${id}/teams`,
  },
  TEAMS: {
    BY_ID: (id: string) => `/teams/${id}`,
    MEMBERS: (id: string) => `/teams/${id}/members`,
    MEMBER_BY_USER: (id: string, userId: string) => `/teams/${id}/members/${userId}`,
  },
} as const;

export { STORAGE_KEYS };


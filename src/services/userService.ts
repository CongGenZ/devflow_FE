import type { ApiResponse, PageResponse } from '@/types/common';
import type {
  CreateUserInput,
  UpdateUserProfileInput,
  UpdateUserStatusInput,
  User,
  UserRole,
  UserStatus,
} from '@/types/user';
import { ENDPOINTS } from './apiConfig';
import { httpClient, unwrapApiResponse } from './httpClient';
import { omitBlank } from './serviceUtils';

export interface SearchUsersParams {
  keyword?: string;
  status?: UserStatus | 'ALL';
  role?: UserRole | 'ALL';
  page?: number;
  size?: number;
  sortField?: keyof User;
  sortDirection?: 'asc' | 'desc';
}

export const userService = {
  async searchUsers(params: SearchUsersParams = {}): Promise<PageResponse<User>> {
    const {
      keyword = '',
      status = 'ALL',
      role = 'ALL',
      page = 0,
      size = 8,
      sortField = 'createdAt',
      sortDirection = 'desc',
    } = params;

    const response = await httpClient.get<ApiResponse<PageResponse<User>>>(ENDPOINTS.USERS.ROOT, {
      params: {
        keyword: keyword.trim() || undefined,
        status: status === 'ALL' ? undefined : status,
        role: role === 'ALL' ? undefined : role,
        page,
        size,
        sort: `${String(sortField)},${sortDirection}`,
      },
    });
    return unwrapApiResponse(response);
  },

  async createUser(input: CreateUserInput): Promise<User> {
    const response = await httpClient.post<ApiResponse<User>>(ENDPOINTS.USERS.ROOT, omitBlank(input));
    return unwrapApiResponse(response);
  },

  async updateUserProfile(id: string, input: UpdateUserProfileInput): Promise<User> {
    const response = await httpClient.patch<ApiResponse<User>>(ENDPOINTS.USERS.BY_ID(id), input);
    return unwrapApiResponse(response);
  },

  async uploadAvatar(id: string, file: File): Promise<User> {
    const formData = new FormData();
    formData.append('file', file);
    // Override the client's JSON default, otherwise axios serialises the FormData to JSON.
    const response = await httpClient.post<ApiResponse<User>>(ENDPOINTS.USERS.AVATAR(id), formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrapApiResponse(response);
  },

  async updateUserStatus(id: string, input: UpdateUserStatusInput): Promise<User> {
    const response = await httpClient.patch<ApiResponse<User>>(ENDPOINTS.USERS.STATUS(id), input);
    return unwrapApiResponse(response);
  },

  async updateUserRole(id: string, role: UserRole): Promise<User> {
    const response = await httpClient.patch<ApiResponse<User>>(ENDPOINTS.USERS.ROLE(id), { role });
    return unwrapApiResponse(response);
  },

  async deleteUser(id: string): Promise<void> {
    await httpClient.delete(ENDPOINTS.USERS.BY_ID(id));
  },
};

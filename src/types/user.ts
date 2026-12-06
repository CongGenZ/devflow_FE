export type UserRole =
  | 'ADMIN'
  | 'PM'
  | 'PO'
  | 'BA'
  | 'LEADER'
  | 'DEVELOPER'
  | 'QA'
  | 'UAT';

export type UserStatus =
  | 'ACTIVE'
  | 'INACTIVE'
  | 'SUSPENDED'
  | 'PENDING_VERIFICATION';

export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  phoneNumber: string | null;
  role: UserRole;
  status: UserStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserInput {
  username: string;
  email: string;
  password: string;
  fullName: string;
  phoneNumber?: string;
  avatarUrl?: string;
  role: UserRole;
  status: UserStatus;
}

export interface UpdateUserProfileInput {
  fullName: string;
  phoneNumber?: string;
  avatarUrl?: string;
  role?: UserRole;
}

export interface UpdateUserStatusInput {
  status: UserStatus;
}


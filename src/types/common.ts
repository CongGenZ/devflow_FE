export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface FieldViolation {
  field: string;
  message: string;
}

export interface ErrorResponse {
  success: false;
  status: number;
  error: string;
  errorCode: string;
  message: string;
  path: string;
  errors?: FieldViolation[];
  timestamp: string;
}

export type SortDirection = 'asc' | 'desc';

export interface SortState {
  field: string;
  direction: SortDirection;
}

export interface PageQueryParams {
  page?: number;
  size?: number;
  sort?: string;
  keyword?: string;
}

export type ActivityType =
  | 'USER_CREATED'
  | 'MEMBER_JOINED_ORG'
  | 'TEAM_CREATED'
  | 'ROLE_UPDATED'
  | 'PERMISSION_CHANGED';

export interface ActivityItem {
  id: string;
  type: ActivityType;
  actorName: string;
  actorAvatarUrl?: string | null;
  actorRole: string;
  description: string;
  targetName: string;
  organizationId?: string;
  organizationName?: string;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  category: 'security' | 'organization' | 'team' | 'user';
  read: boolean;
  createdAt: string;
  targetRoute?: string;
}

export interface KpiMetric {
  id: 'users' | 'organizations' | 'teams' | 'projects';
  title: string;
  value: number;
  deltaPercent?: number | null;
  comparisonLabel?: string;
  detailText: string;
  route: string;
}


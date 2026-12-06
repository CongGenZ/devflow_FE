import type { OrganizationRole } from './organization';
import type { TeamRole } from './team';
import type { UserRole } from './user';

export type PermissionDomain =
  | 'USER_GOVERNANCE'
  | 'ORGANIZATION_GOVERNANCE'
  | 'TEAM_GOVERNANCE'
  | 'SECURITY_AUDIT';

export interface PermissionDefinition {
  id: string;
  key: string;
  label: string;
  description: string;
  domain: PermissionDomain;
  critical?: boolean;
}

export interface RoleMetadata {
  code: UserRole;
  label: string;
  scope: 'Platform' | 'Delivery' | 'Quality';
  description: string;
  userCount: number;
  immutable?: boolean;
}

export interface ScopedRoleRule {
  scope: 'Organization' | 'Team';
  role: OrganizationRole | TeamRole;
  label: string;
  summary: string;
  capabilities: string[];
}

export type RolePermissionMatrix = Record<UserRole, string[]>;


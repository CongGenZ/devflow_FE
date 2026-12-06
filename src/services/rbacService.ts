import {
  DEFAULT_ROLE_MATRIX,
  PERMISSION_DEFINITIONS,
  ROLE_METADATA_LIST,
  SCOPED_ROLE_RULES,
} from '@/constants/rbac';
import type {
  PermissionDefinition,
  RoleMetadata,
  RolePermissionMatrix,
  ScopedRoleRule,
} from '@/types/rbac';
import type { UserRole } from '@/types/user';
import { ApiClientError } from './httpClient';
import { userService } from './userService';

export interface RbacSnapshot {
  roles: RoleMetadata[];
  permissions: PermissionDefinition[];
  matrix: RolePermissionMatrix;
  scopedRules: ScopedRoleRule[];
}

async function countUsersByRole(role: UserRole): Promise<number> {
  try {
    const page = await userService.searchUsers({ role, page: 0, size: 1 });
    return page.totalElements;
  } catch {
    return 0;
  }
}

export const rbacService = {
  async getSnapshot(): Promise<RbacSnapshot> {
    const counts = await Promise.all(ROLE_METADATA_LIST.map((role) => countUsersByRole(role.code)));

    return {
      roles: ROLE_METADATA_LIST.map((role, idx) => ({ ...role, userCount: counts[idx] })),
      permissions: PERMISSION_DEFINITIONS,
      matrix: structuredClone(DEFAULT_ROLE_MATRIX),
      scopedRules: SCOPED_ROLE_RULES,
    };
  },

  // Backend does not expose RBAC policy endpoints yet; the matrix is read-only.
  async togglePermission(_role: UserRole, _permissionId: string): Promise<RolePermissionMatrix> {
    throw new ApiClientError(
      'Backend chưa hỗ trợ cập nhật ma trận phân quyền.',
      501,
      'NOT_IMPLEMENTED',
    );
  },
};

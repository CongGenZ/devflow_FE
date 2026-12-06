import type { ProjectRole } from '@/types/project';

export type ProjectCapability = 'contribute' | 'manage' | 'administer';

const CAPABILITY_ROLES: Record<ProjectCapability, ProjectRole[]> = {
  contribute: ['PROJECT_ADMIN', 'PROJECT_MANAGER', 'DEVELOPER', 'TESTER'],
  manage: ['PROJECT_ADMIN', 'PROJECT_MANAGER'],
  administer: ['PROJECT_ADMIN'],
};

/** Single definition of what each project role may do; the UI and the mock service both use it. */
export function roleAllows(role: ProjectRole | null, capability: ProjectCapability): boolean {
  return role !== null && CAPABILITY_ROLES[capability].includes(role);
}

import type { ProjectSummary } from '@/types/project';
import { roleAllows } from '@/utils/projectAccess';
import { usePermissions } from './usePermissions';

export interface ProjectAccess {
  /** Create and update tasks, comment, attach files. */
  canContribute: boolean;
  /** Edit or archive the project and manage members. */
  canManage: boolean;
  /** Delete the project and manage Project Admins. */
  canAdminister: boolean;
}

export function useProjectAccess() {
  const { isPlatformAdmin } = usePermissions();
  return (project: ProjectSummary | null | undefined): ProjectAccess => {
    const role = project?.currentUserRole ?? null;
    const allows = (capability: Parameters<typeof roleAllows>[1]) =>
      Boolean(project) && (isPlatformAdmin || roleAllows(role, capability));
    return {
      canContribute: allows('contribute') && project?.status !== 'ARCHIVED',
      canManage: allows('manage'),
      canAdminister: allows('administer'),
    };
  };
}

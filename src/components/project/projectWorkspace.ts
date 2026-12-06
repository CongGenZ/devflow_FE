import { useOutletContext } from 'react-router-dom';
import type { ProjectAccess } from '@/hooks/useProjectAccess';
import type { ProjectSummary } from '@/types/project';

export interface ProjectWorkspace {
  project: ProjectSummary;
  access: ProjectAccess;
}

/** The project loaded by the workspace layout, available to every tab. */
export function useProjectWorkspace(): ProjectWorkspace {
  return useOutletContext<ProjectWorkspace>();
}

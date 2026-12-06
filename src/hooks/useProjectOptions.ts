import { useEffect, useState } from 'react';
import { projectService } from '@/services/projectService';
import type { ProjectSummary } from '@/types/project';
import { useDataVersion } from './useDataVersion';

/** All projects visible to the user, for selects and permission checks across projects. */
export function useProjectOptions(enabled = true): ProjectSummary[] {
  const version = useDataVersion();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    projectService
      .list({ size: 1000, sortField: 'name', sortDirection: 'asc' })
      .then((result) => active && setProjects(result.content))
      .catch(() => active && setProjects([]));
    return () => {
      active = false;
    };
  }, [enabled, version]);

  return projects;
}

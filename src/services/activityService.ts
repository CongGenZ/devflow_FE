import { ACTIVITY_TYPE_CATEGORY } from '@/constants/project';
import type { ActivityCategory, ProjectActivity } from '@/types/activity';
import type { PageResponse } from '@/types/common';
import type { Person } from '@/types/project';
import { toDateKey } from '@/utils/date';
import { paginate } from '@/utils/paginate';
import { findPerson, query, requireVisibleProject } from './mock/mockDb';

export interface ListActivitiesParams {
  projectId: string;
  taskId?: string;
  actorId?: string;
  category?: ActivityCategory | 'ALL';
  /** Inclusive YYYY-MM-DD bounds. */
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

export interface ActivityListResult extends PageResponse<ProjectActivity> {
  actors: Person[];
}

export interface ActivityService {
  list(params: ListActivitiesParams): Promise<ActivityListResult>;
}

export const activityService: ActivityService = {
  list({ projectId, taskId, actorId = 'ALL', category = 'ALL', from, to, page = 0, size = 20 }) {
    return query((db) => {
      const project = requireVisibleProject(db, projectId);
      const all = db.activities.filter((a) => a.projectId === projectId);
      const existingTasks = new Set(db.tasks.map((t) => t.id));
      const found = all
        .filter((a) => {
          if (taskId && a.taskId !== taskId) return false;
          if (actorId !== 'ALL' && a.actorId !== actorId) return false;
          if (category !== 'ALL' && ACTIVITY_TYPE_CATEGORY[a.type] !== category) return false;
          const day = toDateKey(new Date(a.createdAt));
          return (!from || day >= from) && (!to || day <= to);
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((a) => ({
          ...a,
          // Deleted tasks keep their history but can no longer be opened.
          taskId: a.taskId && existingTasks.has(a.taskId) ? a.taskId : null,
          taskCode: a.taskNumber === null ? null : `${project.code}-${a.taskNumber}`,
          projectName: project.name,
          actor: findPerson(db, a.actorId),
        }));
      const actors = [...new Set(all.map((a) => a.actorId))].flatMap((id) => findPerson(db, id) ?? []);
      return { ...paginate(found, page, size), actors };
    });
  },
};

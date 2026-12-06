import { useSearchParams } from 'react-router-dom';
import { useProjectWorkspace } from '@/components/project/projectWorkspace';
import { TaskListPanel } from '@/components/task/TaskListPanel';
import { TASK_STATUSES } from '@/constants/project';
import type { TaskFilters } from '@/services/taskService';

export function ProjectTasksPage() {
  const { project, access } = useProjectWorkspace();
  const [params] = useSearchParams();
  const requested = params.get('status');
  const initialStatus = [...TASK_STATUSES, 'OPEN', 'OVERDUE'].find((s) => s === requested) as TaskFilters['status'];

  return (
    <TaskListPanel
      projectId={project.id}
      members={project.members}
      initialStatus={initialStatus}
      canContribute={() => access.canContribute}
      canCreate={access.canContribute}
    />
  );
}

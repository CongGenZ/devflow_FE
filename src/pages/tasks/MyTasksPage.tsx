import { PageHeader } from '@/components/common/PageHeader';
import { TaskListPanel } from '@/components/task/TaskListPanel';
import { useAppContext } from '@/hooks/useAppContext';
import { useProjectAccess } from '@/hooks/useProjectAccess';
import { useProjectOptions } from '@/hooks/useProjectOptions';

export function MyTasksPage() {
  const { currentUser } = useAppContext();
  const accessOf = useProjectAccess();
  const projects = useProjectOptions();
  const canContribute = (projectId: string) => accessOf(projects.find((p) => p.id === projectId)).canContribute;

  return (
    <div className="space-y-4">
      <PageHeader title="Công việc của tôi" description="Công việc được giao cho bạn trên mọi dự án, sắp theo hạn gần nhất." />
      <TaskListPanel
        fixedAssigneeId={currentUser?.id}
        initialStatus="OPEN"
        initialSort={{ field: 'dueDate', direction: 'asc' }}
        canContribute={canContribute}
        canCreate={projects.some((p) => accessOf(p).canContribute)}
      />
    </div>
  );
}

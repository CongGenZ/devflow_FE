import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { ErrorState } from '@/components/common/ErrorState';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { LoadingState } from '@/components/common/LoadingState';
import { SearchInput } from '@/components/common/SearchInput';
import { KanbanBoard } from '@/components/kanban/KanbanBoard';
import { useProjectWorkspace } from '@/components/project/projectWorkspace';
import { TaskFormModal } from '@/components/task/TaskFormModal';
import { TASK_PRIORITIES, TASK_PRIORITY_META } from '@/constants/project';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDataVersion } from '@/hooks/useDataVersion';
import { useDebounce } from '@/hooks/useDebounce';
import { useTaskDrawer } from '@/hooks/useTaskDrawer';
import { useToast } from '@/hooks/useToast';
import { normalizeAxiosError } from '@/services/httpClient';
import { taskService } from '@/services/taskService';
import type { Task, TaskPriority, TaskStatus } from '@/types/task';

/** Applies a move locally so the card lands instantly, before the service confirms. */
function applyMove(tasks: Task[], taskId: string, status: TaskStatus, beforeId: string | null): Task[] {
  const moving = tasks.find((t) => t.id === taskId);
  if (!moving) return tasks;
  const rest = tasks.filter((t) => t.id !== taskId);
  const index = beforeId ? rest.findIndex((t) => t.id === beforeId) : -1;
  rest.splice(index === -1 ? rest.length : index, 0, { ...moving, status });
  return rest;
}

export function ProjectBoardPage() {
  const { project, access } = useProjectWorkspace();
  const toast = useToast();
  const version = useDataVersion();
  const { openTask } = useTaskDrawer();

  const [keyword, setKeyword] = useState('');
  const debounced = useDebounce(keyword, 200);
  const [assigneeId, setAssigneeId] = useState('ALL');
  const [priority, setPriority] = useState<TaskPriority | 'ALL'>('ALL');
  const [formStatus, setFormStatus] = useState<TaskStatus | null>(null);

  const { data, loading, error, reload, setData } = useAsyncResource(
    () => taskService.listBoard(project.id, { keyword: debounced, assigneeId, priority }),
    [project.id, debounced, assigneeId, priority, version],
  );

  const filtered = Boolean(keyword) || assigneeId !== 'ALL' || priority !== 'ALL';

  const move = async (taskId: string, status: TaskStatus, beforeId: string | null) => {
    setData((current) => current && applyMove(current, taskId, status, beforeId));
    try {
      await taskService.move(taskId, status, beforeId);
    } catch (err) {
      toast.error('Không thể chuyển công việc', normalizeAxiosError(err).message);
      void reload();
    }
  };

  const quickCreate = async (status: TaskStatus, title: string) => {
    try {
      await taskService.create({
        projectId: project.id,
        title,
        description: '',
        status,
        priority: priority === 'ALL' ? 'MEDIUM' : priority,
        assigneeId: assigneeId === 'ALL' || assigneeId === 'UNASSIGNED' ? null : assigneeId,
        startDate: null,
        dueDate: null,
        labels: [],
      });
      return true;
    } catch (err) {
      toast.error('Không thể tạo công việc', normalizeAxiosError(err).message);
      return false;
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput value={keyword} onChange={setKeyword} placeholder="Tìm công việc trên bảng..." className="w-full lg:max-w-xs" />
        <div className="flex flex-wrap items-center gap-2">
          <FilterDropdown
            label="Thực hiện"
            value={assigneeId}
            onChange={setAssigneeId}
            options={[
              { label: 'Tất cả', value: 'ALL' },
              { label: 'Chưa giao', value: 'UNASSIGNED' },
              ...project.members.map((m) => ({ label: m.fullName, value: m.id })),
            ]}
          />
          <FilterDropdown
            label="Ưu tiên"
            value={priority}
            onChange={setPriority}
            options={[{ label: 'Tất cả', value: 'ALL' }, ...TASK_PRIORITIES.map((p) => ({ label: TASK_PRIORITY_META[p].label, value: p }))]}
          />
          {filtered && (
            <Button
              variant="ghost"
              onClick={() => {
                setKeyword('');
                setAssigneeId('ALL');
                setPriority('ALL');
              }}
            >
              Xóa lọc
            </Button>
          )}
          {access.canContribute && (
            <Button variant="primary" onClick={() => setFormStatus('TODO')}>
              <Plus className="h-4 w-4" />
              Tạo công việc
            </Button>
          )}
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void reload()} />
      ) : loading && !data ? (
        <LoadingState variant="cards" />
      ) : (
        <KanbanBoard
          tasks={data ?? []}
          canEdit={access.canContribute}
          onMove={(id, status, beforeId) => void move(id, status, beforeId)}
          onOpen={openTask}
          onQuickCreate={quickCreate}
          onFullCreate={setFormStatus}
        />
      )}

      <TaskFormModal open={formStatus !== null} projectId={project.id} defaultStatus={formStatus ?? 'TODO'} onClose={() => setFormStatus(null)} />
    </div>
  );
}

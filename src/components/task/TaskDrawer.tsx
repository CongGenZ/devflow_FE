import { Link2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ActivityList } from '@/components/activity/ActivityList';
import { Button } from '@/components/common/Button';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { SideDrawer } from '@/components/common/SideDrawer';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDataVersion } from '@/hooks/useDataVersion';
import { useProjectAccess } from '@/hooks/useProjectAccess';
import { useTaskDrawer } from '@/hooks/useTaskDrawer';
import { useToast } from '@/hooks/useToast';
import { projectPath } from '@/routes/routes';
import { activityService } from '@/services/activityService';
import { normalizeAxiosError } from '@/services/httpClient';
import { projectService } from '@/services/projectService';
import { taskService } from '@/services/taskService';
import type { TaskPatch } from '@/types/task';
import { cn } from '@/utils/cn';
import { EditableText } from './EditableText';
import { TaskAttachments } from './TaskAttachments';
import { TaskComments } from './TaskComments';
import { TaskProperties } from './TaskProperties';
import { useDeleteTask } from './useDeleteTask';

type Tab = 'comments' | 'history';

function TaskDetail({ taskId, onClose }: { taskId: string; onClose: () => void }) {
  const toast = useToast();
  const version = useDataVersion();
  const accessOf = useProjectAccess();
  const { requestDelete, dialog } = useDeleteTask(onClose);
  const [tab, setTab] = useState<Tab>('comments');

  const { data, error, reload } = useAsyncResource(async () => {
    const task = await taskService.getById(taskId);
    const [project, history] = await Promise.all([
      projectService.getById(task.projectId),
      activityService.list({ projectId: task.projectId, taskId, size: 100 }),
    ]);
    return { task, project, history: history.content };
  }, [taskId, version]);

  // Show a new selection immediately instead of the previous task.
  const current = data?.task.id === taskId ? data : null;
  const task = current?.task;
  const canEdit = accessOf(current?.project).canContribute;

  const save = async (patch: TaskPatch): Promise<boolean> => {
    try {
      await taskService.update(taskId, patch);
      return true;
    } catch (err) {
      toast.error('Không thể cập nhật công việc', normalizeAxiosError(err).message);
      return false;
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Đã sao chép liên kết');
    } catch {
      toast.error('Trình duyệt không cho phép sao chép');
    }
  };

  return (
    <SideDrawer
      open
      onClose={onClose}
      ariaLabel={task ? `Chi tiết ${task.code}` : 'Chi tiết công việc'}
      header={
        task && (
          <p className="flex min-w-0 items-center gap-2 text-[13px] text-[#667085]">
            <Link to={projectPath(task.projectId)} className="truncate hover:text-[#182230]">
              {task.projectName}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="shrink-0 font-mono text-[12px] font-medium text-[#182230]">{task.code}</span>
          </p>
        )
      }
      headerActions={
        task && (
          <>
            <Button variant="ghost" size="sm" onClick={() => void copyLink()} aria-label="Sao chép liên kết">
              <Link2 className="h-4 w-4" />
            </Button>
            {canEdit && (
              <Button variant="ghost" size="sm" onClick={() => requestDelete(task)} aria-label="Xóa công việc">
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </>
        )
      }
    >
      {error ? (
        <div className="p-5">
          <ErrorState message={error} onRetry={() => void reload()} />
        </div>
      ) : !current || !task ? (
        <div className="p-5">
          <LoadingState variant="list" rows={5} />
        </div>
      ) : (
        <div className="grid min-h-full grid-cols-1 md:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-6 p-4 sm:p-5">
            <div className="space-y-3">
              <h2>
                <EditableText key={`title-${task.id}`} label="Tên công việc" value={task.title} required maxLength={200} disabled={!canEdit} displayClass="text-[18px] font-semibold leading-7 text-[#182230]" onSave={(title) => save({ title })} />
              </h2>
              <EditableText
                key={`description-${task.id}`}
                label="Mô tả"
                value={task.description}
                placeholder={canEdit ? 'Thêm mô tả...' : 'Không có mô tả'}
                multiline
                maxLength={5000}
                disabled={!canEdit}
                displayClass="text-[13px] leading-6 text-[#182230]"
                onSave={(description) => save({ description })}
              />
            </div>

            <div className="border-y border-[#E6E9F0] py-4 md:hidden">
              <TaskProperties task={task} members={current.project.members} canEdit={canEdit} onChange={(patch) => void save(patch)} />
            </div>

            <TaskAttachments taskId={task.id} canEdit={canEdit} />

            <div>
              <div role="tablist" aria-label="Trao đổi và lịch sử" className="mb-4 flex gap-4 border-b border-[#E6E9F0]">
                {(
                  [
                    ['comments', 'Bình luận', task.commentCount],
                    ['history', 'Lịch sử', current.history.length],
                  ] as const
                ).map(([id, label, count]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    onClick={() => setTab(id)}
                    className={cn('-mb-px border-b-2 pb-2 text-[13px] font-medium', tab === id ? 'border-[#4F46E5] text-[#182230]' : 'border-transparent text-[#667085] hover:text-[#182230]')}
                  >
                    {label} <span className="font-normal text-[#98A2B3]">{count}</span>
                  </button>
                ))}
              </div>
              {tab === 'comments' ? (
                <TaskComments key={task.id} taskId={task.id} members={current.project.members} canComment={canEdit} />
              ) : (
                <ActivityList activities={current.history} hideSubject />
              )}
            </div>
          </div>

          <aside aria-label="Thuộc tính công việc" className="hidden border-l border-[#E6E9F0] p-4 md:block">
            <TaskProperties task={task} members={current.project.members} canEdit={canEdit} onChange={(patch) => void save(patch)} />
          </aside>
        </div>
      )}
      {dialog}
    </SideDrawer>
  );
}

/** Mounted once in the app shell; opens whenever the URL carries ?task=id. */
export function TaskDrawerHost() {
  const { taskId, closeTask } = useTaskDrawer();
  return taskId ? <TaskDetail taskId={taskId} onClose={closeTask} /> : null;
}

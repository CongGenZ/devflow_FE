import { useState, type ReactNode } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useToast } from '@/hooks/useToast';
import { normalizeAxiosError } from '@/services/httpClient';
import { taskService } from '@/services/taskService';
import type { Task } from '@/types/task';

export function useDeleteTask(onDeleted?: (task: Task) => void) {
  const toast = useToast();
  const [target, setTarget] = useState<Task | null>(null);
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await taskService.remove(target.id);
      toast.success('Đã xóa công việc', target.code);
      onDeleted?.(target);
      setTarget(null);
    } catch (err) {
      toast.error('Không thể xóa công việc', normalizeAxiosError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const dialog: ReactNode = (
    <ConfirmDialog
      open={target !== null}
      loading={busy}
      onClose={() => setTarget(null)}
      onConfirm={confirm}
      title={`Xóa công việc ${target?.code ?? ''}?`}
      description={`“${target?.title ?? ''}” cùng bình luận và tệp đính kèm sẽ bị xóa vĩnh viễn.`}
      confirmLabel="Xóa công việc"
    />
  );

  return { requestDelete: setTarget, dialog };
}

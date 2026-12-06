import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Button } from '@/components/common/Button';
import { controlClass, FormField, textareaClass } from '@/components/common/FormField';
import { ModalDialog } from '@/components/common/ModalDialog';
import { TASK_PRIORITIES, TASK_PRIORITY_META, TASK_STATUS_META, TASK_STATUSES } from '@/constants/project';
import { useAppContext } from '@/hooks/useAppContext';
import { useProjectAccess } from '@/hooks/useProjectAccess';
import { useProjectOptions } from '@/hooks/useProjectOptions';
import { useToast } from '@/hooks/useToast';
import { normalizeAxiosError } from '@/services/httpClient';
import { taskService } from '@/services/taskService';
import type { Task, TaskStatus } from '@/types/task';
import { taskSchema, type TaskFormValues } from '@/utils/projectSchemas';
import { LabelPicker } from './LabelPicker';

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  /** Present when editing. */
  task?: Task | null;
  /** Preselected project when creating. */
  projectId?: string;
  defaultStatus?: TaskStatus;
}

function toValues(task: Task | null | undefined, projectId: string, status: TaskStatus): TaskFormValues {
  return {
    projectId: task?.projectId ?? projectId,
    title: task?.title ?? '',
    description: task?.description ?? '',
    assigneeId: task?.assigneeId ?? '',
    priority: task?.priority ?? 'MEDIUM',
    status: task?.status ?? status,
    startDate: task?.startDate ?? '',
    dueDate: task?.dueDate ?? '',
    labels: task?.labels ?? [],
  };
}

export function TaskFormModal({ open, onClose, task, projectId = '', defaultStatus = 'TODO' }: TaskFormModalProps) {
  const toast = useToast();
  const { currentUser } = useAppContext();
  const accessOf = useProjectAccess();
  const projects = useProjectOptions(open);
  const writable = projects.filter((p) => accessOf(p).canContribute);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    control,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: toValues(task, projectId, defaultStatus),
  });

  useEffect(() => {
    if (open) reset(toValues(task, projectId, defaultStatus));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task?.id, projectId, defaultStatus, reset]);

  // Select values can only stick once their options exist.
  useEffect(() => {
    if (open && projects.length > 0) reset(getValues(), { keepDirty: true, keepErrors: true });
  }, [open, projects, reset, getValues]);

  const selected = projects.find((p) => p.id === watch('projectId'));
  const members = selected?.members ?? [];

  const onSubmit = async (values: TaskFormValues) => {
    const input = {
      ...values,
      assigneeId: values.assigneeId || null,
      startDate: values.startDate || null,
      dueDate: values.dueDate || null,
    };
    try {
      if (task) {
        const { projectId: _fixed, ...patch } = input;
        await taskService.update(task.id, patch);
        toast.success('Đã cập nhật công việc', task.code);
      } else {
        const created = await taskService.create(input);
        toast.success('Đã tạo công việc', `${created.code} · ${created.title}`);
      }
      onClose();
    } catch (err) {
      toast.error('Không thể lưu công việc', normalizeAxiosError(err).message);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      size="lg"
      title={task ? `Chỉnh sửa ${task.code}` : 'Tạo công việc'}
      footer={
        <>
          <Button onClick={onClose}>Hủy</Button>
          <Button variant="primary" type="submit" form="task-form" disabled={isSubmitting || projects.length === 0}>
            {isSubmitting ? 'Đang lưu...' : task ? 'Lưu thay đổi' : 'Tạo công việc'}
          </Button>
        </>
      }
    >
      <form
        id="task-form"
        noValidate
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        className="grid grid-cols-1 gap-4 sm:grid-cols-6"
      >
        <FormField id="task-title" label="Tên công việc" required error={errors.title?.message} className="sm:col-span-6">
          <input id="task-title" autoFocus aria-invalid={Boolean(errors.title)} className={controlClass} {...register('title')} />
        </FormField>
        <FormField id="task-description" label="Mô tả" error={errors.description?.message} className="sm:col-span-6">
          <textarea id="task-description" rows={3} className={textareaClass} {...register('description')} />
        </FormField>
        <FormField id="task-project" label="Dự án" required error={errors.projectId?.message} className="sm:col-span-3">
          <select
            id="task-project"
            disabled={Boolean(task)}
            className={controlClass}
            {...register('projectId', { onChange: () => setValue('assigneeId', '') })}
          >
            <option value="">Chọn dự án</option>
            {(task ? projects : writable).map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} · {p.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField id="task-creator" label="Người tạo" className="sm:col-span-3">
          <input id="task-creator" readOnly disabled value={task ? (task.creator?.fullName ?? '—') : (currentUser?.fullName ?? '')} className={controlClass} />
        </FormField>
        <FormField id="task-assignee" label="Người thực hiện" className="sm:col-span-2">
          <select id="task-assignee" className={controlClass} {...register('assigneeId')}>
            <option value="">Chưa giao</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.fullName}
              </option>
            ))}
          </select>
        </FormField>
        <FormField id="task-priority" label="Độ ưu tiên" className="sm:col-span-2">
          <select id="task-priority" className={controlClass} {...register('priority')}>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {TASK_PRIORITY_META[p].label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField id="task-status" label="Trạng thái" className="sm:col-span-2">
          <select id="task-status" className={controlClass} {...register('status')}>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {TASK_STATUS_META[s].label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField id="task-start" label="Ngày bắt đầu" className="sm:col-span-3">
          <input id="task-start" type="date" className={controlClass} {...register('startDate')} />
        </FormField>
        <FormField id="task-due" label="Hạn hoàn thành" error={errors.dueDate?.message} className="sm:col-span-3">
          <input id="task-due" type="date" aria-invalid={Boolean(errors.dueDate)} className={controlClass} {...register('dueDate')} />
        </FormField>
        <div className="sm:col-span-6">
          <span className="mb-1.5 block text-[13px] font-medium text-[#182230]">Nhãn</span>
          <Controller control={control} name="labels" render={({ field }) => <LabelPicker value={field.value} onChange={field.onChange} />} />
        </div>
      </form>
    </ModalDialog>
  );
}

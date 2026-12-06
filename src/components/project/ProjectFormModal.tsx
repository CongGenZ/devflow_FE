import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/common/Button';
import { controlClass, FormField, textareaClass } from '@/components/common/FormField';
import { ModalDialog } from '@/components/common/ModalDialog';
import { PROJECT_STATUS_META, PROJECT_STATUSES, VISIBILITIES, VISIBILITY_META } from '@/constants/project';
import { useAppContext } from '@/hooks/useAppContext';
import { useDirectory } from '@/hooks/useDirectory';
import { useToast } from '@/hooks/useToast';
import { normalizeAxiosError } from '@/services/httpClient';
import { projectService } from '@/services/projectService';
import type { ProjectSummary } from '@/types/project';
import { projectSchema, type ProjectFormValues } from '@/utils/projectSchemas';

interface ProjectFormModalProps {
  open: boolean;
  onClose: () => void;
  /** Present when editing. */
  project?: ProjectSummary | null;
  onSaved?: (project: ProjectSummary) => void;
}

const CODE_TAKEN = 'Mã dự án này đã được sử dụng';

function toValues(project: ProjectSummary | null | undefined, currentUserId: string): ProjectFormValues {
  return {
    name: project?.name ?? '',
    code: project?.code ?? '',
    description: project?.description ?? '',
    managerId: project?.managerId ?? currentUserId,
    teamId: project?.teamId ?? '',
    startDate: project?.startDate ?? '',
    endDate: project?.endDate ?? '',
    status: project?.status ?? 'PLANNING',
    visibility: project?.visibility ?? 'TEAM',
  };
}

/** Initials of the project name, a starting point the user can overwrite. */
function suggestCode(name: string): string {
  const words = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'D')
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter(Boolean);
  const code = words.length > 1 ? words.map((w) => w[0]).join('') : (words[0] ?? '').slice(0, 3);
  return code.replace(/^[0-9]+/, '').slice(0, 6);
}

export function ProjectFormModal({ open, onClose, project, onSaved }: ProjectFormModalProps) {
  const isEditing = Boolean(project);
  const toast = useToast();
  const { currentUser } = useAppContext();
  const { directory, loading } = useDirectory(open);
  const codeTouched = useRef(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: toValues(project, currentUser?.id ?? ''),
  });

  // Reset when the dialog opens; also re-apply once select options have arrived.
  useEffect(() => {
    if (!open) return;
    codeTouched.current = Boolean(project);
    reset(toValues(project, currentUser?.id ?? ''));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, project?.id, reset]);

  useEffect(() => {
    if (open && !loading) reset(getValues(), { keepDirty: true, keepErrors: true });
  }, [open, loading, reset, getValues]);

  const checkCode = async (code: string) => {
    if (!code) return false;
    const taken = await projectService.isCodeTaken(code, project?.id);
    if (taken) setError('code', { message: CODE_TAKEN });
    return taken;
  };

  const onSubmit = async (values: ProjectFormValues) => {
    if (await checkCode(values.code)) return;
    const input = {
      ...values,
      teamId: values.teamId || null,
      startDate: values.startDate || null,
      endDate: values.endDate || null,
    };
    try {
      const saved = project ? await projectService.update(project.id, input) : await projectService.create(input);
      toast.success(isEditing ? 'Đã cập nhật dự án' : 'Đã tạo dự án', saved.name);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      const error = normalizeAxiosError(err);
      if (error.errorCode === 'PROJECT_CODE_TAKEN') setError('code', { message: CODE_TAKEN });
      else toast.error('Không thể lưu dự án', error.message);
    }
  };

  const nameField = register('name', {
    onChange: (event: { target: { value: string } }) => {
      if (!codeTouched.current) setValue('code', suggestCode(event.target.value));
    },
  });
  const codeField = register('code', {
    onChange: (event: { target: { value: string } }) => {
      codeTouched.current = true;
      setValue('code', event.target.value.toUpperCase());
      clearErrors('code');
    },
  });

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      size="lg"
      title={isEditing ? 'Chỉnh sửa dự án' : 'Tạo dự án'}
      description={isEditing ? undefined : 'Bạn sẽ là Project Admin của dự án mới.'}
      footer={
        <>
          <Button onClick={onClose}>Hủy</Button>
          <Button variant="primary" type="submit" form="project-form" disabled={isSubmitting || loading}>
            {isSubmitting ? 'Đang lưu...' : isEditing ? 'Lưu thay đổi' : 'Tạo dự án'}
          </Button>
        </>
      }
    >
      <form
        id="project-form"
        noValidate
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        className="grid grid-cols-1 gap-4 sm:grid-cols-6"
      >
        <FormField id="project-name" label="Tên dự án" required error={errors.name?.message} className="sm:col-span-4">
          <input id="project-name" autoFocus aria-invalid={Boolean(errors.name)} className={controlClass} {...nameField} />
        </FormField>
        <FormField id="project-code" label="Mã dự án" required error={errors.code?.message} hint="Tiền tố mã công việc" className="sm:col-span-2">
          <input
            id="project-code"
            aria-invalid={Boolean(errors.code)}
            className={`${controlClass} font-mono uppercase`}
            maxLength={10}
            {...codeField}
            onBlur={(e) => {
              void codeField.onBlur(e);
              void checkCode(e.target.value.toUpperCase());
            }}
          />
        </FormField>
        <FormField id="project-description" label="Mô tả" error={errors.description?.message} className="sm:col-span-6">
          <textarea id="project-description" rows={3} className={textareaClass} {...register('description')} />
        </FormField>
        <FormField id="project-manager" label="Người quản lý" required error={errors.managerId?.message} className="sm:col-span-3">
          <select id="project-manager" className={controlClass} {...register('managerId')}>
            <option value="">{loading ? 'Đang tải...' : 'Chọn người quản lý'}</option>
            {directory.people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName}
              </option>
            ))}
          </select>
        </FormField>
        <FormField id="project-team" label="Nhóm thực hiện" className="sm:col-span-3">
          <select id="project-team" className={controlClass} {...register('teamId')}>
            <option value="">Chưa phân công</option>
            {directory.teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField id="project-start" label="Ngày bắt đầu" className="sm:col-span-3">
          <input id="project-start" type="date" className={controlClass} {...register('startDate')} />
        </FormField>
        <FormField id="project-end" label="Ngày kết thúc" error={errors.endDate?.message} className="sm:col-span-3">
          <input id="project-end" type="date" aria-invalid={Boolean(errors.endDate)} className={controlClass} {...register('endDate')} />
        </FormField>
        <FormField id="project-status" label="Trạng thái" className="sm:col-span-3">
          <select id="project-status" className={controlClass} {...register('status')}>
            {PROJECT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {PROJECT_STATUS_META[s].label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField id="project-visibility" label="Quyền riêng tư" className="sm:col-span-3">
          <select id="project-visibility" className={controlClass} {...register('visibility')}>
            {VISIBILITIES.map((v) => (
              <option key={v} value={v}>
                {VISIBILITY_META[v].label} — {VISIBILITY_META[v].hint}
              </option>
            ))}
          </select>
        </FormField>
      </form>
    </ModalDialog>
  );
}

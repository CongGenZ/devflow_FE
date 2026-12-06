import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/common/Button';
import { controlClass, FormField } from '@/components/common/FormField';
import { ModalDialog } from '@/components/common/ModalDialog';
import { PROJECT_ROLE_META } from '@/constants/project';
import { useDirectory } from '@/hooks/useDirectory';
import { useToast } from '@/hooks/useToast';
import { normalizeAxiosError } from '@/services/httpClient';
import { projectMemberService } from '@/services/projectMemberService';
import type { ProjectRole, ProjectSummary } from '@/types/project';

const schema = z.object({
  userId: z.string().min(1, 'Vui lòng chọn người cần thêm'),
  role: z.enum(['PROJECT_ADMIN', 'PROJECT_MANAGER', 'DEVELOPER', 'TESTER', 'VIEWER']),
});

type Values = z.infer<typeof schema>;

interface AddMemberModalProps {
  open: boolean;
  onClose: () => void;
  project: ProjectSummary;
  assignableRoles: ProjectRole[];
}

export function AddMemberModal({ open, onClose, project, assignableRoles }: AddMemberModalProps) {
  const toast = useToast();
  const { directory, loading } = useDirectory(open);
  const candidates = directory.people.filter((p) => !project.members.some((m) => m.id === p.id));
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { userId: '', role: 'DEVELOPER' } });

  useEffect(() => {
    if (open) reset({ userId: '', role: 'DEVELOPER' });
  }, [open, reset]);

  const onSubmit = async ({ userId, role }: Values) => {
    try {
      await projectMemberService.add(project.id, userId, role);
      toast.success('Đã thêm thành viên', candidates.find((c) => c.id === userId)?.fullName);
      onClose();
    } catch (err) {
      toast.error('Không thể thêm thành viên', normalizeAxiosError(err).message);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      size="sm"
      title="Thêm thành viên"
      description={project.name}
      footer={
        <>
          <Button onClick={onClose}>Hủy</Button>
          <Button variant="primary" type="submit" form="add-member-form" disabled={isSubmitting || loading}>
            {isSubmitting ? 'Đang thêm...' : 'Thêm vào dự án'}
          </Button>
        </>
      }
    >
      <form id="add-member-form" noValidate onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
        <FormField id="member-user" label="Người dùng" required error={errors.userId?.message}>
          <select id="member-user" className={controlClass} {...register('userId')}>
            <option value="">{loading ? 'Đang tải...' : candidates.length ? 'Chọn người dùng' : 'Không còn ai để thêm'}</option>
            {candidates.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName}
                {p.teamName ? ` · ${p.teamName}` : ''}
              </option>
            ))}
          </select>
        </FormField>
        <FormField id="member-role" label="Vai trò dự án" hint={PROJECT_ROLE_META[watch('role')].summary}>
          <select id="member-role" className={controlClass} {...register('role')}>
            {assignableRoles.map((r) => (
              <option key={r} value={r}>
                {PROJECT_ROLE_META[r].label}
              </option>
            ))}
          </select>
        </FormField>
      </form>
    </ModalDialog>
  );
}

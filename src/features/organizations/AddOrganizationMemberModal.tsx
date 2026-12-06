import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { ModalDialog } from '@/components/common/ModalDialog';
import { getStatusLabel } from '@/components/common/StatusBadge';
import { useToast } from '@/hooks/useToast';
import { normalizeAxiosError } from '@/services/httpClient';
import { organizationService } from '@/services/organizationService';
import type { OrganizationMember } from '@/types/organization';
import { addOrganizationMemberSchema } from '@/utils/validation';

type AddMemberValues = z.infer<typeof addOrganizationMemberSchema>;

interface AddOrganizationMemberModalProps {
  open: boolean;
  onClose: () => void;
  organizationId: string;
  organizationName: string;
  onSuccess: (member: OrganizationMember) => void;
}

export function AddOrganizationMemberModal({
  open,
  onClose,
  organizationId,
  organizationName,
  onSuccess,
}: AddOrganizationMemberModalProps) {
  const toast = useToast();
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AddMemberValues>({
    resolver: zodResolver(addOrganizationMemberSchema),
    defaultValues: { email: '', role: 'MEMBER' },
  });

  useEffect(() => {
    if (open) reset({ email: '', role: 'MEMBER' });
  }, [open, reset]);

  const onSubmit = async (values: AddMemberValues) => {
    try {
      const added = await organizationService.addMember(organizationId, values);
      toast.success(
        'Đã thêm thành viên',
        `${added.fullName} đã tham gia ${organizationName} với vai trò ${getStatusLabel(added.role)}.`,
      );
      onSuccess(added);
      onClose();
    } catch (err) {
      const apiErr = normalizeAxiosError(err);
      toast.error('Không thể thêm thành viên', apiErr.message);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={isSubmitting ? () => undefined : onClose}
      title="Thêm thành viên vào tổ chức"
      description={`Thêm người dùng DevFlow hiện có vào ${organizationName} bằng email công việc.`}
      size="sm"
      footer={
        <>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E6E9F0] bg-white px-3.5 text-[13px] font-medium text-[#182230] hover:bg-[#F2F4F7]"
          >
            Hủy
          </button>
          <button
            type="submit"
            form="add-org-member-form"
            disabled={isSubmitting}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-[#4F46E5] px-4 text-[13px] font-medium text-white hover:bg-[#4338CA] disabled:opacity-60"
          >
            {isSubmitting ? 'Đang thêm...' : 'Thêm thành viên'}
          </button>
        </>
      }
    >
      <form id="add-org-member-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="member-email" className="mb-1.5 block text-[13px] font-medium text-[#182230]">
            Địa chỉ email người dùng <span className="text-rose-500">*</span>
          </label>
          <input
            id="member-email"
            type="email"
            placeholder="vd: hannah.alvarez@devflow.io"
            {...register('email')}
            className="h-9 w-full rounded-lg border border-[#E6E9F0] bg-white px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
          />
          {errors.email && <p className="mt-1 text-[12px] text-rose-600">{errors.email.message}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {['hannah.alvarez@devflow.io', 'tuan.pham@devflow.io', 'elena.rostova@devflow.io'].map(
              (sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setValue('email', sample, { shouldValidate: true })}
                  className="rounded border border-[#E6E9F0] bg-[#F7F8FC] px-2 py-0.5 text-[11px] text-[#667085] hover:border-indigo-200 hover:text-[#4F46E5]"
                >
                  {sample}
                </button>
              ),
            )}
          </div>
        </div>

        <div>
          <label htmlFor="member-role" className="mb-1.5 block text-[13px] font-medium text-[#182230]">
            Vai trò trong tổ chức
          </label>
          <select
            id="member-role"
            {...register('role')}
            className="h-9 w-full rounded-lg border border-[#E6E9F0] bg-white px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
          >
            <option value="MEMBER">Thành viên — Quyền truy cập tổ chức tiêu chuẩn</option>
            <option value="ADMIN">Quản trị viên — Quản lý nhóm & thành viên</option>
          </select>
        </div>
      </form>
    </ModalDialog>
  );
}

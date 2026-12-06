import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { ModalDialog } from '@/components/common/ModalDialog';
import { useToast } from '@/hooks/useToast';
import { ApiClientError } from '@/services/httpClient';
import { organizationService } from '@/services/organizationService';
import type { OrganizationMember, OrganizationRole } from '@/types/organization';
import { addOrganizationMemberSchema } from '@/utils/validation';

interface AddOrgMemberModalProps {
  open: boolean;
  onClose: () => void;
  organizationId: string;
  organizationName: string;
  onSuccess: (member: OrganizationMember) => void;
}

interface AddMemberValues {
  email: string;
  role: OrganizationRole;
}

export function AddOrgMemberModal({
  open,
  onClose,
  organizationId,
  organizationName,
  onSuccess,
}: AddOrgMemberModalProps) {
  const toast = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddMemberValues>({
    resolver: zodResolver(addOrganizationMemberSchema),
    defaultValues: { email: '', role: 'MEMBER' },
  });

  useEffect(() => {
    if (open) {
      reset({ email: '', role: 'MEMBER' });
    }
  }, [open, reset]);

  const onSubmit = async (values: AddMemberValues) => {
    try {
      const added = await organizationService.addMember(organizationId, values);
      toast.success('Đã thêm thành viên', `${added.fullName} đã tham gia ${organizationName}.`);
      onSuccess(added);
      onClose();
    } catch (err) {
      const message = err instanceof ApiClientError ? err.message : 'Không thể thêm thành viên.';
      toast.error('Không thể thêm thành viên', message);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Thêm thành viên vào tổ chức"
      description={`Thêm người dùng DevFlow hiện có vào ${organizationName} bằng email.`}
      size="sm"
      footer={
        <>
          <button
            type="button"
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
      <form
        id="add-org-member-form"
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        className="space-y-4"
      >
        <div>
          <label
            htmlFor="member-email"
            className="mb-1.5 block text-[13px] font-medium text-[#182230]"
          >
            Email người dùng <span className="text-rose-500">*</span>
          </label>
          <input
            id="member-email"
            type="email"
            placeholder="vd: priya.nair@devflow.io"
            {...register('email')}
            className="h-9 w-full rounded-lg border border-[#E6E9F0] px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
          />
          {errors.email && (
            <p className="mt-1 text-[12px] text-rose-600">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="member-role"
            className="mb-1.5 block text-[13px] font-medium text-[#182230]"
          >
            Vai trò trong tổ chức
          </label>
          <select
            id="member-role"
            {...register('role')}
            className="h-9 w-full rounded-lg border border-[#E6E9F0] bg-white px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
          >
            <option value="MEMBER">Thành viên</option>
            <option value="ADMIN">Quản trị viên</option>
          </select>
          <p className="mt-1 text-[11px] text-[#667085]">
            Quản trị viên có thể quản lý các nhóm và thành viên trong không gian làm việc này.
          </p>
        </div>
      </form>
    </ModalDialog>
  );
}


import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ModalDialog } from '@/components/common/ModalDialog';
import { getStatusLabel } from '@/components/common/StatusBadge';
import { useToast } from '@/hooks/useToast';
import { ApiClientError } from '@/services/httpClient';
import { teamService } from '@/services/teamService';
import { userService } from '@/services/userService';
import type { Organization } from '@/types/organization';
import type { Team, TeamStatus } from '@/types/team';
import type { User } from '@/types/user';
import { createTeamSchema, updateTeamSchema } from '@/utils/validation';

interface TeamFormModalProps {
  open: boolean;
  onClose: () => void;
  team?: Team | null;
  organizations: Organization[];
  defaultOrganizationId?: string;
  onSuccess: (team: Team) => void;
}

interface TeamFormValues {
  organizationId: string;
  name: string;
  description?: string;
  leaderId?: string;
  status: TeamStatus;
}

export function TeamFormModal({
  open,
  onClose,
  team,
  organizations,
  defaultOrganizationId,
  onSuccess,
}: TeamFormModalProps) {
  const isEditing = Boolean(team);
  const toast = useToast();
  const [users, setUsers] = useState<User[]>([]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TeamFormValues>({
    resolver: zodResolver(isEditing ? updateTeamSchema : createTeamSchema) as never,
    defaultValues: {
      organizationId: defaultOrganizationId ?? organizations[0]?.id ?? '',
      name: '',
      description: '',
      leaderId: '',
      status: 'ACTIVE',
    },
  });

  useEffect(() => {
    if (!open) return;
    void userService
      .searchUsers({ page: 0, size: 50, status: 'ACTIVE' })
      .then((res) => setUsers(res.content))
      .catch(() => setUsers([]));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (team) {
      reset({
        organizationId: team.organizationId,
        name: team.name,
        description: team.description ?? '',
        leaderId: team.leaderId ?? '',
        status: team.status,
      });
    } else {
      reset({
        organizationId: defaultOrganizationId ?? organizations[0]?.id ?? '',
        name: '',
        description: '',
        leaderId: '',
        status: 'ACTIVE',
      });
    }
  }, [open, team, defaultOrganizationId, organizations, reset]);

  const onSubmit = async (values: TeamFormValues) => {
    try {
      const saved =
        isEditing && team
          ? await teamService.updateTeam(team.id, {
              name: values.name,
              description: values.description,
              status: values.status,
              leaderId: values.leaderId || null,
            })
          : await teamService.createTeam({
              organizationId: values.organizationId,
              name: values.name,
              description: values.description,
              leaderId: values.leaderId || undefined,
            });

      toast.success(
        isEditing ? 'Đã cập nhật nhóm' : 'Đã tạo nhóm',
        `${saved.name} đã sẵn sàng trong ${saved.organizationName}.`,
      );
      onSuccess(saved);
      onClose();
    } catch (err) {
      const message = err instanceof ApiClientError ? err.message : 'Không thể lưu thông tin nhóm.';
      toast.error('Thao tác thất bại', message);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={isEditing ? 'Chỉnh sửa Nhóm' : 'Tạo Nhóm'}
      description={
        isEditing
          ? 'Cập nhật thông tin nhóm, trưởng nhóm và trạng thái vận hành.'
          : 'Tạo một nhóm kỹ thuật mới thuộc phạm vi của tổ chức.'
      }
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
            form="team-form"
            disabled={isSubmitting}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-[#4F46E5] px-4 text-[13px] font-medium text-white hover:bg-[#4338CA] disabled:opacity-60"
          >
            {isSubmitting ? 'Đang lưu...' : isEditing ? 'Lưu thay đổi' : 'Tạo nhóm'}
          </button>
        </>
      }
    >
      <form id="team-form" onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
        {!isEditing && (
          <div>
            <label
              htmlFor="team-org"
              className="mb-1.5 block text-[13px] font-medium text-[#182230]"
            >
              Tổ chức <span className="text-rose-500">*</span>
            </label>
            <select
              id="team-org"
              {...register('organizationId')}
              className="h-9 w-full rounded-lg border border-[#E6E9F0] bg-white px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
            {errors.organizationId && (
              <p className="mt-1 text-[12px] text-rose-600">{errors.organizationId.message}</p>
            )}
          </div>
        )}

        <div>
          <label htmlFor="team-name" className="mb-1.5 block text-[13px] font-medium text-[#182230]">
            Tên nhóm <span className="text-rose-500">*</span>
          </label>
          <input
            id="team-name"
            type="text"
            placeholder="vd: Nhóm Định danh & Xác thực"
            {...register('name')}
            className="h-9 w-full rounded-lg border border-[#E6E9F0] px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
          />
          {errors.name && <p className="mt-1 text-[12px] text-rose-600">{errors.name.message}</p>}
        </div>

        <div>
          <label
            htmlFor="team-leader"
            className="mb-1.5 block text-[13px] font-medium text-[#182230]"
          >
            Trưởng nhóm
          </label>
          <select
            id="team-leader"
            {...register('leaderId')}
            className="h-9 w-full rounded-lg border border-[#E6E9F0] bg-white px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
          >
            <option value="">Chưa phân công</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName} ({getStatusLabel(u.role)})
              </option>
            ))}
          </select>
        </div>

        {isEditing && (
          <div>
            <label
              htmlFor="team-status"
              className="mb-1.5 block text-[13px] font-medium text-[#182230]"
            >
              Trạng thái nhóm
            </label>
            <select
              id="team-status"
              {...register('status')}
              className="h-9 w-full rounded-lg border border-[#E6E9F0] bg-white px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
            >
              <option value="ACTIVE">Hoạt động</option>
              <option value="ON_HOLD">Tạm hoãn</option>
              <option value="ARCHIVED">Đã lưu trữ</option>
            </select>
          </div>
        )}

        <div>
          <label
            htmlFor="team-description"
            className="mb-1.5 block text-[13px] font-medium text-[#182230]"
          >
            Mô tả
          </label>
          <textarea
            id="team-description"
            rows={3}
            placeholder="Mô tả trách nhiệm và phạm vi phụ trách của nhóm..."
            {...register('description')}
            className="w-full rounded-lg border border-[#E6E9F0] px-3 py-2 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
          />
          {errors.description && (
            <p className="mt-1 text-[12px] text-rose-600">{errors.description.message}</p>
          )}
        </div>
      </form>
    </ModalDialog>
  );
}

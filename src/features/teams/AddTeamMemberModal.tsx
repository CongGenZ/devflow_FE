import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ModalDialog } from '@/components/common/ModalDialog';
import { useToast } from '@/hooks/useToast';
import { ApiClientError } from '@/services/httpClient';
import { teamService } from '@/services/teamService';
import { organizationService } from '@/services/organizationService';
import type { TeamMember, TeamRole } from '@/types/team';
import type { OrganizationMember } from '@/types/organization';
import { addTeamMemberSchema } from '@/utils/validation';

interface AddTeamMemberModalProps {
  open: boolean;
  onClose: () => void;
  teamId: string;
  teamName: string;
  /** Team members must already belong to this organization. */
  organizationId: string;
  existingMemberIds: string[];
  /** Only organization OWNER / ADMIN may assign TEAM_LEAD. */
  canAssignLead: boolean;
  onSuccess: (member: TeamMember) => void;
}

interface AddTeamMemberValues {
  userId: string;
  role: TeamRole;
}

export function AddTeamMemberModal({
  open,
  onClose,
  teamId,
  teamName,
  organizationId,
  existingMemberIds,
  canAssignLead,
  onSuccess,
}: AddTeamMemberModalProps) {
  const toast = useToast();
  const [candidates, setCandidates] = useState<OrganizationMember[]>([]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddTeamMemberValues>({
    resolver: zodResolver(addTeamMemberSchema),
    defaultValues: { userId: '', role: 'MEMBER' },
  });

  useEffect(() => {
    if (!open) return;
    void organizationService
      .listMembers(organizationId, 'ACTIVE')
      .then((members) => {
        const available = members.filter((m) => !existingMemberIds.includes(m.userId));
        setCandidates(available);
        reset({ userId: available[0]?.userId ?? '', role: 'MEMBER' });
      })
      .catch(() => setCandidates([]));
    // existingMemberIds is only needed when the modal opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, organizationId, reset]);

  const onSubmit = async (values: AddTeamMemberValues) => {
    try {
      const added = await teamService.addTeamMember(teamId, values);
      toast.success('Đã thêm thành viên nhóm', `${added.fullName} đã tham gia ${teamName}.`);
      onSuccess(added);
      onClose();
    } catch (err) {
      const message = err instanceof ApiClientError ? err.message : 'Không thể thêm thành viên vào nhóm.';
      toast.error('Không thể thêm thành viên', message);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Thêm thành viên vào nhóm"
      description={`Phân công một thành viên đang hoạt động vào ${teamName}.`}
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
            form="add-team-member-form"
            disabled={isSubmitting}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-[#4F46E5] px-4 text-[13px] font-medium text-white hover:bg-[#4338CA] disabled:opacity-60"
          >
            {isSubmitting ? 'Đang thêm...' : 'Phân công thành viên'}
          </button>
        </>
      }
    >
      <form
        id="add-team-member-form"
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        className="space-y-4"
      >
        <div>
          <label
            htmlFor="team-member-user"
            className="mb-1.5 block text-[13px] font-medium text-[#182230]"
          >
            Người dùng <span className="text-rose-500">*</span>
          </label>
          <select
            id="team-member-user"
            {...register('userId')}
            className="h-9 w-full rounded-lg border border-[#E6E9F0] bg-white px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
          >
            {candidates.length === 0 && (
              <option value="">Không còn thành viên tổ chức nào để thêm</option>
            )}
            {candidates.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.fullName} — {m.email}
              </option>
            ))}
          </select>
          {errors.userId && (
            <p className="mt-1 text-[12px] text-rose-600">{errors.userId.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="team-member-role"
            className="mb-1.5 block text-[13px] font-medium text-[#182230]"
          >
            Vai trò trong nhóm
          </label>
          <select
            id="team-member-role"
            {...register('role')}
            className="h-9 w-full rounded-lg border border-[#E6E9F0] bg-white px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
          >
            <option value="MEMBER">Thành viên</option>
            {canAssignLead && <option value="TEAM_LEAD">Trưởng nhóm</option>}
          </select>
        </div>
      </form>
    </ModalDialog>
  );
}

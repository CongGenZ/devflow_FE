import { ArrowLeft, Pencil, Shield, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ActionMenu } from '@/components/common/ActionMenu';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge, getStatusLabel } from '@/components/common/StatusBadge';
import { UserAvatar } from '@/components/common/UserAvatar';
import { AddTeamMemberModal } from '@/features/teams/AddTeamMemberModal';
import { TeamFormModal } from '@/features/teams/TeamFormModal';
import { useAppContext } from '@/hooks/useAppContext';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { usePermissions } from '@/hooks/usePermissions';
import { useToast } from '@/hooks/useToast';
import { ROUTES } from '@/routes/routes';
import { normalizeAxiosError } from '@/services/httpClient';
import { teamService } from '@/services/teamService';
import type { TeamMember, TeamRole } from '@/types/team';
import { formatDate } from '@/utils/format';

export function TeamDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { currentUser, workspaceOptions, dataVersion, bumpDataVersion } = useAppContext();
  const perms = usePermissions();

  const [editOpen, setEditOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [removingMember, setRemovingMember] = useState<TeamMember | null>(null);
  const [removing, setRemoving] = useState(false);

  const teamRes = useAsyncResource(() => teamService.getTeamById(id), [id, dataVersion]);
  const membersRes = useAsyncResource(() => teamService.listTeamMembers(id), [id, dataVersion]);

  const team = teamRes.data;

  const handleRoleToggle = async (member: TeamMember, role: TeamRole) => {
    try {
      await teamService.updateTeamMember(id, member.userId, { role });
      toast.success(
        'Đã cập nhật vai trò nhóm',
        `${member.fullName} hiện là ${getStatusLabel(role)}.`,
      );
      bumpDataVersion();
    } catch (err) {
      toast.error('Cập nhật thành viên thất bại', normalizeAxiosError(err).message);
    }
  };

  const handleRemove = async () => {
    if (!removingMember) return;
    setRemoving(true);
    try {
      await teamService.removeTeamMember(id, removingMember.userId);
      toast.success('Đã gỡ thành viên', `${removingMember.fullName} đã được gỡ khỏi ${team?.name}.`);
      setRemovingMember(null);
      bumpDataVersion();
    } catch (err) {
      toast.error('Không thể gỡ thành viên', normalizeAxiosError(err).message);
    } finally {
      setRemoving(false);
    }
  };

  if (teamRes.loading && !team) {
    return <LoadingState variant="table" rows={5} />;
  }

  if (teamRes.error || !team) {
    return (
      <ErrorState
        title="Nhóm không khả dụng"
        message={teamRes.error ?? 'Không tìm thấy nhóm được yêu cầu.'}
        onRetry={() => navigate(ROUTES.TEAMS)}
      />
    );
  }

  const orgRole = perms.orgRoleOf(team.organizationId);
  const teamRole = team.currentUserRole;

  const columns: DataTableColumn<TeamMember>[] = [
    {
      key: 'fullName',
      header: 'Thành viên',
      render: (m) => (
        <div className="flex items-center gap-3">
          <UserAvatar name={m.fullName} src={m.avatarUrl} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium text-[#182230]">{m.fullName}</p>
            <p className="truncate text-[12px] text-[#667085]">{m.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Vai trò nhóm',
      render: (m) => <StatusBadge status={m.role} />,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (m) => <StatusBadge status={m.status} />,
    },
    {
      key: 'joinedAt',
      header: 'Ngày tham gia',
      render: (m) => (
        <span className="text-[12px] text-[#667085] tabular-nums">{formatDate(m.joinedAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (m) => {
        const isSelf = m.userId === currentUser?.id;
        const canRemove = perms.canRemoveTeamMember(orgRole, teamRole, m.role);
        const items = [
          ...(perms.canAssignTeamLead(orgRole)
            ? [
                {
                  id: 'role',
                  label: m.role === 'TEAM_LEAD' ? 'Đặt làm Thành viên' : 'Chỉ định làm Trưởng nhóm',
                  icon: <Shield className="h-3.5 w-3.5" />,
                  onClick: () =>
                    void handleRoleToggle(m, m.role === 'TEAM_LEAD' ? 'MEMBER' : 'TEAM_LEAD'),
                },
              ]
            : []),
          ...(canRemove || isSelf
            ? [
                {
                  id: 'remove',
                  label: isSelf && !canRemove ? 'Rời khỏi nhóm' : 'Gỡ khỏi nhóm',
                  icon: <Trash2 className="h-3.5 w-3.5" />,
                  danger: true,
                  onClick: () => setRemovingMember(m),
                },
              ]
            : []),
        ];
        if (items.length === 0) return null;
        return <ActionMenu ariaLabel={`Thao tác cho ${m.fullName}`} items={items} />;
      },
    },
  ];

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => navigate(ROUTES.TEAMS)}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#667085] transition-colors hover:text-[#182230]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Quay lại danh sách Nhóm</span>
      </button>

      <PageHeader
        title={team.name}
        description={team.description ?? 'Danh sách thành viên và cấu hình vai trò trong nhóm kỹ thuật.'}
        meta={<StatusBadge status={team.status} />}
        actions={
          <>
            {perms.canEditTeam(orgRole, teamRole) && (
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E6E9F0] bg-white px-3 text-[13px] font-medium text-[#182230] hover:bg-[#F7F8FC]"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Chỉnh sửa nhóm</span>
              </button>
            )}
            {perms.canAddTeamMember(orgRole, teamRole) && (
              <button
                type="button"
                onClick={() => setAddMemberOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 text-[13px] font-medium text-white hover:bg-[#4338CA]"
              >
                <UserPlus className="h-4 w-4" />
                <span>Thêm thành viên</span>
              </button>
            )}
          </>
        }
      />

      {/* Team metadata strip */}
      <div className="grid grid-cols-1 divide-y divide-[#E6E9F0] overflow-hidden rounded-xl border border-[#E6E9F0] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">
            Tổ chức trực thuộc
          </p>
          <Link
            to={`/organizations/${team.organizationId}`}
            className="mt-1 inline-block text-[13px] font-semibold text-[#4F46E5] hover:underline"
          >
            {team.organizationName}
          </Link>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">
            Trưởng nhóm
          </p>
          <p className="mt-1 text-[13px] font-medium text-[#182230]">
            {team.leaderName ?? 'Chưa phân công'}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">
            Số lượng thành viên
          </p>
          <p className="mt-1 text-[15px] font-semibold text-[#182230] tabular-nums">
            {team.memberCount}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E6E9F0] bg-white">
        <div className="border-b border-[#E6E9F0] px-5 py-3.5">
          <h2 className="text-[14px] font-semibold text-[#182230]">Danh sách thành viên nhóm</h2>
        </div>

        <DataTable
          data={membersRes.data ?? []}
          columns={columns}
          rowKey={(m) => m.userId}
          loading={membersRes.loading}
          error={membersRes.error}
          onRetry={() => void membersRes.reload()}
          emptyTitle="Chưa có thành viên nào"
          emptyDescription="Phân công thành viên từ tổ chức trực thuộc để xây dựng nhóm này."
        />
      </div>

      <TeamFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        team={team}
        organizations={workspaceOptions}
        onSuccess={() => bumpDataVersion()}
      />

      <AddTeamMemberModal
        open={addMemberOpen}
        onClose={() => setAddMemberOpen(false)}
        teamId={team.id}
        teamName={team.name}
        organizationId={team.organizationId}
        existingMemberIds={(membersRes.data ?? []).map((m) => m.userId)}
        canAssignLead={perms.canAssignTeamLead(orgRole)}
        onSuccess={() => bumpDataVersion()}
      />

      <ConfirmDialog
        open={Boolean(removingMember)}
        onClose={() => setRemovingMember(null)}
        onConfirm={handleRemove}
        loading={removing}
        title={
          removingMember?.userId === currentUser?.id
            ? 'Rời khỏi nhóm này?'
            : `Gỡ ${removingMember?.fullName}?`
        }
        description="Người dùng vẫn thuộc tổ chức nhưng sẽ bị gỡ khỏi danh sách thành viên của nhóm này."
        confirmLabel="Gỡ thành viên"
      />
    </div>
  );
}


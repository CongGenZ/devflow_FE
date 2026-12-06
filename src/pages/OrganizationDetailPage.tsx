import {
  ArrowLeft,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
  UsersRound,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ActionMenu } from '@/components/common/ActionMenu';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge, getStatusLabel } from '@/components/common/StatusBadge';
import { UserAvatar } from '@/components/common/UserAvatar';
import { AddOrgMemberModal } from '@/features/organizations/AddOrgMemberModal';
import { OrganizationFormModal } from '@/features/organizations/OrganizationFormModal';
import { TeamFormModal } from '@/features/teams/TeamFormModal';
import { useAppContext } from '@/hooks/useAppContext';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { usePermissions } from '@/hooks/usePermissions';
import { useToast } from '@/hooks/useToast';
import { ROUTES } from '@/routes/routes';
import { normalizeAxiosError } from '@/services/httpClient';
import { organizationService } from '@/services/organizationService';
import { teamService } from '@/services/teamService';
import type { OrganizationMember, OrganizationRole } from '@/types/organization';
import type { Team } from '@/types/team';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';

export function OrganizationDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { currentUser, dataVersion, bumpDataVersion } = useAppContext();
  const perms = usePermissions();

  const [activeTab, setActiveTab] = useState<'members' | 'teams'>('members');
  const [editOpen, setEditOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [createTeamOpen, setCreateTeamOpen] = useState(false);
  const [removingMember, setRemovingMember] = useState<OrganizationMember | null>(null);
  const [removing, setRemoving] = useState(false);

  const orgRes = useAsyncResource(
    () => organizationService.getOrganizationById(id),
    [id, dataVersion],
  );
  const membersRes = useAsyncResource(
    () => organizationService.listMembers(id),
    [id, dataVersion],
  );
  const teamsRes = useAsyncResource(
    () => teamService.listTeams({ organizationId: id, page: 0, size: 50 }),
    [id, dataVersion],
  );

  const org = orgRes.data;

  const handleRoleChange = async (member: OrganizationMember, role: OrganizationRole) => {
    try {
      await organizationService.updateMember(id, member.userId, { role });
      toast.success('Đã cập nhật vai trò', `${member.fullName} hiện là ${getStatusLabel(role)}.`);
      bumpDataVersion();
    } catch (err) {
      toast.error('Cập nhật vai trò thất bại', normalizeAxiosError(err).message);
    }
  };

  const handleRemoveMember = async () => {
    if (!removingMember) return;
    setRemoving(true);
    try {
      await organizationService.removeMember(id, removingMember.userId);
      const leftSelf = removingMember.userId === currentUser?.id;
      toast.success(
        leftSelf ? 'Đã rời tổ chức' : 'Đã gỡ thành viên',
        leftSelf
          ? `Bạn không còn là thành viên của ${org?.name ?? 'tổ chức'}.`
          : `${removingMember.fullName} đã được gỡ khỏi tổ chức.`,
      );
      setRemovingMember(null);
      bumpDataVersion();
      if (leftSelf) navigate(ROUTES.ORGANIZATIONS);
    } catch (err) {
      toast.error('Không thể gỡ thành viên', normalizeAxiosError(err).message);
    } finally {
      setRemoving(false);
    }
  };

  if (orgRes.loading && !org) {
    return <LoadingState variant="table" rows={5} />;
  }

  if (orgRes.error || !org) {
    return (
      <ErrorState
        title="Tổ chức không khả dụng"
        message={orgRes.error ?? 'Không tìm thấy tổ chức được yêu cầu.'}
        onRetry={() => navigate(ROUTES.ORGANIZATIONS)}
      />
    );
  }

  const orgRole = org.currentUserRole;

  const memberColumns: DataTableColumn<OrganizationMember>[] = [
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
      header: 'Vai trò tổ chức',
      render: (m) => <StatusBadge status={m.role} />,
    },
    {
      key: 'status',
      header: 'Tư cách thành viên',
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
        if (m.role === 'OWNER') {
          return <span className="text-[11px] font-medium text-[#667085]">Chủ sở hữu chính</span>;
        }
        const isSelf = m.userId === currentUser?.id;
        const canManage = perms.canManageOrgMember(orgRole, m.role);
        const items = [
          ...(perms.canGrantOrgAdmin(orgRole)
            ? [
                {
                  id: 'toggle-admin',
                  label: m.role === 'ADMIN' ? 'Chuyển thành Thành viên' : 'Thăng cấp Quản trị viên',
                  onClick: () =>
                    void handleRoleChange(m, m.role === 'ADMIN' ? 'MEMBER' : 'ADMIN'),
                },
              ]
            : []),
          ...(canManage || isSelf
            ? [
                {
                  id: 'remove',
                  label: isSelf && !canManage ? 'Rời khỏi tổ chức' : 'Gỡ khỏi tổ chức',
                  icon: <Trash2 className="h-3.5 w-3.5" />,
                  danger: true,
                  onClick: () => setRemovingMember(m),
                },
              ]
            : []),
        ];
        if (items.length === 0) return null;
        return <ActionMenu ariaLabel={`Thao tác thành viên cho ${m.fullName}`} items={items} />;
      },
    },
  ];

  const teamColumns: DataTableColumn<Team>[] = [
    {
      key: 'name',
      header: 'Nhóm',
      render: (team) => (
        <div>
          <p className="font-medium text-[#182230]">{team.name}</p>
          <p className="truncate text-[12px] text-[#667085]">{team.description ?? '—'}</p>
        </div>
      ),
    },
    {
      key: 'leader',
      header: 'Trưởng nhóm',
      render: (team) =>
        team.leaderName ? (
          <div className="flex items-center gap-2">
            <UserAvatar name={team.leaderName} size="xs" />
            <span>{team.leaderName}</span>
          </div>
        ) : (
          <span className="text-[#667085]">Chưa phân công</span>
        ),
    },
    {
      key: 'memberCount',
      header: 'Thành viên',
      align: 'right',
      render: (team) => <span className="font-medium tabular-nums">{team.memberCount}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (team) => <StatusBadge status={team.status} />,
    },
  ];

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => navigate(ROUTES.ORGANIZATIONS)}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#667085] transition-colors hover:text-[#182230]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Quay lại danh sách Tổ chức</span>
      </button>

      <PageHeader
        title={org.name}
        description={org.description ?? 'Chưa có mô tả cho không gian làm việc này.'}
        meta={<StatusBadge status={org.status} />}
        actions={
          <>
            {perms.canEditOrganization(orgRole) && (
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E6E9F0] bg-white px-3 text-[13px] font-medium text-[#182230] hover:bg-[#F7F8FC]"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Chỉnh sửa</span>
              </button>
            )}
            {activeTab === 'members' ? (
              perms.canAddOrgMember(orgRole) && (
              <button
                type="button"
                onClick={() => setAddMemberOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 text-[13px] font-medium text-white hover:bg-[#4338CA]"
              >
                <UserPlus className="h-4 w-4" />
                <span>Thêm thành viên</span>
              </button>
              )
            ) : (
              perms.canCreateTeam(orgRole) && (
              <button
                type="button"
                onClick={() => setCreateTeamOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 text-[13px] font-medium text-white hover:bg-[#4338CA]"
              >
                <Plus className="h-4 w-4" />
                <span>Tạo nhóm</span>
              </button>
              )
            )}
          </>
        }
      />

      {/* Unified metadata summary strip */}
      <div className="grid grid-cols-2 divide-y divide-[#E6E9F0] overflow-hidden rounded-xl border border-[#E6E9F0] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">Slug</p>
          <p className="mt-1 font-mono text-[13px] font-medium text-[#182230]">{org.slug}</p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">Chủ sở hữu</p>
          <p className="mt-1 text-[13px] font-medium text-[#182230]">{org.ownerName}</p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">
            Tổng thành viên
          </p>
          <p className="mt-1 text-[15px] font-semibold text-[#182230] tabular-nums">
            {org.memberCount}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">
            Nhóm hoạt động
          </p>
          <p className="mt-1 text-[15px] font-semibold text-[#182230] tabular-nums">
            {org.teamCount}
          </p>
        </div>
      </div>

      {/* Tabs + Table container */}
      <div className="overflow-hidden rounded-xl border border-[#E6E9F0] bg-white">
        <div className="flex items-center gap-6 border-b border-[#E6E9F0] px-5">
          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={cn(
              'inline-flex items-center gap-2 border-b-2 py-3 text-[13px] font-medium transition-colors',
              activeTab === 'members'
                ? 'border-[#4F46E5] text-[#4F46E5]'
                : 'border-transparent text-[#667085] hover:text-[#182230]',
            )}
          >
            <Users className="h-4 w-4" />
            <span>Thành viên</span>
            <span className="rounded bg-[#F2F4F7] px-1.5 py-0.5 text-[11px] text-[#475467] tabular-nums">
              {membersRes.data?.length ?? 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('teams')}
            className={cn(
              'inline-flex items-center gap-2 border-b-2 py-3 text-[13px] font-medium transition-colors',
              activeTab === 'teams'
                ? 'border-[#4F46E5] text-[#4F46E5]'
                : 'border-transparent text-[#667085] hover:text-[#182230]',
            )}
          >
            <UsersRound className="h-4 w-4" />
            <span>Nhóm</span>
            <span className="rounded bg-[#F2F4F7] px-1.5 py-0.5 text-[11px] text-[#475467] tabular-nums">
              {teamsRes.data?.content.length ?? 0}
            </span>
          </button>
        </div>

        {activeTab === 'members' ? (
          <DataTable
            data={membersRes.data ?? []}
            columns={memberColumns}
            rowKey={(m) => m.userId}
            loading={membersRes.loading}
            error={membersRes.error}
            onRetry={() => void membersRes.reload()}
            emptyTitle="Chưa có thành viên nào"
            emptyDescription="Thêm người dùng DevFlow hiện có qua email để cộng tác trong tổ chức này."
          />
        ) : (
          <DataTable
            data={teamsRes.data?.content ?? []}
            columns={teamColumns}
            rowKey={(t) => t.id}
            loading={teamsRes.loading}
            error={teamsRes.error}
            onRetry={() => void teamsRes.reload()}
            onRowClick={(t) => navigate(`/teams/${t.id}`)}
            emptyTitle="Chưa có nhóm nào trong tổ chức này"
            emptyDescription="Tạo nhóm kỹ thuật để sắp xếp nhân sự và phân công trưởng nhóm."
          />
        )}
      </div>

      <OrganizationFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        organization={org}
        canEditStatus={perms.canChangeOrganizationStatus}
        onSuccess={() => bumpDataVersion()}
      />

      <AddOrgMemberModal
        open={addMemberOpen}
        onClose={() => setAddMemberOpen(false)}
        organizationId={org.id}
        organizationName={org.name}
        onSuccess={() => bumpDataVersion()}
      />

      <TeamFormModal
        open={createTeamOpen}
        onClose={() => setCreateTeamOpen(false)}
        organizations={[org]}
        defaultOrganizationId={org.id}
        onSuccess={() => bumpDataVersion()}
      />

      <ConfirmDialog
        open={Boolean(removingMember)}
        onClose={() => setRemovingMember(null)}
        onConfirm={handleRemoveMember}
        loading={removing}
        title={
          removingMember?.userId === currentUser?.id
            ? 'Rời khỏi tổ chức này?'
            : `Gỡ ${removingMember?.fullName}?`
        }
        description="Thành viên này sẽ mất quyền truy cập vào tổ chức và các nhóm kỹ thuật trực thuộc."
        confirmLabel="Gỡ thành viên"
      />
    </div>
  );
}


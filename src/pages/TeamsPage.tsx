import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActionMenu } from '@/components/common/ActionMenu';
import { AvatarGroup } from '@/components/common/AvatarGroup';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { UserAvatar } from '@/components/common/UserAvatar';
import { TeamFormModal } from '@/features/teams/TeamFormModal';
import { useAppContext } from '@/hooks/useAppContext';
import { usePermissions } from '@/hooks/usePermissions';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/hooks/useToast';
import { normalizeAxiosError } from '@/services/httpClient';
import { teamService } from '@/services/teamService';
import type { SortDirection } from '@/types/common';
import type { Team, TeamStatus } from '@/types/team';
import { formatDate } from '@/utils/format';

export function TeamsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { activeWorkspaceId, workspaceOptions, dataVersion, bumpDataVersion } = useAppContext();
  const perms = usePermissions();
  const teamCreatableOrgs = workspaceOptions.filter((o) => perms.canCreateTeam(o.currentUserRole));

  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebounce(keyword, 220);
  const [orgFilter, setOrgFilter] = useState<string>(
    activeWorkspaceId === 'ALL' ? 'ALL' : activeWorkspaceId,
  );
  const [statusFilter, setStatusFilter] = useState<TeamStatus | 'ALL'>('ALL');
  const [sortField, setSortField] = useState<keyof Team>('createdAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [page, setPage] = useState(0);
  const pageSize = 8;

  const [formOpen, setFormOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Team | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { data, loading, error, reload } = useAsyncResource(
    () =>
      teamService.listTeams({
        organizationId: orgFilter === 'ALL' ? undefined : orgFilter,
        keyword: debouncedKeyword,
        status: statusFilter,
        page,
        size: pageSize,
        sortField,
        sortDirection,
      }),
    [orgFilter, debouncedKeyword, statusFilter, page, sortField, sortDirection, dataVersion],
  );

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await teamService.deleteTeam(deleteTarget.id);
      toast.success('Đã xóa nhóm', `${deleteTarget.name} đã bị xóa vĩnh viễn.`);
      setDeleteTarget(null);
      bumpDataVersion();
    } catch (err) {
      toast.error('Không thể xóa nhóm', normalizeAxiosError(err).message);
    } finally {
      setDeleting(false);
    }
  };

  const columns: DataTableColumn<Team>[] = [
    {
      key: 'name',
      header: 'Nhóm',
      sortable: true,
      sortField: 'name',
      render: (team) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-[#182230]">{team.name}</p>
          <p className="truncate text-[11px] text-[#667085]">{team.organizationName}</p>
        </div>
      ),
    },
    {
      key: 'leaderName',
      header: 'Trưởng nhóm',
      sortable: true,
      sortField: 'leaderName',
      render: (team) =>
        team.leaderName ? (
          <div className="flex items-center gap-2">
            <UserAvatar name={team.leaderName} src={team.leaderAvatarUrl} size="xs" />
            <span className="font-medium text-[#182230]">{team.leaderName}</span>
          </div>
        ) : (
          <span className="text-[12px] italic text-[#667085]">Chưa phân công</span>
        ),
    },
    {
      key: 'memberCount',
      header: 'Thành viên',
      sortable: true,
      sortField: 'memberCount',
      render: (team) => (
        <div className="flex items-center gap-2.5">
          <AvatarGroup
            members={team.membersPreview.map((m) => ({
              id: m.userId,
              name: m.fullName,
              avatarUrl: m.avatarUrl,
            }))}
            totalCount={team.memberCount}
            maxVisible={3}
            size="xs"
          />
          <span className="text-[12px] font-medium text-[#667085] tabular-nums">
            {team.memberCount}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      sortable: true,
      sortField: 'status',
      render: (team) => <StatusBadge status={team.status} />,
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      sortable: true,
      sortField: 'createdAt',
      render: (team) => (
        <span className="text-[12px] text-[#667085] tabular-nums">{formatDate(team.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (team) => (
        <ActionMenu
          ariaLabel={`Thao tác cho ${team.name}`}
          items={[
            {
              id: 'open',
              label: 'Quản lý thành viên',
              icon: <ExternalLink className="h-3.5 w-3.5" />,
              onClick: () => navigate(`/teams/${team.id}`),
            },
            ...(perms.canEditTeam(perms.orgRoleOf(team.organizationId), team.currentUserRole)
              ? [
                {
                  id: 'edit',
                  label: 'Chỉnh sửa nhóm',
                  icon: <Pencil className="h-3.5 w-3.5" />,
                  onClick: () => {
                    setEditingTeam(team);
                    setFormOpen(true);
                  },
                },
                ]
              : []),
            ...(perms.canDeleteTeam(perms.orgRoleOf(team.organizationId))
              ? [
                {
                  id: 'delete',
                  label: 'Xóa nhóm',
                  icon: <Trash2 className="h-3.5 w-3.5" />,
                  danger: true,
                  onClick: () => setDeleteTarget(team),
                },
                ]
              : []),
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Nhóm"
        description="Điều phối các nhóm kỹ thuật, bổ nhiệm trưởng nhóm và quản lý cơ cấu thành viên."
        actions={
          teamCreatableOrgs.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setEditingTeam(null);
                setFormOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#4338CA]"
            >
              <Plus className="h-4 w-4" />
              <span>Tạo nhóm</span>
            </button>
          )
        }
      />

      <div className="overflow-hidden rounded-xl border border-[#E6E9F0] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E6E9F0] px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <SearchInput
            value={keyword}
            onChange={(val) => {
              setKeyword(val);
              setPage(0);
            }}
            placeholder="Tìm nhóm, tổ chức hoặc trưởng nhóm..."
            className="w-full lg:max-w-sm"
          />

          <div className="flex flex-wrap items-center gap-2">
            <FilterDropdown
              label="Tổ chức"
              value={orgFilter}
              onChange={(val) => {
                setOrgFilter(val);
                setPage(0);
              }}
              options={[
                { label: 'Tất cả', value: 'ALL' },
                ...workspaceOptions.map((o) => ({ label: o.name, value: o.id })),
              ]}
            />
            <FilterDropdown
              label="Trạng thái"
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                setPage(0);
              }}
              options={[
                { label: 'Tất cả', value: 'ALL' },
                { label: 'Hoạt động', value: 'ACTIVE' },
                { label: 'Tạm hoãn', value: 'ON_HOLD' },
                { label: 'Đã lưu trữ', value: 'ARCHIVED' },
              ]}
            />
          </div>
        </div>

        <DataTable
          data={data?.content ?? []}
          columns={columns}
          rowKey={(team) => team.id}
          loading={loading}
          error={error}
          onRetry={() => void reload()}
          sortField={String(sortField)}
          sortDirection={sortDirection}
          onSortChange={(field, direction) => {
            setSortField(field as keyof Team);
            setSortDirection(direction);
          }}
          onRowClick={(team) => navigate(`/teams/${team.id}`)}
          emptyTitle="Không tìm thấy nhóm nào"
          emptyDescription="Thử điều chỉnh bộ lọc tổ chức, trạng thái hoặc tạo nhóm mới."
          pagination={
            data
              ? {
                  page: data.page,
                  size: data.size,
                  totalElements: data.totalElements,
                  totalPages: data.totalPages,
                  onPageChange: setPage,
                }
              : undefined
          }
        />
      </div>

      <TeamFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTeam(null);
        }}
        team={editingTeam}
        organizations={editingTeam ? workspaceOptions : teamCreatableOrgs}
        defaultOrganizationId={orgFilter !== 'ALL' ? orgFilter : undefined}
        onSuccess={() => bumpDataVersion()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Xóa ${deleteTarget?.name}?`}
        description="Thao tác này sẽ xóa vĩnh viễn nhóm và gỡ bỏ toàn bộ phân công thành viên."
        confirmLabel="Xóa nhóm"
      />
    </div>
  );
}


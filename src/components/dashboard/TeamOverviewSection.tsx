import { ArrowRight, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActionMenu } from '@/components/common/ActionMenu';
import { AvatarGroup } from '@/components/common/AvatarGroup';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { UserAvatar } from '@/components/common/UserAvatar';
import { TeamFormModal } from '@/features/teams/TeamFormModal';
import { useAppContext } from '@/hooks/useAppContext';
import { useToast } from '@/hooks/useToast';
import { ROUTES } from '@/routes/routes';
import { normalizeAxiosError } from '@/services/httpClient';
import { teamService } from '@/services/teamService';
import type { SortDirection } from '@/types/common';
import type { Team, TeamStatus } from '@/types/team';

interface TeamOverviewSectionProps {
  teams: Team[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onOpenCreateTeam?: () => void;
}

export function TeamOverviewSection({
  teams,
  loading,
  error,
  onRetry,
  onOpenCreateTeam,
}: TeamOverviewSectionProps) {
  const navigate = useNavigate();
  const toast = useToast();
  const { workspaceOptions, bumpDataVersion } = useAppContext();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TeamStatus | 'ALL'>('ALL');
  const [sortField, setSortField] = useState<keyof Team>('memberCount');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [page, setPage] = useState(0);
  const pageSize = 5;

  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Team | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teams
      .filter((team) => {
        if (statusFilter !== 'ALL' && team.status !== statusFilter) return false;
        if (!q) return true;
        return (
          team.name.toLowerCase().includes(q) ||
          team.organizationName.toLowerCase().includes(q) ||
          (team.leaderName ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aVal = a[sortField];
        const bVal = b[sortField];
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
        }
        const aStr = String(aVal ?? '').toLowerCase();
        const bStr = String(bVal ?? '').toLowerCase();
        if (aStr < bStr) return sortDirection === 'asc' ? -1 : 1;
        if (aStr > bStr) return sortDirection === 'asc' ? 1 : -1;
        return 0;
      });
  }, [teams, search, statusFilter, sortField, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageData = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await teamService.deleteTeam(deleteTarget.id);
      toast.success('Đã xóa nhóm', `${deleteTarget.name} đã được gỡ bỏ.`);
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
            <span className="truncate font-medium text-[#182230]">{team.leaderName}</span>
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
              roleLabel: m.role === 'TEAM_LEAD' ? 'Trưởng nhóm' : 'Thành viên',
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
      key: 'actions',
      header: '',
      align: 'right',
      render: (team) => (
        <ActionMenu
          ariaLabel={`Thao tác cho ${team.name}`}
          items={[
            {
              id: 'open',
              label: 'Xem danh sách thành viên',
              icon: <ExternalLink className="h-3.5 w-3.5" />,
              onClick: () => navigate(`/teams/${team.id}`),
            },
            {
              id: 'edit',
              label: 'Chỉnh sửa nhóm',
              icon: <Pencil className="h-3.5 w-3.5" />,
              onClick: () => setEditingTeam(team),
            },
            {
              id: 'delete',
              label: 'Xóa nhóm',
              icon: <Trash2 className="h-3.5 w-3.5" />,
              danger: true,
              onClick: () => setDeleteTarget(team),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <section
      aria-labelledby="team-overview-heading"
      className="overflow-hidden rounded-xl border border-[#E6E9F0] bg-white"
    >
      <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 id="team-overview-heading" className="text-[15px] font-semibold text-[#182230]">
              Tổng quan Nhóm
            </h2>
            <span className="rounded-md border border-[#E6E9F0] bg-[#F7F8FC] px-1.5 py-0.5 text-[11px] font-medium text-[#667085] tabular-nums">
              {teams.length}
            </span>
          </div>
          <p className="mt-0.5 text-[12px] text-[#667085]">
            Các nhóm kỹ thuật hoạt động, người phụ trách và quy mô nhân sự
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(ROUTES.TEAMS)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E6E9F0] bg-white px-2.5 text-[12px] font-medium text-[#182230] transition-colors hover:bg-[#F7F8FC]"
          >
            <span>Tất cả nhóm</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#667085]" />
          </button>
          {onOpenCreateTeam && (
            <button
              type="button"
              onClick={onOpenCreateTeam}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E6E9F0] bg-white px-3 text-[12px] font-medium text-[#182230] transition-colors hover:bg-[#F7F8FC]"
            >
              <Plus className="h-3.5 w-3.5 text-[#4F46E5]" />
              <span>Tạo nhóm</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-[#E6E9F0] bg-[#FCFCFD] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <SearchInput
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(0);
          }}
          placeholder="Lọc nhóm hoặc trưởng nhóm..."
          className="w-full sm:max-w-xs"
        />
        <FilterDropdown
          label="Trạng thái"
          value={statusFilter}
          onChange={(val) => {
            setStatusFilter(val);
            setPage(0);
          }}
          options={[
            { label: 'Tất cả', value: 'ALL', count: teams.length },
            {
              label: 'Hoạt động',
              value: 'ACTIVE',
              count: teams.filter((t) => t.status === 'ACTIVE').length,
            },
            {
              label: 'Tạm hoãn',
              value: 'ON_HOLD',
              count: teams.filter((t) => t.status === 'ON_HOLD').length,
            },
            {
              label: 'Đã lưu trữ',
              value: 'ARCHIVED',
              count: teams.filter((t) => t.status === 'ARCHIVED').length,
            },
          ]}
        />
      </div>

      <DataTable
        data={pageData}
        columns={columns}
        rowKey={(team) => team.id}
        loading={loading}
        error={error}
        onRetry={onRetry}
        compact
        sortField={String(sortField)}
        sortDirection={sortDirection}
        onSortChange={(field, direction) => {
          setSortField(field as keyof Team);
          setSortDirection(direction);
        }}
        onRowClick={(team) => navigate(`/teams/${team.id}`)}
        emptyTitle="Không có nhóm phù hợp với bộ lọc"
        emptyDescription="Hãy xóa bộ lọc hoặc tạo nhóm kỹ thuật mới cho không gian làm việc này."
        emptyAction={
          search || statusFilter !== 'ALL' ? (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('ALL');
              }}
              className="inline-flex h-8 items-center rounded-lg border border-[#E6E9F0] bg-white px-3 text-[12px] font-medium text-[#182230] hover:bg-[#F7F8FC]"
            >
              Đặt lại bộ lọc
            </button>
          ) : undefined
        }
        pagination={
          filtered.length > pageSize
            ? {
                page: safePage,
                size: pageSize,
                totalElements: filtered.length,
                totalPages,
                onPageChange: setPage,
              }
            : undefined
        }
      />

      <TeamFormModal
        open={Boolean(editingTeam)}
        onClose={() => setEditingTeam(null)}
        team={editingTeam}
        organizations={workspaceOptions}
        onSuccess={() => bumpDataVersion()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Xóa ${deleteTarget?.name}?`}
        description="Việc xóa nhóm sẽ gỡ bỏ vĩnh viễn danh sách nhóm và các liên kết thành viên."
        confirmLabel="Xóa nhóm"
      />
    </section>
  );
}

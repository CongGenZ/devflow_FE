import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ActionMenu } from '@/components/common/ActionMenu';
import { AvatarGroup } from '@/components/common/AvatarGroup';
import { Button } from '@/components/common/Button';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { PageHeader } from '@/components/common/PageHeader';
import { ProgressBar } from '@/components/common/ProgressBar';
import { SearchInput } from '@/components/common/SearchInput';
import { UserAvatar } from '@/components/common/UserAvatar';
import { ProjectStatusBadge } from '@/components/project/ProjectStatusBadge';
import { useProjectActions } from '@/components/project/useProjectActions';
import { PROJECT_STATUS_META, PROJECT_STATUSES } from '@/constants/project';
import { useAppContext } from '@/hooks/useAppContext';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDataVersion } from '@/hooks/useDataVersion';
import { useDebounce } from '@/hooks/useDebounce';
import { projectPath } from '@/routes/routes';
import { projectService } from '@/services/projectService';
import type { SortDirection } from '@/types/common';
import type { ProjectSortField, ProjectStatus, ProjectSummary } from '@/types/project';
import { formatDay, todayKey } from '@/utils/date';

const PAGE_SIZE = 8;

const SORT_OPTIONS: Array<[string, string]> = [
  ['updatedAt:desc', 'Mới cập nhật'],
  ['updatedAt:asc', 'Cập nhật lâu nhất'],
  ['createdAt:desc', 'Mới tạo'],
  ['createdAt:asc', 'Tạo lâu nhất'],
  ['name:asc', 'Tên A–Z'],
  ['name:desc', 'Tên Z–A'],
];

function EndDate({ project }: { project: ProjectSummary }) {
  const late = project.endDate !== null && project.endDate < todayKey() && !['COMPLETED', 'ARCHIVED'].includes(project.status);
  return (
    <span className={late ? 'font-medium text-[#DC2626]' : 'text-[#667085]'} title={late ? 'Đã quá ngày kết thúc' : undefined}>
      {formatDay(project.endDate)}
    </span>
  );
}

export function ProjectsPage() {
  const navigate = useNavigate();
  const { activeWorkspaceId } = useAppContext();
  const version = useDataVersion();
  const { menuItems, openCreate, dialogs } = useProjectActions();

  const [keyword, setKeyword] = useState('');
  const debounced = useDebounce(keyword, 200);
  const [status, setStatus] = useState<ProjectStatus | 'ALL'>('ALL');
  const [managerId, setManagerId] = useState('ALL');
  const [teamId, setTeamId] = useState('ALL');
  const [sort, setSort] = useState<{ field: ProjectSortField; direction: SortDirection }>({ field: 'updatedAt', direction: 'desc' });
  const [page, setPage] = useState(0);

  const { data, loading, error, reload } = useAsyncResource(
    () =>
      projectService.list({
        keyword: debounced,
        status,
        managerId,
        teamId,
        organizationId: activeWorkspaceId,
        sortField: sort.field,
        sortDirection: sort.direction,
        page,
        size: PAGE_SIZE,
      }),
    [debounced, status, managerId, teamId, activeWorkspaceId, sort, page, version],
  );

  const filtered = Boolean(keyword) || status !== 'ALL' || managerId !== 'ALL' || teamId !== 'ALL';
  const resetPage = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(0);
  };
  const clearFilters = () => {
    setKeyword('');
    setStatus('ALL');
    setManagerId('ALL');
    setTeamId('ALL');
    setPage(0);
  };

  const nameLink = (p: ProjectSummary) => (
    <Link to={projectPath(p.id)} onClick={(e) => e.stopPropagation()} className="font-medium text-[#182230] hover:text-[#4F46E5]">
      {p.name}
    </Link>
  );

  const columns: DataTableColumn<ProjectSummary>[] = [
    { key: 'name', header: 'Tên dự án', sortable: true, widthClass: 'min-w-[180px]', render: nameLink },
    { key: 'code', header: 'Mã', render: (p) => <span className="font-mono text-[12px] text-[#667085]">{p.code}</span> },
    {
      key: 'manager',
      header: 'Quản lý',
      render: (p) =>
        p.manager ? (
          <span className="flex min-w-[130px] items-center gap-2">
            <UserAvatar name={p.manager.fullName} src={p.manager.avatarUrl} size="xs" />
            {p.manager.fullName}
          </span>
        ) : (
          '—'
        ),
    },
    { key: 'team', header: 'Nhóm', widthClass: 'min-w-[96px]', render: (p) => p.team?.name ?? '—' },
    {
      key: 'members',
      header: 'Thành viên',
      render: (p) => <AvatarGroup size="xs" members={p.members.map((m) => ({ id: m.id, name: m.fullName, avatarUrl: m.avatarUrl }))} />,
    },
    { key: 'status', header: 'Trạng thái', render: (p) => <ProjectStatusBadge status={p.status} /> },
    { key: 'progress', header: 'Tiến độ', sortable: true, widthClass: 'min-w-[124px]', render: (p) => <ProgressBar value={p.progress} /> },
    {
      key: 'startDate',
      header: 'Bắt đầu',
      sortable: true,
      render: (p) => <span className="text-[12px] tabular-nums text-[#667085]">{formatDay(p.startDate)}</span>,
    },
    { key: 'endDate', header: 'Kết thúc', sortable: true, render: (p) => <span className="text-[12px] tabular-nums"><EndDate project={p} /></span> },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'center',
      pinRight: true,
      render: (p) => {
        const items = menuItems(p);
        return items.length ? <ActionMenu ariaLabel={`Thao tác cho ${p.name}`} items={items} /> : null;
      },
    },
  ];

  const createButton = (
    <Button variant="primary" onClick={openCreate}>
      <Plus className="h-4 w-4" />
      Tạo dự án
    </Button>
  );

  const options = (label: string, entries: Array<{ id: string; name: string }>) => [
    { label, value: 'ALL' },
    ...entries.map((e) => ({ label: e.name, value: e.id })),
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Dự án" description="Theo dõi phạm vi, tiến độ và người phụ trách của từng dự án." actions={createButton} />

      <section aria-label="Danh sách dự án" className="rounded-xl border border-[#E6E9F0] bg-white">
        <div className="flex flex-col gap-3 px-4 py-3 xl:flex-row xl:items-center xl:justify-between">
          <SearchInput value={keyword} onChange={resetPage(setKeyword)} placeholder="Tìm theo tên hoặc mã dự án..." className="w-full xl:max-w-[280px]" />
          <div className="flex flex-wrap items-center gap-2">
            <FilterDropdown
              label="Trạng thái"
              value={status}
              onChange={resetPage(setStatus)}
              options={[{ label: 'Đang theo dõi', value: 'ALL' }, ...PROJECT_STATUSES.map((s) => ({ label: PROJECT_STATUS_META[s].label, value: s }))]}
            />
            <FilterDropdown label="Quản lý" value={managerId} onChange={resetPage(setManagerId)} options={options('Tất cả', data?.managers ?? [])} />
            <FilterDropdown label="Nhóm" value={teamId} onChange={resetPage(setTeamId)} options={options('Tất cả', data?.teams ?? [])} />
            <label className="flex items-center">
              <span className="sr-only">Sắp xếp</span>
              <select
                value={`${sort.field}:${sort.direction}`}
                onChange={(e) => {
                  const [field, direction] = e.target.value.split(':') as [ProjectSortField, SortDirection];
                  setSort({ field, direction });
                  setPage(0);
                }}
                className="h-9 rounded-lg border border-[#E6E9F0] bg-white px-2 text-[13px] text-[#182230]"
              >
                {SORT_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
                {!SORT_OPTIONS.some(([value]) => value === `${sort.field}:${sort.direction}`) && (
                  <option value={`${sort.field}:${sort.direction}`}>Theo cột đã chọn</option>
                )}
              </select>
            </label>
            {filtered && (
              <Button variant="ghost" onClick={clearFilters}>
                Xóa lọc
              </Button>
            )}
          </div>
        </div>

        <DataTable
          data={data?.content ?? []}
          columns={columns}
          rowKey={(p) => p.id}
          dense
          minWidthClass="min-w-[1080px]"
          loading={loading && !data}
          error={error}
          onRetry={() => void reload()}
          onRowClick={(p) => navigate(projectPath(p.id))}
          sortField={sort.field}
          sortDirection={sort.direction}
          onSortChange={(field, direction) => {
            setSort({ field: field as ProjectSortField, direction });
            setPage(0);
          }}
          emptyTitle={filtered ? 'Không có dự án phù hợp' : 'Chưa có dự án nào'}
          emptyDescription={filtered ? 'Thử đổi từ khóa hoặc bỏ bớt bộ lọc.' : 'Tạo dự án đầu tiên để bắt đầu lập kế hoạch công việc.'}
          emptyAction={filtered ? <Button onClick={clearFilters}>Xóa bộ lọc</Button> : createButton}
          renderMobileItem={(p) => (
            <div className="flex items-start gap-2 px-4 py-3">
              <Link to={projectPath(p.id)} className="min-w-0 flex-1 space-y-1.5">
                <p className="truncate text-[13px] font-medium text-[#182230]">{p.name}</p>
                <p className="flex flex-wrap items-center gap-2 text-[12px] text-[#667085]">
                  <span className="font-mono">{p.code}</span>
                  <ProjectStatusBadge status={p.status} />
                  <span>{p.manager?.fullName}</span>
                  <EndDate project={p} />
                </p>
                <ProgressBar value={p.progress} />
              </Link>
              {menuItems(p).length > 0 && <ActionMenu ariaLabel={`Thao tác cho ${p.name}`} items={menuItems(p)} />}
            </div>
          )}
          pagination={data ? { page: data.page, size: data.size, totalElements: data.totalElements, totalPages: data.totalPages, onPageChange: setPage } : undefined}
        />
      </section>

      {dialogs}
    </div>
  );
}

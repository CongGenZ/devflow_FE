import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ActionMenu, type ActionMenuItem } from '@/components/common/ActionMenu';
import { Button } from '@/components/common/Button';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { SearchInput } from '@/components/common/SearchInput';
import { TASK_PRIORITIES, TASK_PRIORITY_META, TASK_STATUS_META, TASK_STATUSES } from '@/constants/project';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDataVersion } from '@/hooks/useDataVersion';
import { useDebounce } from '@/hooks/useDebounce';
import { useTaskDrawer } from '@/hooks/useTaskDrawer';
import { taskService, type TaskFilters } from '@/services/taskService';
import type { SortDirection } from '@/types/common';
import type { Person } from '@/types/project';
import type { Task, TaskPriority, TaskSortField } from '@/types/task';
import { formatDay } from '@/utils/date';
import { Assignee, DueDate, LabelChips, PriorityIcon, PriorityLabel, StatusIcon, TaskStatusLabel } from './TaskIndicators';
import { TaskFormModal } from './TaskFormModal';
import { useDeleteTask } from './useDeleteTask';

type StatusFilter = NonNullable<TaskFilters['status']>;

interface TaskListPanelProps {
  /** Omit for a cross-project list. */
  projectId?: string;
  /** Locks the list to one assignee and hides that filter. */
  fixedAssigneeId?: string;
  members?: Person[];
  initialStatus?: StatusFilter;
  initialSort?: { field: TaskSortField; direction: SortDirection };
  canContribute: (projectId: string) => boolean;
  canCreate: boolean;
}

const PAGE_SIZE = 12;

const STATUS_OPTIONS: Array<{ label: string; value: StatusFilter }> = [
  { label: 'Tất cả', value: 'ALL' },
  { label: 'Chưa đóng', value: 'OPEN' },
  { label: 'Quá hạn', value: 'OVERDUE' },
  ...TASK_STATUSES.map((s) => ({ label: TASK_STATUS_META[s].label, value: s })),
];

export function TaskListPanel({
  projectId,
  fixedAssigneeId,
  members = [],
  initialStatus = 'ALL',
  initialSort = { field: 'updatedAt', direction: 'desc' },
  canContribute,
  canCreate,
}: TaskListPanelProps) {
  const version = useDataVersion();
  const { openTask } = useTaskDrawer();
  const { requestDelete, dialog } = useDeleteTask();

  const [keyword, setKeyword] = useState('');
  const debounced = useDebounce(keyword, 200);
  const [status, setStatus] = useState<StatusFilter>(initialStatus);
  const [priority, setPriority] = useState<TaskPriority | 'ALL'>('ALL');
  const [assigneeId, setAssigneeId] = useState('ALL');
  const [sort, setSort] = useState(initialSort);
  const [page, setPage] = useState(0);
  const [form, setForm] = useState<{ task: Task | null } | null>(null);

  const { data, loading, error, reload } = useAsyncResource(
    () =>
      taskService.list({
        projectId,
        keyword: debounced,
        status,
        priority,
        assigneeId: fixedAssigneeId ?? assigneeId,
        sortField: sort.field,
        sortDirection: sort.direction,
        page,
        size: PAGE_SIZE,
      }),
    [projectId, fixedAssigneeId, debounced, status, priority, assigneeId, sort, page, version],
  );

  const filtered = Boolean(keyword) || status !== 'ALL' || priority !== 'ALL' || assigneeId !== 'ALL';
  const resetPage = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(0);
  };
  const clearFilters = () => {
    setKeyword('');
    setStatus('ALL');
    setPriority('ALL');
    setAssigneeId('ALL');
    setPage(0);
  };

  const menuItems = (task: Task): ActionMenuItem[] =>
    canContribute(task.projectId)
      ? [
          { id: 'edit', label: 'Chỉnh sửa', icon: <Pencil className="h-3.5 w-3.5" />, onClick: () => setForm({ task }) },
          { id: 'delete', label: 'Xóa công việc', icon: <Trash2 className="h-3.5 w-3.5" />, danger: true, onClick: () => requestDelete(task) },
        ]
      : [];

  const muted = (value: string) => <span className="whitespace-nowrap text-[12px] tabular-nums text-[#667085]">{value}</span>;

  const columns: DataTableColumn<Task>[] = [
    {
      key: 'number',
      header: 'Mã',
      sortable: true,
      render: (t) => <span className="whitespace-nowrap font-mono text-[12px] text-[#667085]">{t.code}</span>,
    },
    {
      key: 'title',
      header: 'Tên công việc',
      sortable: true,
      widthClass: 'min-w-[280px]',
      render: (t) => (
        <div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openTask(t.id);
            }}
            className="text-left font-medium text-[#182230] hover:text-[#4F46E5]"
          >
            {t.title}
          </button>
          {!projectId && <p className="text-[12px] text-[#667085]">{t.projectName}</p>}
        </div>
      ),
    },
    { key: 'status', header: 'Trạng thái', sortable: true, render: (t) => <TaskStatusLabel status={t.status} /> },
    { key: 'priority', header: 'Ưu tiên', sortable: true, render: (t) => <PriorityLabel priority={t.priority} /> },
    { key: 'assignee', header: 'Người thực hiện', render: (t) => <Assignee person={t.assignee} /> },
    { key: 'creator', header: 'Người tạo', render: (t) => <span className="whitespace-nowrap text-[#667085]">{t.creator?.fullName ?? '—'}</span> },
    { key: 'startDate', header: 'Bắt đầu', sortable: true, render: (t) => muted(formatDay(t.startDate)) },
    { key: 'dueDate', header: 'Hạn', sortable: true, render: (t) => <DueDate task={t} /> },
    { key: 'labels', header: 'Nhãn', widthClass: 'min-w-[170px]', render: (t) => <LabelChips labels={t.labels} /> },
    { key: 'updatedAt', header: 'Cập nhật', sortable: true, render: (t) => muted(new Date(t.updatedAt).toLocaleDateString('vi-VN')) },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'center',
      pinRight: true,
      render: (t) => {
        const items = menuItems(t);
        return items.length ? <ActionMenu ariaLabel={`Thao tác cho ${t.code}`} items={items} /> : null;
      },
    },
  ];

  const createButton = canCreate ? (
    <Button variant="primary" onClick={() => setForm({ task: null })}>
      <Plus className="h-4 w-4" />
      Tạo công việc
    </Button>
  ) : undefined;

  return (
    <section aria-label="Danh sách công việc" className="rounded-xl border border-[#E6E9F0] bg-white">
      <div className="flex flex-col gap-3 px-4 py-3 xl:flex-row xl:items-center xl:justify-between">
        <SearchInput value={keyword} onChange={resetPage(setKeyword)} placeholder="Tìm theo mã hoặc tên công việc..." className="w-full xl:max-w-xs" />
        <div className="flex flex-wrap items-center gap-2">
          <FilterDropdown label="Trạng thái" value={status} onChange={resetPage(setStatus)} options={STATUS_OPTIONS} />
          <FilterDropdown
            label="Ưu tiên"
            value={priority}
            onChange={resetPage(setPriority)}
            options={[{ label: 'Tất cả', value: 'ALL' }, ...TASK_PRIORITIES.map((p) => ({ label: TASK_PRIORITY_META[p].label, value: p }))]}
          />
          {!fixedAssigneeId && (
            <FilterDropdown
              label="Thực hiện"
              value={assigneeId}
              onChange={resetPage(setAssigneeId)}
              options={[
                { label: 'Tất cả', value: 'ALL' },
                { label: 'Chưa giao', value: 'UNASSIGNED' },
                ...members.map((m) => ({ label: m.fullName, value: m.id })),
              ]}
            />
          )}
          <label className="flex items-center gap-2 text-[13px] text-[#667085] md:hidden">
            Sắp xếp
            <select
              value={`${sort.field}:${sort.direction}`}
              onChange={(e) => {
                const [field, direction] = e.target.value.split(':') as [TaskSortField, SortDirection];
                setSort({ field, direction });
                setPage(0);
              }}
              className="h-9 rounded-lg border border-[#E6E9F0] bg-white px-2 text-[13px] text-[#182230]"
            >
              <option value="updatedAt:desc">Mới cập nhật</option>
              <option value="dueDate:asc">Hạn gần nhất</option>
              <option value="priority:desc">Ưu tiên cao</option>
            </select>
          </label>
          {filtered && (
            <Button variant="ghost" onClick={clearFilters}>
              Xóa lọc
            </Button>
          )}
          {createButton}
        </div>
      </div>

      <DataTable
        data={data?.content ?? []}
        columns={columns}
        rowKey={(t) => t.id}
        compact
        minWidthClass="min-w-[1340px]"
        loading={loading && !data}
        error={error}
        onRetry={() => void reload()}
        onRowClick={(t) => openTask(t.id)}
        sortField={sort.field}
        sortDirection={sort.direction}
        onSortChange={(field, direction) => {
          setSort({ field: field as TaskSortField, direction });
          setPage(0);
        }}
        emptyTitle={filtered ? 'Không có công việc phù hợp' : 'Chưa có công việc nào'}
        emptyDescription={filtered ? 'Thử đổi từ khóa hoặc bỏ bớt bộ lọc.' : 'Công việc được tạo hoặc giao sẽ xuất hiện tại đây.'}
        emptyAction={filtered ? <Button onClick={clearFilters}>Xóa bộ lọc</Button> : createButton}
        renderMobileItem={(t) => (
          <div className="flex items-start gap-2 px-4 py-3">
            <button type="button" onClick={() => openTask(t.id)} className="min-w-0 flex-1 space-y-1.5 text-left">
              <span className="flex items-center gap-1.5">
                <StatusIcon status={t.status} />
                <span className="font-mono text-[11px] text-[#667085]">{t.code}</span>
                <PriorityIcon priority={t.priority} />
              </span>
              <span className="block text-[13px] font-medium text-[#182230]">{t.title}</span>
              <span className="flex flex-wrap items-center gap-2">
                <Assignee person={t.assignee} withName={false} />
                <DueDate task={t} short />
                <LabelChips labels={t.labels} />
              </span>
            </button>
            {menuItems(t).length > 0 && <ActionMenu ariaLabel={`Thao tác cho ${t.code}`} items={menuItems(t)} />}
          </div>
        )}
        pagination={data ? { page: data.page, size: data.size, totalElements: data.totalElements, totalPages: data.totalPages, onPageChange: setPage } : undefined}
      />

      <TaskFormModal open={form !== null} task={form?.task} projectId={projectId} onClose={() => setForm(null)} />
      {dialog}
    </section>
  );
}

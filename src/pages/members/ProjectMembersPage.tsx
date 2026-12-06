import { LogOut, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActionMenu } from '@/components/common/ActionMenu';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { SearchInput } from '@/components/common/SearchInput';
import { UserAvatar } from '@/components/common/UserAvatar';
import { AddMemberModal } from '@/components/member/AddMemberModal';
import { useProjectWorkspace } from '@/components/project/projectWorkspace';
import { PROJECT_ROLE_META, PROJECT_ROLES } from '@/constants/project';
import { useAppContext } from '@/hooks/useAppContext';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDataVersion } from '@/hooks/useDataVersion';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/hooks/useToast';
import { ROUTES } from '@/routes/routes';
import { normalizeAxiosError } from '@/services/httpClient';
import { projectMemberService } from '@/services/projectMemberService';
import type { SortDirection } from '@/types/common';
import type { ProjectMember, ProjectRole } from '@/types/project';
import { formatDate } from '@/utils/format';
import { paginate } from '@/utils/paginate';

export function ProjectMembersPage() {
  const { project, access } = useProjectWorkspace();
  const { currentUser } = useAppContext();
  const navigate = useNavigate();
  const toast = useToast();
  const version = useDataVersion();

  const [keyword, setKeyword] = useState('');
  const debounced = useDebounce(keyword, 200);
  const [role, setRole] = useState<ProjectRole | 'ALL'>('ALL');
  const [sort, setSort] = useState<{ field: string; direction: SortDirection }>({ field: 'name', direction: 'asc' });
  const [page, setPage] = useState(0);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<ProjectMember | null>(null);
  const [busy, setBusy] = useState(false);

  const { data, loading, error, reload } = useAsyncResource(
    () => projectMemberService.list(project.id, { keyword: debounced, role }),
    [project.id, debounced, role, version],
  );

  const sorted = [...(data ?? [])].sort((a, b) => {
    const result = sort.field === 'joinedAt' ? a.joinedAt.localeCompare(b.joinedAt) : a.person.fullName.localeCompare(b.person.fullName, 'vi');
    return sort.direction === 'asc' ? result : -result;
  });
  const view = paginate(sorted, page, 10);

  const assignableRoles = access.canAdminister ? PROJECT_ROLES : PROJECT_ROLES.filter((r) => r !== 'PROJECT_ADMIN');
  const canTouch = (m: ProjectMember) => access.canManage && (m.role !== 'PROJECT_ADMIN' || access.canAdminister);

  const changeRole = async (member: ProjectMember, next: ProjectRole) => {
    try {
      await projectMemberService.updateRole(project.id, member.userId, next);
      toast.success('Đã đổi vai trò', `${member.person.fullName}: ${PROJECT_ROLE_META[next].label}`);
    } catch (err) {
      toast.error('Không thể đổi vai trò', normalizeAxiosError(err).message);
    }
  };

  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      const leaving = removing.userId === currentUser?.id;
      await projectMemberService.remove(project.id, removing.userId);
      toast.success(leaving ? 'Bạn đã rời dự án' : 'Đã gỡ thành viên', removing.person.fullName);
      setRemoving(null);
      if (leaving) navigate(ROUTES.PROJECTS);
    } catch (err) {
      toast.error('Không thể gỡ thành viên', normalizeAxiosError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const roleControl = (m: ProjectMember) =>
    canTouch(m) ? (
      <select
        aria-label={`Vai trò của ${m.person.fullName}`}
        value={m.role}
        onChange={(e) => void changeRole(m, e.target.value as ProjectRole)}
        className="h-8 rounded-lg border border-[#E6E9F0] bg-white px-2 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
      >
        {assignableRoles.map((r) => (
          <option key={r} value={r}>
            {PROJECT_ROLE_META[r].label}
          </option>
        ))}
      </select>
    ) : (
      <span title={PROJECT_ROLE_META[m.role].summary}>{PROJECT_ROLE_META[m.role].label}</span>
    );

  const actions = (m: ProjectMember) => {
    const isSelf = m.userId === currentUser?.id;
    if (!isSelf && !canTouch(m)) return null;
    return (
      <ActionMenu
        ariaLabel={`Thao tác cho ${m.person.fullName}`}
        items={[
          {
            id: 'remove',
            label: isSelf ? 'Rời dự án' : 'Gỡ khỏi dự án',
            icon: isSelf ? <LogOut className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />,
            danger: true,
            onClick: () => setRemoving(m),
          },
        ]}
      />
    );
  };

  const identity = (m: ProjectMember) => (
    <span className="flex min-w-0 items-center gap-2.5">
      <UserAvatar name={m.person.fullName} src={m.person.avatarUrl} size="sm" />
      <span className="truncate font-medium">
        {m.person.fullName}
        {m.userId === currentUser?.id && <span className="ml-1.5 font-normal text-[#98A2B3]">(bạn)</span>}
        {m.userId === project.managerId && <span className="ml-1.5 rounded bg-[#F2F4F7] px-1.5 py-0.5 text-[11px] font-medium text-[#475467]">Quản lý dự án</span>}
      </span>
    </span>
  );

  const columns: DataTableColumn<ProjectMember>[] = [
    { key: 'name', header: 'Thành viên', sortable: true, render: identity },
    { key: 'email', header: 'Email', render: (m) => <span className="text-[#667085]">{m.person.email || '—'}</span> },
    { key: 'role', header: 'Vai trò dự án', render: roleControl },
    { key: 'team', header: 'Nhóm', render: (m) => <span className="whitespace-nowrap">{m.person.teamName ?? '—'}</span> },
    { key: 'open', header: 'Việc đang mở', align: 'right', render: (m) => <span className="tabular-nums">{m.openTaskCount}</span> },
    { key: 'joinedAt', header: 'Ngày tham gia', sortable: true, render: (m) => <span className="text-[12px] tabular-nums text-[#667085]">{formatDate(m.joinedAt)}</span> },
    { key: 'actions', header: '', align: 'right', render: actions },
  ];

  const addButton = access.canManage ? (
    <Button variant="primary" onClick={() => setAdding(true)}>
      <UserPlus className="h-4 w-4" />
      Thêm thành viên
    </Button>
  ) : undefined;

  return (
    <section aria-label="Thành viên dự án" className="rounded-xl border border-[#E6E9F0] bg-white">
      <div className="flex flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={keyword}
          onChange={(v) => {
            setKeyword(v);
            setPage(0);
          }}
          placeholder="Tìm theo tên hoặc email..."
          className="w-full lg:max-w-xs"
        />
        <div className="flex flex-wrap items-center gap-2">
          <FilterDropdown
            label="Vai trò"
            value={role}
            onChange={(v) => {
              setRole(v);
              setPage(0);
            }}
            options={[{ label: 'Tất cả', value: 'ALL' }, ...PROJECT_ROLES.map((r) => ({ label: PROJECT_ROLE_META[r].label, value: r }))]}
          />
          {addButton}
        </div>
      </div>
      {!access.canManage && (
        <p className="border-t border-[#E6E9F0] px-4 py-2 text-[12px] text-[#667085]">Chỉ Project Admin hoặc Project Manager được thêm, gỡ và đổi vai trò thành viên.</p>
      )}
      <DataTable
        data={view.content}
        columns={columns}
        rowKey={(m) => m.userId}
        minWidthClass="min-w-[900px]"
        loading={loading && !data}
        error={error}
        onRetry={() => void reload()}
        sortField={sort.field}
        sortDirection={sort.direction}
        onSortChange={(field, direction) => setSort({ field, direction })}
        emptyTitle="Không có thành viên phù hợp"
        emptyDescription="Thử đổi từ khóa hoặc bộ lọc vai trò."
        renderMobileItem={(m) => (
          <div className="space-y-2 px-4 py-3 text-[13px]">
            <div className="flex items-center justify-between gap-2">
              {identity(m)}
              {actions(m)}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#667085]">
              {roleControl(m)}
              <span>{m.person.teamName}</span>
              <span>{m.openTaskCount} việc đang mở</span>
            </div>
          </div>
        )}
        pagination={{ page: view.page, size: view.size, totalElements: view.totalElements, totalPages: view.totalPages, onPageChange: setPage }}
      />

      <AddMemberModal open={adding} onClose={() => setAdding(false)} project={project} assignableRoles={assignableRoles} />
      <ConfirmDialog
        open={removing !== null}
        loading={busy}
        onClose={() => setRemoving(null)}
        onConfirm={remove}
        title={removing?.userId === currentUser?.id ? 'Rời khỏi dự án?' : `Gỡ ${removing?.person.fullName ?? ''}?`}
        description={
          removing?.openTaskCount
            ? `${removing.openTaskCount} công việc đang mở của người này sẽ chuyển về trạng thái chưa giao.`
            : 'Quyền truy cập dự án với tư cách thành viên sẽ bị thu hồi.'
        }
        confirmLabel={removing?.userId === currentUser?.id ? 'Rời dự án' : 'Gỡ thành viên'}
      />
    </section>
  );
}

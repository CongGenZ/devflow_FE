import { CheckCircle2, Pencil, Plus, ShieldOff, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ActionMenu } from '@/components/common/ActionMenu';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge, getStatusLabel } from '@/components/common/StatusBadge';
import { UserAvatar } from '@/components/common/UserAvatar';
import { UserFormModal } from '@/features/users/UserFormModal';
import { useAppContext } from '@/hooks/useAppContext';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/hooks/useToast';
import { normalizeAxiosError } from '@/services/httpClient';
import { userService } from '@/services/userService';
import type { SortDirection } from '@/types/common';
import type { User, UserRole, UserStatus } from '@/types/user';
import { formatDate, formatRelativeTime } from '@/utils/format';

export function UsersPage() {
  const toast = useToast();
  const { dataVersion, bumpDataVersion } = useAppContext();

  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebounce(keyword, 220);
  const [roleFilter, setRoleFilter] = useState<UserRole | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<UserStatus | 'ALL'>('ALL');
  const [sortField, setSortField] = useState<keyof User>('createdAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [page, setPage] = useState(0);
  const pageSize = 8;

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [confirmState, setConfirmState] = useState<{
    user: User;
    action: 'suspend' | 'activate' | 'delete';
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const { data, loading, error, reload } = useAsyncResource(
    () =>
      userService.searchUsers({
        keyword: debouncedKeyword,
        role: roleFilter,
        status: statusFilter,
        page,
        size: pageSize,
        sortField,
        sortDirection,
      }),
    [debouncedKeyword, roleFilter, statusFilter, page, sortField, sortDirection, dataVersion],
  );

  const handleConfirmAction = async () => {
    if (!confirmState) return;
    setConfirmLoading(true);
    try {
      const { user, action } = confirmState;
      if (action === 'delete') {
        await userService.deleteUser(user.id);
        toast.success('Đã xóa người dùng', `${user.fullName} đã được xóa mềm khỏi danh mục.`);
      } else {
        const nextStatus: UserStatus = action === 'suspend' ? 'SUSPENDED' : 'ACTIVE';
        await userService.updateUserStatus(user.id, { status: nextStatus });
        toast.success(
          nextStatus === 'ACTIVE' ? 'Đã kích hoạt người dùng' : 'Đã tạm khóa người dùng',
          `Trạng thái của ${user.fullName} đã chuyển sang ${getStatusLabel(nextStatus)}.`,
        );
      }
      setConfirmState(null);
      bumpDataVersion();
    } catch (err) {
      toast.error('Thao tác bị chặn', normalizeAxiosError(err).message);
    } finally {
      setConfirmLoading(false);
    }
  };

  const columns: DataTableColumn<User>[] = [
    {
      key: 'fullName',
      header: 'Người dùng',
      sortable: true,
      sortField: 'fullName',
      render: (u) => (
        <div className="flex items-center gap-3">
          <UserAvatar name={u.fullName} src={u.avatarUrl} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium text-[#182230]">{u.fullName}</p>
            <p className="truncate text-[12px] text-[#667085]">
              {u.email} · <span className="font-mono text-[11px]">@{u.username}</span>
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Vai trò nền tảng',
      sortable: true,
      sortField: 'role',
      render: (u) => <StatusBadge status={u.role} showDot={false} />,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      sortable: true,
      sortField: 'status',
      render: (u) => <StatusBadge status={u.status} />,
    },
    {
      key: 'lastLoginAt',
      header: 'Hoạt động gần nhất',
      sortable: true,
      sortField: 'lastLoginAt',
      render: (u) => (
        <span className="text-[12px] text-[#667085] tabular-nums">
          {formatRelativeTime(u.lastLoginAt)}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      sortable: true,
      sortField: 'createdAt',
      render: (u) => (
        <span className="text-[12px] text-[#667085] tabular-nums">{formatDate(u.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (u) => (
        <ActionMenu
          ariaLabel={`Thao tác cho ${u.fullName}`}
          items={[
            {
              id: 'edit',
              label: 'Chỉnh sửa hồ sơ & vai trò',
              icon: <Pencil className="h-3.5 w-3.5" />,
              onClick: () => {
                setEditingUser(u);
                setFormOpen(true);
              },
            },
            {
              id: 'toggle-status',
              label: u.status === 'ACTIVE' ? 'Tạm khóa tài khoản' : 'Kích hoạt tài khoản',
              icon:
                u.status === 'ACTIVE' ? (
                  <ShieldOff className="h-3.5 w-3.5" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ),
              onClick: () =>
                setConfirmState({
                  user: u,
                  action: u.status === 'ACTIVE' ? 'suspend' : 'activate',
                }),
            },
            {
              id: 'delete',
              label: 'Xóa người dùng',
              icon: <Trash2 className="h-3.5 w-3.5" />,
              danger: true,
              onClick: () => setConfirmState({ user: u, action: 'delete' }),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý người dùng"
        description="Cấp tài khoản, phân công vai trò nền tảng và quản lý trạng thái vòng đời xác thực."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingUser(null);
              setFormOpen(true);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#4338CA]"
          >
            <Plus className="h-4 w-4" />
            <span>Tạo người dùng</span>
          </button>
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
            placeholder="Tìm theo họ tên, tên đăng nhập hoặc email..."
            className="w-full lg:max-w-sm"
          />

          <div className="flex flex-wrap items-center gap-2">
            <FilterDropdown
              label="Vai trò"
              value={roleFilter}
              onChange={(val) => {
                setRoleFilter(val);
                setPage(0);
              }}
              options={[
                { label: 'Tất cả', value: 'ALL' },
                { label: 'Quản trị viên', value: 'ADMIN' },
                { label: 'PM', value: 'PM' },
                { label: 'PO', value: 'PO' },
                { label: 'BA', value: 'BA' },
                { label: 'Trưởng nhóm KT', value: 'LEADER' },
                { label: 'Lập trình viên', value: 'DEVELOPER' },
                { label: 'QA', value: 'QA' },
                { label: 'UAT', value: 'UAT' },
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
                { label: 'Chờ xác minh', value: 'PENDING_VERIFICATION' },
                { label: 'Ngừng hoạt động', value: 'INACTIVE' },
                { label: 'Tạm khóa', value: 'SUSPENDED' },
              ]}
            />
          </div>
        </div>

        <DataTable
          data={data?.content ?? []}
          columns={columns}
          rowKey={(u) => u.id}
          loading={loading}
          error={error}
          onRetry={() => void reload()}
          sortField={String(sortField)}
          sortDirection={sortDirection}
          onSortChange={(field, direction) => {
            setSortField(field as keyof User);
            setSortDirection(direction);
          }}
          emptyTitle="Không có người dùng phù hợp"
          emptyDescription="Hãy thử xóa từ khóa tìm kiếm hoặc điều chỉnh bộ lọc vai trò và trạng thái."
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

      <UserFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingUser(null);
        }}
        user={editingUser}
        onSuccess={() => bumpDataVersion()}
      />

      <ConfirmDialog
        open={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={handleConfirmAction}
        loading={confirmLoading}
        variant={confirmState?.action === 'activate' ? 'primary' : 'danger'}
        title={
          confirmState?.action === 'delete'
            ? `Xóa ${confirmState.user.fullName}?`
            : confirmState?.action === 'suspend'
              ? `Tạm khóa ${confirmState.user.fullName}?`
              : `Kích hoạt ${confirmState?.user.fullName}?`
        }
        description={
          confirmState?.action === 'delete'
            ? 'Xóa mềm sẽ thu hồi toàn bộ refresh token và gỡ các tư cách thành viên đang hoạt động. Không thể xóa người dùng đang là chủ sở hữu tổ chức.'
            : confirmState?.action === 'suspend'
              ? 'Người dùng bị tạm khóa sẽ bị chặn truy cập API ngay lập tức và mọi phiên đăng nhập hiện tại sẽ bị thu hồi.'
              : 'Khôi phục quyền xác thực nền tảng cho tài khoản này.'
        }
        confirmLabel={
          confirmState?.action === 'delete'
            ? 'Xóa người dùng'
            : confirmState?.action === 'suspend'
              ? 'Tạm khóa tài khoản'
              : 'Kích hoạt tài khoản'
        }
      />
    </div>
  );
}


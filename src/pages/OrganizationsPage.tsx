import { ExternalLink, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActionMenu } from '@/components/common/ActionMenu';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge, getStatusLabel } from '@/components/common/StatusBadge';
import { UserAvatar } from '@/components/common/UserAvatar';
import { OrganizationFormModal } from '@/features/organizations/OrganizationFormModal';
import { useAppContext } from '@/hooks/useAppContext';
import { usePermissions } from '@/hooks/usePermissions';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/hooks/useToast';
import { normalizeAxiosError } from '@/services/httpClient';
import { organizationService } from '@/services/organizationService';
import type { SortDirection } from '@/types/common';
import type { Organization, OrganizationStatus } from '@/types/organization';
import { formatDate, getInitials } from '@/utils/format';

export function OrganizationsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { dataVersion, bumpDataVersion } = useAppContext();
  const perms = usePermissions();

  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebounce(keyword, 220);
  const [statusFilter, setStatusFilter] = useState<OrganizationStatus | 'ALL'>('ALL');
  const [sortField, setSortField] = useState<keyof Organization>('createdAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [page, setPage] = useState(0);
  const pageSize = 8;

  const [formOpen, setFormOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{
    org: Organization;
    action: 'suspend' | 'activate' | 'delete';
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const { data, loading, error, reload } = useAsyncResource(
    () =>
      organizationService.listOrganizations({
        keyword: debouncedKeyword,
        status: statusFilter,
        page,
        size: pageSize,
        sortField,
        sortDirection,
      }),
    [debouncedKeyword, statusFilter, page, sortField, sortDirection, dataVersion],
  );

  const handleConfirm = async () => {
    if (!confirmTarget) return;
    setConfirmLoading(true);
    try {
      const { org, action } = confirmTarget;
      if (action === 'delete') {
        await organizationService.deleteOrganization(org.id);
        toast.success('Đã xóa tổ chức', `${org.name} đã được gỡ bỏ.`);
      } else {
        const nextStatus: OrganizationStatus = action === 'suspend' ? 'SUSPENDED' : 'ACTIVE';
        await organizationService.updateOrganization(org.id, {
          name: org.name,
          description: org.description ?? undefined,
          logoUrl: org.logoUrl ?? undefined,
          status: nextStatus,
        });
        toast.success(
          nextStatus === 'ACTIVE' ? 'Đã kích hoạt tổ chức' : 'Đã tạm khóa tổ chức',
          `${org.name} hiện ở trạng thái ${getStatusLabel(nextStatus)}.`,
        );
      }
      setConfirmTarget(null);
      bumpDataVersion();
    } catch (err) {
      toast.error('Thao tác thất bại', normalizeAxiosError(err).message);
    } finally {
      setConfirmLoading(false);
    }
  };

  const columns: DataTableColumn<Organization>[] = [
    {
      key: 'name',
      header: 'Tổ chức',
      sortable: true,
      sortField: 'name',
      render: (org) => (
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E6E9F0] bg-[#F7F8FC] text-[11px] font-semibold text-[#4F46E5]">
            {getInitials(org.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium text-[#182230]">{org.name}</p>
            <p className="truncate font-mono text-[11px] text-[#667085]">{org.slug}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'ownerName',
      header: 'Chủ sở hữu',
      sortable: true,
      sortField: 'ownerName',
      render: (org) => (
        <div className="flex items-center gap-2">
          <UserAvatar name={org.ownerName} size="xs" />
          <span className="truncate text-[#182230]">{org.ownerName}</span>
        </div>
      ),
    },
    {
      key: 'memberCount',
      header: 'Thành viên',
      sortable: true,
      sortField: 'memberCount',
      align: 'right',
      render: (org) => <span className="font-medium tabular-nums">{org.memberCount}</span>,
    },
    {
      key: 'teamCount',
      header: 'Nhóm',
      sortable: true,
      sortField: 'teamCount',
      align: 'right',
      render: (org) => <span className="font-medium tabular-nums">{org.teamCount}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      sortable: true,
      sortField: 'status',
      render: (org) => <StatusBadge status={org.status} />,
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      sortable: true,
      sortField: 'createdAt',
      render: (org) => (
        <span className="text-[12px] text-[#667085] tabular-nums">{formatDate(org.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (org) => (
        <ActionMenu
          ariaLabel={`Thao tác cho ${org.name}`}
          items={[
            {
              id: 'open',
              label: 'Xem chi tiết & thành viên',
              icon: <ExternalLink className="h-3.5 w-3.5" />,
              onClick: () => navigate(`/organizations/${org.id}`),
            },
            ...(perms.canEditOrganization(org.currentUserRole)
              ? [
                {
                  id: 'edit',
                  label: 'Chỉnh sửa tổ chức',
                  icon: <Pencil className="h-3.5 w-3.5" />,
                  onClick: () => {
                    setEditingOrg(org);
                    setFormOpen(true);
                  },
                },
                ]
              : []),
            ...(perms.canChangeOrganizationStatus
              ? [
                {
                  id: 'status',
                  label: org.status === 'ACTIVE' ? 'Tạm khóa tổ chức' : 'Kích hoạt tổ chức',
                  icon: <Power className="h-3.5 w-3.5" />,
                  onClick: () =>
                    setConfirmTarget({
                      org,
                      action: org.status === 'ACTIVE' ? 'suspend' : 'activate',
                    }),
                },
                ]
              : []),
            ...(perms.canDeleteOrganization(org.currentUserRole)
              ? [
                {
                  id: 'delete',
                  label: 'Xóa tổ chức',
                  icon: <Trash2 className="h-3.5 w-3.5" />,
                  danger: true,
                  onClick: () => setConfirmTarget({ org, action: 'delete' }),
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
        title="Tổ chức"
        description="Quản lý không gian làm việc tenant, quyền sở hữu, phân bổ thành viên và chính sách trạng thái."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingOrg(null);
              setFormOpen(true);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#4338CA]"
          >
            <Plus className="h-4 w-4" />
            <span>Tạo tổ chức</span>
          </button>
        }
      />

      <div className="overflow-hidden rounded-xl border border-[#E6E9F0] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E6E9F0] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={keyword}
            onChange={(val) => {
              setKeyword(val);
              setPage(0);
            }}
            placeholder="Tìm theo tên tổ chức, slug hoặc chủ sở hữu..."
            className="w-full sm:max-w-sm"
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
              { label: 'Tạm khóa', value: 'SUSPENDED' },
            ]}
          />
        </div>

        <DataTable
          data={data?.content ?? []}
          columns={columns}
          rowKey={(org) => org.id}
          loading={loading}
          error={error}
          onRetry={() => void reload()}
          sortField={String(sortField)}
          sortDirection={sortDirection}
          onSortChange={(field, direction) => {
            setSortField(field as keyof Organization);
            setSortDirection(direction);
          }}
          onRowClick={(org) => navigate(`/organizations/${org.id}`)}
          emptyTitle="Không tìm thấy tổ chức nào"
          emptyDescription="Không có tổ chức nào phù hợp với bộ lọc hiện tại."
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

      <OrganizationFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingOrg(null);
        }}
        organization={editingOrg}
        onSuccess={() => bumpDataVersion()}
      />

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleConfirm}
        loading={confirmLoading}
        variant={confirmTarget?.action === 'activate' ? 'primary' : 'danger'}
        title={
          confirmTarget?.action === 'delete'
            ? `Xóa ${confirmTarget.org.name}?`
            : confirmTarget?.action === 'suspend'
              ? `Tạm khóa ${confirmTarget.org.name}?`
              : `Kích hoạt ${confirmTarget?.org.name}?`
        }
        description={
          confirmTarget?.action === 'delete'
            ? 'Tất cả liên kết nhóm và tư cách thành viên trong không gian này sẽ bị xóa.'
            : 'Thao tác này sẽ cập nhật quyền truy cập không gian làm việc cho toàn bộ thành viên.'
        }
        confirmLabel={
          confirmTarget?.action === 'delete'
            ? 'Xóa'
            : confirmTarget?.action === 'suspend'
              ? 'Tạm khóa'
              : 'Kích hoạt'
        }
      />
    </div>
  );
}


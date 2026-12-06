import {
  ArrowRight,
  Building2,
  ExternalLink,
  Pencil,
  Plus,
  Power,
  Trash2,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActionMenu } from '@/components/common/ActionMenu';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge, getStatusLabel } from '@/components/common/StatusBadge';
import { OrganizationFormModal } from '@/features/organizations/OrganizationFormModal';
import { useAppContext } from '@/hooks/useAppContext';
import { usePermissions } from '@/hooks/usePermissions';
import { useToast } from '@/hooks/useToast';
import { ROUTES } from '@/routes/routes';
import { normalizeAxiosError } from '@/services/httpClient';
import { organizationService } from '@/services/organizationService';
import type { SortDirection } from '@/types/common';
import type { Organization, OrganizationStatus } from '@/types/organization';
import { getInitials } from '@/utils/format';

interface OrganizationOverviewSectionProps {
  organizations: Organization[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onCreateTeamForOrg?: (orgId: string) => void;
}

export function OrganizationOverviewSection({
  organizations,
  loading,
  error,
  onRetry,
  onCreateTeamForOrg,
}: OrganizationOverviewSectionProps) {
  const navigate = useNavigate();
  const toast = useToast();
  const { activeWorkspaceId, setActiveWorkspaceId, bumpDataVersion } = useAppContext();
  const perms = usePermissions();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrganizationStatus | 'ALL'>('ALL');
  const [sortField, setSortField] = useState<keyof Organization>('memberCount');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [page, setPage] = useState(0);
  const pageSize = 5;

  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<{
    org: Organization;
    action: 'suspend' | 'activate' | 'delete';
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return organizations
      .filter((org) => {
        if (statusFilter !== 'ALL' && org.status !== statusFilter) return false;
        if (!q) return true;
        return (
          org.name.toLowerCase().includes(q) ||
          org.slug.toLowerCase().includes(q) ||
          org.ownerName.toLowerCase().includes(q)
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
  }, [organizations, search, statusFilter, sortField, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageData = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const handleConfirmAction = async () => {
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
            <div className="flex items-center gap-2">
              <span className="truncate font-medium text-[#182230]">{org.name}</span>
              {activeWorkspaceId === org.id && (
                <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#4F46E5]">
                  Đang chọn
                </span>
              )}
            </div>
            <p className="truncate font-mono text-[11px] text-[#667085]">{org.slug}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'memberCount',
      header: 'Thành viên',
      sortable: true,
      sortField: 'memberCount',
      align: 'right',
      render: (org) => (
        <span className="font-medium text-[#182230] tabular-nums">{org.memberCount}</span>
      ),
    },
    {
      key: 'teamCount',
      header: 'Nhóm',
      sortable: true,
      sortField: 'teamCount',
      align: 'right',
      render: (org) => (
        <span className="font-medium text-[#182230] tabular-nums">{org.teamCount}</span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      sortable: true,
      sortField: 'status',
      render: (org) => <StatusBadge status={org.status} />,
    },
    {
      key: 'actions',
      header: 'Thao tác nhanh',
      align: 'right',
      render: (org) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => navigate(`/organizations/${org.id}`)}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E6E9F0] bg-white px-2.5 text-[12px] font-medium text-[#182230] transition-colors hover:bg-[#F7F8FC]"
          >
            <span>Mở</span>
          </button>
          <ActionMenu
            ariaLabel={`Thao tác cho ${org.name}`}
            items={[
              {
                id: 'view',
                label: 'Quản lý thành viên & chi tiết',
                icon: <ExternalLink className="h-3.5 w-3.5" />,
                onClick: () => navigate(`/organizations/${org.id}`),
              },
              {
                id: 'scope',
                label: activeWorkspaceId === org.id ? 'Bỏ phạm vi không gian' : 'Giới hạn tổng quan theo tổ chức',
                icon: <Building2 className="h-3.5 w-3.5" />,
                onClick: () =>
                  setActiveWorkspaceId(activeWorkspaceId === org.id ? 'ALL' : org.id),
              },
              ...(onCreateTeamForOrg && perms.canCreateTeam(org.currentUserRole)
                ? [
                    {
                      id: 'add-team',
                      label: 'Tạo nhóm trong tổ chức',
                      icon: <Users className="h-3.5 w-3.5" />,
                      onClick: () => onCreateTeamForOrg(org.id),
                    },
                  ]
                : []),
              ...(perms.canEditOrganization(org.currentUserRole)
                ? [
                  {
                    id: 'edit',
                    label: 'Chỉnh sửa tổ chức',
                    icon: <Pencil className="h-3.5 w-3.5" />,
                    onClick: () => setEditingOrg(org),
                  },
                  ]
                : []),
              ...(perms.canChangeOrganizationStatus
                ? [
                  {
                    id: 'toggle-status',
                    label: org.status === 'ACTIVE' ? 'Tạm khóa tổ chức' : 'Kích hoạt lại tổ chức',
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
        </div>
      ),
    },
  ];

  return (
    <section
      aria-labelledby="org-overview-heading"
      className="overflow-hidden rounded-xl border border-[#E6E9F0] bg-white"
    >
      <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 id="org-overview-heading" className="text-[15px] font-semibold text-[#182230]">
              Tổng quan Tổ chức
            </h2>
            <span className="rounded-md border border-[#E6E9F0] bg-[#F7F8FC] px-1.5 py-0.5 text-[11px] font-medium text-[#667085] tabular-nums">
              {organizations.length}
            </span>
          </div>
          <p className="mt-0.5 text-[12px] text-[#667085]">
            Không gian làm việc tenant, quy mô thành viên và thao tác quản trị nhanh
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(ROUTES.ORGANIZATIONS)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E6E9F0] bg-white px-2.5 text-[12px] font-medium text-[#182230] transition-colors hover:bg-[#F7F8FC]"
          >
            <span>Xem tất cả</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#667085]" />
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3 text-[12px] font-medium text-white transition-colors hover:bg-[#4338CA]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tạo tổ chức</span>
          </button>
        </div>
      </div>

      {/* Inline filter bar */}
      <div className="flex flex-col gap-2.5 border-t border-[#E6E9F0] bg-[#FCFCFD] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <SearchInput
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(0);
          }}
          placeholder="Lọc tổ chức theo tên hoặc slug..."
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
            { label: 'Tất cả', value: 'ALL', count: organizations.length },
            {
              label: 'Hoạt động',
              value: 'ACTIVE',
              count: organizations.filter((o) => o.status === 'ACTIVE').length,
            },
            {
              label: 'Tạm khóa',
              value: 'SUSPENDED',
              count: organizations.filter((o) => o.status === 'SUSPENDED').length,
            },
          ]}
        />
      </div>

      <DataTable
        data={pageData}
        columns={columns}
        rowKey={(org) => org.id}
        loading={loading}
        error={error}
        onRetry={onRetry}
        compact
        sortField={String(sortField)}
        sortDirection={sortDirection}
        onSortChange={(field, direction) => {
          setSortField(field as keyof Organization);
          setSortDirection(direction);
        }}
        onRowClick={(org) => navigate(`/organizations/${org.id}`)}
        emptyTitle="Không có tổ chức phù hợp"
        emptyDescription="Thử điều chỉnh từ khóa tìm kiếm, bộ lọc trạng thái hoặc tạo tổ chức mới."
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
              Xóa bộ lọc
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

      <OrganizationFormModal
        open={createOpen || Boolean(editingOrg)}
        onClose={() => {
          setCreateOpen(false);
          setEditingOrg(null);
        }}
        organization={editingOrg}
        onSuccess={() => bumpDataVersion()}
      />

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleConfirmAction}
        loading={confirmLoading}
        variant={confirmTarget?.action === 'activate' ? 'primary' : 'danger'}
        title={
          confirmTarget?.action === 'delete'
            ? `Xóa ${confirmTarget.org.name}?`
            : confirmTarget?.action === 'suspend'
              ? `Tạm khóa ${confirmTarget.org.name}?`
              : `Kích hoạt lại ${confirmTarget?.org.name}?`
        }
        description={
          confirmTarget?.action === 'delete'
            ? 'Thao tác này sẽ xóa mềm tổ chức và gỡ bỏ phạm vi các nhóm cùng thành viên liên quan.'
            : confirmTarget?.action === 'suspend'
              ? 'Các thành viên sẽ mất quyền truy cập không gian làm việc cho đến khi quản trị viên kích hoạt lại.'
              : 'Khôi phục trạng thái hoạt động cho toàn bộ thành viên và nhóm kỹ thuật trong tổ chức này.'
        }
        confirmLabel={
          confirmTarget?.action === 'delete'
            ? 'Xóa tổ chức'
            : confirmTarget?.action === 'suspend'
              ? 'Tạm khóa'
              : 'Kích hoạt'
        }
      />
    </section>
  );
}


import { Switch, Tooltip } from 'antd';
import { Lock, ShieldCheck } from 'lucide-react';
import { Fragment, useState } from 'react';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useAppContext } from '@/hooks/useAppContext';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useToast } from '@/hooks/useToast';
import { normalizeAxiosError } from '@/services/httpClient';
import { rbacService } from '@/services/rbacService';
import type { PermissionDomain } from '@/types/rbac';
import type { UserRole } from '@/types/user';
import { cn } from '@/utils/cn';

const DOMAIN_LABELS: Record<PermissionDomain, string> = {
  USER_GOVERNANCE: 'Quản trị Người dùng',
  ORGANIZATION_GOVERNANCE: 'Quản trị Tổ chức',
  TEAM_GOVERNANCE: 'Quản trị Nhóm',
  SECURITY_AUDIT: 'Bảo mật & Kiểm toán',
};

const SCOPE_LABELS: Record<'Organization' | 'Team', string> = {
  Organization: 'Phạm vi Tổ chức',
  Team: 'Phạm vi Nhóm',
};

export function RolesPage() {
  const toast = useToast();
  const { dataVersion, bumpDataVersion } = useAppContext();
  const [selectedRole, setSelectedRole] = useState<UserRole | 'ALL'>('ALL');
  const [updatingKey, setUpdatingKey] = useState<string | null>(null);

  const { data, loading, error, reload, setData } = useAsyncResource(
    () => rbacService.getSnapshot(),
    [dataVersion],
  );

  const handleToggle = async (role: UserRole, permissionId: string) => {
    const key = `${role}:${permissionId}`;
    setUpdatingKey(key);
    try {
      const updatedMatrix = await rbacService.togglePermission(role, permissionId);
      setData((prev) => (prev ? { ...prev, matrix: updatedMatrix } : prev));
      const enabled = updatedMatrix[role]?.includes(permissionId);
      toast.success(
        'Đã cập nhật chính sách RBAC',
        `Quyền ${permissionId} đã được ${enabled ? 'cấp cho' : 'thu hồi khỏi'} vai trò ${role}.`,
      );
      bumpDataVersion();
    } catch (err) {
      toast.error('Cập nhật thất bại', normalizeAxiosError(err).message);
    } finally {
      setUpdatingKey(null);
    }
  };

  if (loading && !data) {
    return <LoadingState variant="table" rows={6} />;
  }

  if (error || !data) {
    return (
      <ErrorState
        title="Không thể tải cấu hình RBAC"
        message={error ?? 'Ma trận phân quyền hiện không khả dụng.'}
        onRetry={() => void reload()}
      />
    );
  }

  const displayedRoles =
    selectedRole === 'ALL' ? data.roles : data.roles.filter((r) => r.code === selectedRole);

  const domains: PermissionDomain[] = [
    'USER_GOVERNANCE',
    'ORGANIZATION_GOVERNANCE',
    'TEAM_GOVERNANCE',
    'SECURITY_AUDIT',
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vai trò & Phân quyền"
        description="Cấu hình năng lực RBAC trên toàn nền tảng và kiểm tra quy tắc ủy quyền ở cấp tổ chức, cấp nhóm."
        meta={
          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Thực thi hai lớp</span>
          </span>
        }
      />

      {/* Platform Role Directory Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {data.roles.map((role) => {
          const active = selectedRole === role.code;
          return (
            <button
              key={role.code}
              type="button"
              onClick={() => setSelectedRole(active ? 'ALL' : role.code)}
              className={cn(
                'flex flex-col justify-between rounded-xl border bg-white p-4 text-left transition-colors',
                active
                  ? 'border-[#4F46E5] ring-1 ring-[#4F46E5]'
                  : 'border-[#E6E9F0] hover:border-[#CFD5E2]',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <StatusBadge status={role.code} showDot={false} />
                <span className="text-[11px] font-medium text-[#667085] tabular-nums">
                  {role.userCount} người dùng
                </span>
              </div>
              <p className="mt-2.5 text-[13px] font-semibold text-[#182230]">{role.label}</p>
              <p className="mt-1 line-clamp-2 text-[12px] leading-4 text-[#667085]">
                {role.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Interactive Permission Matrix */}
      <section className="overflow-hidden rounded-xl border border-[#E6E9F0] bg-white">
        <div className="flex flex-col gap-2 border-b border-[#E6E9F0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-[#182230]">
              Ma trận Phân quyền Vai trò Toàn cục
            </h2>
            <p className="mt-0.5 text-[12px] text-[#667085]">
              Bật/tắt quyền hạn cho từng vai trò nền tảng. Quản trị viên nền tảng giữ toàn quyền cố định.
            </p>
          </div>
          {selectedRole !== 'ALL' && (
            <button
              type="button"
              onClick={() => setSelectedRole('ALL')}
              className="inline-flex h-8 items-center rounded-lg border border-[#E6E9F0] bg-white px-3 text-[12px] font-medium text-[#182230] hover:bg-[#F7F8FC]"
            >
              Hiện tất cả vai trò
            </button>
          )}
        </div>

        <div className="w-full overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E6E9F0] bg-[#F9FAFB]">
                <th className="w-[300px] px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#667085]">
                  Quyền hạn chức năng
                </th>
                {displayedRoles.map((role) => (
                  <th
                    key={role.code}
                    className="px-3 py-3 text-center text-[11px] font-semibold uppercase tracking-[0.04em] text-[#667085]"
                  >
                    <div className="inline-flex items-center gap-1">
                      <span>{role.code}</span>
                      {role.immutable && (
                        <Tooltip title="Vai trò quản trị viên gốc cố định">
                          <Lock className="h-3 w-3 text-[#98A2B3]" />
                        </Tooltip>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E9F0]">
              {domains.map((domain) => {
                const domainPerms = data.permissions.filter((p) => p.domain === domain);
                return (
                  <Fragment key={domain}>
                    <tr className="bg-[#FCFCFD]">
                      <td
                        colSpan={displayedRoles.length + 1}
                        className="px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4F46E5]"
                      >
                        {DOMAIN_LABELS[domain]}
                      </td>
                    </tr>
                    {domainPerms.map((perm) => (
                      <tr key={perm.id} className="hover:bg-[#F9FAFB]">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-[13px] font-medium text-[#182230]">
                              {perm.label}
                            </span>
                            {perm.critical && (
                              <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                                Đặc quyền cao
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[12px] text-[#667085]">{perm.description}</p>
                        </td>
                        {displayedRoles.map((role) => {
                          const enabled = data.matrix[role.code]?.includes(perm.id) ?? false;
                          const isLocked = Boolean(role.immutable);
                          const isBusy = updatingKey === `${role.code}:${perm.id}`;
                          return (
                            <td key={role.code} className="px-3 py-3 text-center">
                              <Switch
                                size="small"
                                checked={enabled}
                                disabled={isLocked}
                                loading={isBusy}
                                aria-label={`${perm.label} cho ${role.code}`}
                                onChange={() => void handleToggle(role.code, perm.id)}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Scoped Resource Authorization Reference */}
      <section className="overflow-hidden rounded-xl border border-[#E6E9F0] bg-white">
        <div className="border-b border-[#E6E9F0] px-5 py-4">
          <h2 className="text-[15px] font-semibold text-[#182230]">
            Vai trò Thành viên theo Phạm vi Tài nguyên
          </h2>
          <p className="mt-0.5 text-[12px] text-[#667085]">
            Được thực thi ở tầng dịch vụ thông qua MembershipAccessService trên ranh giới từng tenant.
          </p>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[#E6E9F0] md:grid-cols-2 md:divide-x md:divide-y-0">
          {data.scopedRules.map((rule) => (
            <div key={`${rule.scope}-${rule.role}`} className="p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusBadge status={rule.role} showDot={false} />
                  <span className="text-[13px] font-semibold text-[#182230]">{rule.label}</span>
                </div>
                <span className="rounded bg-[#F7F8FC] px-2 py-0.5 text-[11px] font-medium text-[#667085]">
                  {SCOPE_LABELS[rule.scope]}
                </span>
              </div>
              <p className="mt-2 text-[12px] text-[#667085]">{rule.summary}</p>
              <ul className="mt-3 space-y-1.5">
                {rule.capabilities.map((cap) => (
                  <li key={cap} className="flex items-start gap-2 text-[12px] text-[#182230]">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#4F46E5]" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

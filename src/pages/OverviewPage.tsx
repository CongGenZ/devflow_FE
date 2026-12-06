import { Building2, FolderKanban, Plus, RefreshCw, Users, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { OrganizationOverviewSection } from '@/components/dashboard/OrganizationOverviewSection';
import { RecentActivitiesPanel } from '@/components/dashboard/RecentActivitiesPanel';
import { StatCard } from '@/components/dashboard/StatCard';
import { TeamOverviewSection } from '@/components/dashboard/TeamOverviewSection';
import { OrganizationFormModal } from '@/features/organizations/OrganizationFormModal';
import { TeamFormModal } from '@/features/teams/TeamFormModal';
import { useAppContext } from '@/hooks/useAppContext';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { usePermissions } from '@/hooks/usePermissions';
import { dashboardService } from '@/services/dashboardService';
import type { KpiMetric } from '@/types/common';

const KPI_ICONS: Record<KpiMetric['id'], typeof Users> = {
  users: Users,
  organizations: Building2,
  teams: UsersRound,
  projects: FolderKanban,
};

export function OverviewPage() {
  const navigate = useNavigate();
  const {
    activeWorkspaceId,
    activeWorkspace,
    workspaceOptions,
    dataVersion,
    bumpDataVersion,
  } = useAppContext();
  const perms = usePermissions();
  // Only organizations where the user may create teams (organization OWNER / ADMIN).
  const teamCreatableOrgs = workspaceOptions.filter((o) => perms.canCreateTeam(o.currentUserRole));

  const [createOrgOpen, setCreateOrgOpen] = useState(false);
  const [createTeamOrgId, setCreateTeamOrgId] = useState<string | null>(null);
  const [createTeamOpen, setCreateTeamOpen] = useState(false);

  const { data, loading, error, reload } = useAsyncResource(
    () => dashboardService.getDashboardOverview(activeWorkspaceId),
    [activeWorkspaceId, dataVersion],
  );

  const openCreateTeam = (orgId?: string) => {
    const preferred = orgId ?? (activeWorkspaceId !== 'ALL' ? activeWorkspaceId : null);
    setCreateTeamOrgId(
      preferred && teamCreatableOrgs.some((o) => o.id === preferred) ? preferred : null,
    );
    setCreateTeamOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tổng quan"
        description={
          activeWorkspace
            ? `Tổng quan vận hành theo phạm vi ${activeWorkspace.name} (${activeWorkspace.slug}).`
            : 'Chỉ số liên tổ chức, quản trị tenant, nhóm kỹ thuật và sự kiện kiểm tra gần đây.'
        }
        meta={
          <span className="inline-flex items-center rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-[#4F46E5]">
            Giai đoạn 1 · Nền tảng
          </span>
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => void reload()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E6E9F0] bg-white px-3 text-[13px] font-medium text-[#182230] transition-colors hover:bg-[#F7F8FC]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
            {teamCreatableOrgs.length > 0 && (
              <button
                type="button"
                onClick={() => openCreateTeam()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E6E9F0] bg-white px-3 text-[13px] font-medium text-[#182230] transition-colors hover:bg-[#F7F8FC]"
              >
                <Plus className="h-3.5 w-3.5 text-[#4F46E5]" />
                <span>Tạo nhóm</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setCreateOrgOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#4338CA]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tạo tổ chức</span>
            </button>
          </>
        }
      />

      {/* KPI Row */}
      {loading && !data ? (
        <LoadingState variant="cards" />
      ) : error && !data ? (
        <ErrorState title="Không thể tải chỉ số tổng quan" message={error} onRetry={() => void reload()} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {(data?.kpis ?? []).map((kpi) => (
            <StatCard
              key={kpi.id}
              title={kpi.title}
              value={kpi.value}
              deltaPercent={kpi.deltaPercent}
              comparisonLabel={kpi.comparisonLabel}
              detailText={kpi.detailText}
              icon={KPI_ICONS[kpi.id]}
              onClick={
                perms.canAccessPath(kpi.route) ? () => navigate(kpi.route) : undefined
              }
            />
          ))}
        </div>
      )}

      {/* Main Content Split: Organizations + Teams on left, Recent Activities on right */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <OrganizationOverviewSection
            organizations={data?.organizations ?? []}
            loading={loading && !data}
            error={error}
            onRetry={() => void reload()}
            onCreateTeamForOrg={(orgId) => openCreateTeam(orgId)}
          />

          <TeamOverviewSection
            teams={data?.teams ?? []}
            loading={loading && !data}
            error={error}
            onRetry={() => void reload()}
            onOpenCreateTeam={teamCreatableOrgs.length > 0 ? () => openCreateTeam() : undefined}
          />
        </div>

        <div className="space-y-6 xl:col-span-4">
          <RecentActivitiesPanel
            activities={data?.activities ?? []}
            loading={loading && !data}
            onRefresh={() => void reload()}
          />
        </div>
      </div>

      <OrganizationFormModal
        open={createOrgOpen}
        onClose={() => setCreateOrgOpen(false)}
        onSuccess={() => bumpDataVersion()}
      />

      <TeamFormModal
        open={createTeamOpen}
        onClose={() => setCreateTeamOpen(false)}
        organizations={teamCreatableOrgs}
        defaultOrganizationId={createTeamOrgId ?? undefined}
        onSuccess={() => bumpDataVersion()}
      />
    </div>
  );
}


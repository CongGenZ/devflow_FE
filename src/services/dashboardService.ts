import type { ActivityItem, ActivityType, KpiMetric, NotificationItem } from '@/types/common';
import type { Organization } from '@/types/organization';
import type { ProjectSummary } from '@/types/project';
import type { Team } from '@/types/team';
import type { User } from '@/types/user';
import { ROUTES } from '@/routes/routes';
import { API_CONFIG } from './apiConfig';
import { organizationService } from './organizationService';
import { projectService } from './projectService';
import { teamService } from './teamService';
import { safe } from './serviceUtils';
import { userService } from './userService';

export interface DashboardSnapshot {
  kpis: KpiMetric[];
  organizations: Organization[];
  teams: Team[];
  activities: ActivityItem[];
}

export interface GlobalSearchResults {
  organizations: Organization[];
  teams: Team[];
  users: User[];
  projects: ProjectSummary[];
}

const SEARCH_LIMIT = 4;

export const dashboardService = {
  async getDashboardOverview(workspaceOrgId: string | 'ALL' = 'ALL'): Promise<DashboardSnapshot> {
    const isAll = workspaceOrgId === 'ALL';

    const [organizations, teamPage] = await Promise.all([
      isAll
        ? organizationService
            .listOrganizations({ page: 0, size: API_CONFIG.MAX_PAGE_SIZE })
            .then((p) => p.content)
        : organizationService.getOrganizationById(workspaceOrgId).then((org) => [org]),
      teamService.listTeams({
        organizationId: isAll ? undefined : workspaceOrgId,
        page: 0,
        size: API_CONFIG.MAX_PAGE_SIZE,
      }),
    ]);
    const teams = teamPage.content;

    // Listing all users requires platform ADMIN; fall back to organization member counts.
    const memberCountSum = organizations.reduce((acc, org) => acc + org.memberCount, 0);
    const totalUsers = isAll
      ? await safe(
          userService.searchUsers({ page: 0, size: 1 }).then((p) => p.totalElements),
          memberCountSum,
        )
      : memberCountSum;

    const activeProjects = await safe(
      projectService.list({ status: 'ACTIVE', organizationId: workspaceOrgId, size: 1 }).then((p) => p.totalElements),
      0,
    );

    const kpis: KpiMetric[] = [
      {
        id: 'users',
        title: 'Tổng người dùng',
        value: totalUsers,
        detailText: isAll ? 'Tài khoản trên nền tảng' : 'Thành viên trong không gian',
        route: ROUTES.USERS,
      },
      {
        id: 'organizations',
        title: 'Tổ chức',
        value: organizations.length,
        detailText: `${organizations.filter((o) => o.status === 'ACTIVE').length} tổ chức đang hoạt động`,
        route: ROUTES.ORGANIZATIONS,
      },
      {
        id: 'teams',
        title: 'Nhóm',
        value: teamPage.totalElements,
        detailText: `${teams.filter((t) => t.status === 'ACTIVE').length} nhóm kỹ thuật đang hoạt động`,
        route: ROUTES.TEAMS,
      },
      {
        id: 'projects',
        title: 'Dự án đang triển khai',
        value: activeProjects,
        detailText: 'Dữ liệu dự án mẫu lưu trên trình duyệt',
        route: ROUTES.PROJECTS,
      },
    ];

    return {
      kpis,
      organizations,
      teams,
      activities: [],
    };
  },

  // Backend does not expose an activity feed yet.
  async listActivities(_type: ActivityType | 'ALL' = 'ALL'): Promise<ActivityItem[]> {
    return [];
  },

  // Backend does not expose notifications yet.
  async listNotifications(): Promise<NotificationItem[]> {
    return [];
  },

  async markNotificationRead(_id: string): Promise<NotificationItem[]> {
    return [];
  },

  async markAllNotificationsRead(): Promise<NotificationItem[]> {
    return [];
  },

  async globalSearch(query: string): Promise<GlobalSearchResults> {
    const keyword = query.trim();
    if (!keyword) {
      return { organizations: [], teams: [], users: [], projects: [] };
    }

    const [organizations, teams, users, projects] = await Promise.all([
      safe(
        organizationService
          .listOrganizations({ keyword, page: 0, size: SEARCH_LIMIT })
          .then((p) => p.content),
        [] as Organization[],
      ),
      safe(
        teamService.listTeams({ keyword, page: 0, size: SEARCH_LIMIT }).then((p) => p.content),
        [] as Team[],
      ),
      safe(
        userService.searchUsers({ keyword, page: 0, size: SEARCH_LIMIT }).then((p) => p.content),
        [] as User[],
      ),
      safe(
        projectService.list({ keyword, size: SEARCH_LIMIT }).then((p) => p.content),
        [] as ProjectSummary[],
      ),
    ]);

    return { organizations, teams, users, projects };
  },
};

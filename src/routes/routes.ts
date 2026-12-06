export const ROUTES = {
  OVERVIEW: '/',
  PROJECTS: '/projects',
  PROJECT_DETAIL: '/projects/:projectId',
  MY_TASKS: '/my-tasks',
  ORGANIZATIONS: '/organizations',
  ORGANIZATION_DETAIL: '/organizations/:id',
  TEAMS: '/teams',
  TEAM_DETAIL: '/teams/:id',
  USERS: '/users',
  ROLES: '/roles',
  SETTINGS: '/settings',
  LOGIN: '/login',
  RESET_PASSWORD: '/reset-password',
} as const;

export const projectPath = (projectId: string, segment = '') =>
  `${ROUTES.PROJECTS}/${projectId}${segment ? `/${segment}` : ''}`;

export interface NavItemConfig {
  id: string;
  label: string;
  path: string;
  description: string;
}

export const SIDEBAR_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'overview',
    label: 'Tổng quan',
    path: ROUTES.OVERVIEW,
    description: 'Chỉ số nền tảng, tổ chức, nhóm và nhật ký kiểm tra',
  },
  {
    id: 'projects',
    label: 'Dự án',
    path: ROUTES.PROJECTS,
    description: 'Danh mục dự án, tiến độ và không gian làm việc',
  },
  {
    id: 'my-tasks',
    label: 'Công việc của tôi',
    path: ROUTES.MY_TASKS,
    description: 'Công việc được giao trên mọi dự án',
  },
  {
    id: 'organizations',
    label: 'Tổ chức',
    path: ROUTES.ORGANIZATIONS,
    description: 'Danh mục tenant, cấp quyền thành viên và kiểm soát trạng thái',
  },
  {
    id: 'teams',
    label: 'Nhóm',
    path: ROUTES.TEAMS,
    description: 'Đội ngũ kỹ thuật, trưởng nhóm và danh sách thành viên',
  },
  {
    id: 'users',
    label: 'Quản lý người dùng',
    path: ROUTES.USERS,
    description: 'Tài khoản nền tảng, vai trò, cấp tài khoản và trạng thái hoạt động',
  },
  {
    id: 'roles',
    label: 'Vai trò & Phân quyền',
    path: ROUTES.ROLES,
    description: 'Ma trận chính sách RBAC ở cấp nền tảng và cấp tổ chức',
  },
  {
    id: 'settings',
    label: 'Cài đặt',
    path: ROUTES.SETTINGS,
    description: 'Bảo mật tài khoản, thông tin hồ sơ và cấu hình API',
  },
];

/** Routes restricted to platform ADMIN (backend rejects other roles). Checked via usePermissions().canAccessPath. */
export const ADMIN_ONLY_PATHS: string[] = [ROUTES.USERS, ROUTES.ROLES];

export interface RouteMeta {
  title: string;
  breadcrumbs: Array<{ label: string; path?: string }>;
}

export function resolveRouteMeta(pathname: string): RouteMeta {
  if (pathname === ROUTES.OVERVIEW) {
    return {
      title: 'Tổng quan',
      breadcrumbs: [{ label: 'DevFlow', path: ROUTES.OVERVIEW }, { label: 'Tổng quan' }],
    };
  }
  if (pathname.startsWith(ROUTES.PROJECTS)) {
    // The workspace header carries its own breadcrumb down to the project.
    return {
      title: 'Dự án',
      breadcrumbs: [
        { label: 'DevFlow', path: ROUTES.OVERVIEW },
        { label: 'Dự án', path: ROUTES.PROJECTS },
      ],
    };
  }
  if (pathname === ROUTES.MY_TASKS) {
    return {
      title: 'Công việc của tôi',
      breadcrumbs: [{ label: 'DevFlow', path: ROUTES.OVERVIEW }, { label: 'Công việc của tôi' }],
    };
  }
  if (pathname.startsWith('/organizations/')) {
    return {
      title: 'Chi tiết tổ chức',
      breadcrumbs: [
        { label: 'DevFlow', path: ROUTES.OVERVIEW },
        { label: 'Tổ chức', path: ROUTES.ORGANIZATIONS },
        { label: 'Chi tiết' },
      ],
    };
  }
  if (pathname === ROUTES.ORGANIZATIONS) {
    return {
      title: 'Tổ chức',
      breadcrumbs: [{ label: 'DevFlow', path: ROUTES.OVERVIEW }, { label: 'Tổ chức' }],
    };
  }
  if (pathname.startsWith('/teams/')) {
    return {
      title: 'Chi tiết nhóm',
      breadcrumbs: [
        { label: 'DevFlow', path: ROUTES.OVERVIEW },
        { label: 'Nhóm', path: ROUTES.TEAMS },
        { label: 'Chi tiết' },
      ],
    };
  }
  if (pathname === ROUTES.TEAMS) {
    return {
      title: 'Nhóm',
      breadcrumbs: [{ label: 'DevFlow', path: ROUTES.OVERVIEW }, { label: 'Nhóm' }],
    };
  }
  if (pathname === ROUTES.USERS) {
    return {
      title: 'Quản lý người dùng',
      breadcrumbs: [{ label: 'DevFlow', path: ROUTES.OVERVIEW }, { label: 'Quản lý người dùng' }],
    };
  }
  if (pathname === ROUTES.ROLES) {
    return {
      title: 'Vai trò & Phân quyền',
      breadcrumbs: [{ label: 'DevFlow', path: ROUTES.OVERVIEW }, { label: 'Vai trò & Phân quyền' }],
    };
  }
  if (pathname === ROUTES.SETTINGS) {
    return {
      title: 'Cài đặt',
      breadcrumbs: [{ label: 'DevFlow', path: ROUTES.OVERVIEW }, { label: 'Cài đặt' }],
    };
  }
  return {
    title: 'Tổng quan',
    breadcrumbs: [{ label: 'DevFlow', path: ROUTES.OVERVIEW }, { label: 'Tổng quan' }],
  };
}


import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { LoadingState } from '@/components/common/LoadingState';
import { useAppContext } from '@/hooks/useAppContext';
import { usePermissions } from '@/hooks/usePermissions';
import { AppLayout } from '@/layouts/AppLayout';
import { ProjectActivityPage } from '@/pages/activity/ProjectActivityPage';
import { ProjectBoardPage } from '@/pages/board/ProjectBoardPage';
import { LoginPage } from '@/pages/LoginPage';
import { ProjectMembersPage } from '@/pages/members/ProjectMembersPage';
import { ProjectLayout } from '@/pages/project-detail/ProjectLayout';
import { ProjectOverviewPage } from '@/pages/project-detail/ProjectOverviewPage';
import { ProjectsPage } from '@/pages/projects/ProjectsPage';
import { MyTasksPage } from '@/pages/tasks/MyTasksPage';
import { ProjectTasksPage } from '@/pages/tasks/ProjectTasksPage';
import { OrganizationDetailPage } from '@/pages/OrganizationDetailPage';
import { OrganizationsPage } from '@/pages/OrganizationsPage';
import { OverviewPage } from '@/pages/OverviewPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { RolesPage } from '@/pages/RolesPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { TeamDetailPage } from '@/pages/TeamDetailPage';
import { TeamsPage } from '@/pages/TeamsPage';
import { UsersPage } from '@/pages/UsersPage';
import { ROUTES } from './routes';

function ProtectedShell() {
  const { isAuthenticated, authLoading } = useAppContext();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F7F8FC] p-6">
        <LoadingState variant="cards" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  return <AppLayout />;
}

/** Blocks platform-admin modules for other roles (backend would answer 403 anyway). */
function AdminOnlyRoute() {
  const { isPlatformAdmin } = usePermissions();
  if (!isPlatformAdmin) {
    return <Navigate to={ROUTES.OVERVIEW} replace />;
  }
  return <Outlet />;
}

export function AppRouter() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />
        <Route element={<ProtectedShell />}>
          <Route path={ROUTES.OVERVIEW} element={<OverviewPage />} />
          <Route path={ROUTES.PROJECTS} element={<ProjectsPage />} />
          <Route path={ROUTES.PROJECT_DETAIL} element={<ProjectLayout />}>
            <Route index element={<ProjectOverviewPage />} />
            <Route path="tasks" element={<ProjectTasksPage />} />
            <Route path="board" element={<ProjectBoardPage />} />
            <Route path="members" element={<ProjectMembersPage />} />
            <Route path="activity" element={<ProjectActivityPage />} />
          </Route>
          <Route path={ROUTES.MY_TASKS} element={<MyTasksPage />} />
          <Route path={ROUTES.ORGANIZATIONS} element={<OrganizationsPage />} />
          <Route path={ROUTES.ORGANIZATION_DETAIL} element={<OrganizationDetailPage />} />
          <Route path={ROUTES.TEAMS} element={<TeamsPage />} />
          <Route path={ROUTES.TEAM_DETAIL} element={<TeamDetailPage />} />
          <Route element={<AdminOnlyRoute />}>
            <Route path={ROUTES.USERS} element={<UsersPage />} />
            <Route path={ROUTES.ROLES} element={<RolesPage />} />
          </Route>
          <Route path={ROUTES.SETTINGS} element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to={ROUTES.OVERVIEW} replace />} />
      </Routes>
    </BrowserRouter>
  );
}


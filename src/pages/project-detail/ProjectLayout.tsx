import { Lock, Pencil } from 'lucide-react';
import { NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import { ActionMenu } from '@/components/common/ActionMenu';
import { Breadcrumb } from '@/components/common/Breadcrumb';
import { Button } from '@/components/common/Button';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { UserAvatar } from '@/components/common/UserAvatar';
import { ProjectStatusBadge } from '@/components/project/ProjectStatusBadge';
import type { ProjectWorkspace } from '@/components/project/projectWorkspace';
import { useProjectActions } from '@/components/project/useProjectActions';
import { PROJECT_ROLE_META, VISIBILITY_META } from '@/constants/project';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDataVersion } from '@/hooks/useDataVersion';
import { useProjectAccess } from '@/hooks/useProjectAccess';
import { projectPath, ROUTES } from '@/routes/routes';
import { projectService } from '@/services/projectService';
import { cn } from '@/utils/cn';

const TABS = [
  { segment: '', label: 'Tổng quan' },
  { segment: 'tasks', label: 'Công việc' },
  { segment: 'board', label: 'Bảng Kanban' },
  { segment: 'members', label: 'Thành viên' },
  { segment: 'activity', label: 'Hoạt động' },
];

export function ProjectLayout() {
  const { projectId = '' } = useParams();
  const navigate = useNavigate();
  const version = useDataVersion();
  const accessOf = useProjectAccess();
  const { menuItems, openEdit, dialogs } = useProjectActions({ onDeleted: () => navigate(ROUTES.PROJECTS) });
  const { data, loading, error } = useAsyncResource(() => projectService.getById(projectId), [projectId, version]);
  const project = data?.id === projectId ? data : null;

  if (error) {
    return (
      <>
        <ErrorState title="Dự án không khả dụng" message={error} onRetry={() => navigate(ROUTES.PROJECTS)} />
        {dialogs}
      </>
    );
  }
  if (!project) return <LoadingState variant="table" rows={loading ? 5 : 3} />;

  const access = accessOf(project);
  const context: ProjectWorkspace = { project, access };
  // Editing has its own button; the menu holds the rest.
  const overflow = menuItems(project).filter((item) => item.id !== 'edit');

  return (
    <div className="space-y-4">
      <header className="space-y-3">
        <Breadcrumb items={[{ label: 'Dự án', path: ROUTES.PROJECTS }, { label: project.name }]} className="text-[12px] [&_li]:min-w-0 [&_ol]:min-w-0" />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#182230]">{project.name}</h1>
              <span className="rounded border border-[#E6E9F0] bg-white px-1.5 font-mono text-[11px] leading-5 text-[#475467]">{project.code}</span>
              <ProjectStatusBadge status={project.status} />
            </div>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#667085]">
              {project.manager && (
                <span className="inline-flex items-center gap-1.5">
                  <UserAvatar name={project.manager.fullName} src={project.manager.avatarUrl} size="xs" className="h-5 w-5 text-[9px]" />
                  Quản lý: <span className="font-medium text-[#182230]">{project.manager.fullName}</span>
                </span>
              )}
              <span>{project.team?.name ?? 'Chưa phân công nhóm'}</span>
              <span className="inline-flex items-center gap-1" title={VISIBILITY_META[project.visibility].hint}>
                <Lock className="h-3 w-3" aria-hidden="true" />
                {VISIBILITY_META[project.visibility].label}
              </span>
              <span>Vai trò của bạn: {project.currentUserRole ? PROJECT_ROLE_META[project.currentUserRole].label : 'không phải thành viên'}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {access.canManage && (
              <Button onClick={() => openEdit(project)}>
                <Pencil className="h-3.5 w-3.5" />
                Chỉnh sửa
              </Button>
            )}
            {overflow.length > 0 && <ActionMenu ariaLabel="Thao tác khác với dự án" items={overflow} />}
          </div>
        </div>

        <nav aria-label="Điều hướng dự án" className="flex gap-5 overflow-x-auto border-b border-[#E6E9F0]">
          {TABS.map((tab) => (
            <NavLink
              key={tab.segment}
              to={projectPath(project.id, tab.segment)}
              end
              className={({ isActive }) =>
                cn(
                  '-mb-px whitespace-nowrap border-b-2 pb-2.5 text-[13px] font-medium transition-colors',
                  isActive ? 'border-[#4F46E5] text-[#182230]' : 'border-transparent text-[#667085] hover:text-[#182230]',
                )
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </header>

      {project.status === 'ARCHIVED' && (
        <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-800">
          Dự án đã lưu trữ và chỉ có thể xem. Khôi phục dự án để tiếp tục cập nhật công việc.
        </p>
      )}

      <Outlet key={project.id} context={context} />
      {dialogs}
    </div>
  );
}

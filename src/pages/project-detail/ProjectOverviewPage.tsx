import { Link } from 'react-router-dom';
import { ActivityList } from '@/components/activity/ActivityList';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { UserAvatar } from '@/components/common/UserAvatar';
import { ProjectProgress } from '@/components/project/ProjectProgress';
import { ProjectTimeline } from '@/components/project/ProjectTimeline';
import { useProjectWorkspace } from '@/components/project/projectWorkspace';
import { PROJECT_ROLE_META } from '@/constants/project';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDataVersion } from '@/hooks/useDataVersion';
import { projectPath } from '@/routes/routes';
import { activityService } from '@/services/activityService';
import { projectMemberService } from '@/services/projectMemberService';
import { taskService } from '@/services/taskService';

const sectionLink = 'text-[12px] font-medium text-[#4F46E5] hover:underline';

export function ProjectOverviewPage() {
  const { project } = useProjectWorkspace();
  const version = useDataVersion();

  const { data, error, reload } = useAsyncResource(async () => {
    const [upcoming, activity, members] = await Promise.all([
      taskService.list({ projectId: project.id, status: 'OPEN', sortField: 'dueDate', sortDirection: 'asc', size: 5 }),
      activityService.list({ projectId: project.id, size: 7 }),
      projectMemberService.list(project.id),
    ]);
    return { upcoming: upcoming.content.filter((t) => t.dueDate), activity: activity.content, members };
  }, [project.id, version]);

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-4">
        <ProjectProgress project={project} />
        <section aria-label="Mô tả dự án" className="rounded-xl border border-[#E6E9F0] bg-white px-4 py-3.5">
          <h2 className="text-[13px] font-semibold text-[#182230]">Mô tả</h2>
          <p className="mt-1.5 max-w-3xl whitespace-pre-wrap text-[13px] leading-6 text-[#475467]">{project.description || 'Dự án chưa có mô tả.'}</p>
        </section>
        {error ? <ErrorState message={error} onRetry={() => void reload()} /> : data ? <ProjectTimeline project={project} upcoming={data.upcoming} /> : <LoadingState variant="list" rows={3} />}
      </div>

      {data && (
        <aside className="min-w-0 space-y-4">
          <section aria-label="Thành viên dự án" className="rounded-xl border border-[#E6E9F0] bg-white px-4 py-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-semibold text-[#182230]">
                Thành viên <span className="font-normal text-[#667085]">{data.members.length}</span>
              </h2>
              <Link to={projectPath(project.id, 'members')} className={sectionLink}>
                Xem tất cả
              </Link>
            </div>
            <ul className="mt-2 space-y-2">
              {data.members.slice(0, 6).map((m) => (
                <li key={m.userId} className="flex items-center gap-2.5">
                  <UserAvatar name={m.person.fullName} src={m.person.avatarUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] text-[#182230]">{m.person.fullName}</p>
                    <p className="text-[12px] text-[#667085]">{PROJECT_ROLE_META[m.role].label}</p>
                  </div>
                  <span className="text-[12px] tabular-nums text-[#667085]" title="Công việc chưa đóng">
                    {m.openTaskCount} việc
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-label="Hoạt động gần đây" className="rounded-xl border border-[#E6E9F0] bg-white px-4 py-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-semibold text-[#182230]">Hoạt động gần đây</h2>
              <Link to={projectPath(project.id, 'activity')} className={sectionLink}>
                Xem tất cả
              </Link>
            </div>
            {data.activity.length > 0 ? <ActivityList activities={data.activity} /> : <p className="py-2 text-[13px] text-[#667085]">Chưa có hoạt động.</p>}
          </section>
        </aside>
      )}
    </div>
  );
}

import { Link } from 'react-router-dom';
import { TASK_STATUS_META } from '@/constants/project';
import { projectPath } from '@/routes/routes';
import type { ProjectSummary } from '@/types/project';
import type { TaskStatus } from '@/types/task';
import { cn } from '@/utils/cn';

/** Headline counts plus a status breakdown; every figure links to the matching task list. */
export function ProjectProgress({ project }: { project: ProjectSummary }) {
  const { stats, progress } = project;
  const tasksLink = (status?: string) => `${projectPath(project.id, 'tasks')}${status ? `?status=${status}` : ''}`;

  const figures = [
    { label: 'Tổng công việc', value: stats.total, to: tasksLink() },
    { label: 'Hoàn thành', value: stats.done, to: tasksLink('DONE') },
    { label: 'Đang thực hiện', value: stats.inProgress, to: tasksLink('IN_PROGRESS') },
    { label: 'Quá hạn', value: stats.overdue, to: tasksLink('OVERDUE'), alert: stats.overdue > 0 },
  ];

  const segments: Array<[TaskStatus, number]> = [
    ['DONE', stats.done],
    ['IN_REVIEW', stats.inReview],
    ['IN_PROGRESS', stats.inProgress],
    ['TODO', stats.todo],
    ['BACKLOG', stats.backlog],
  ];
  const countable = stats.total - stats.cancelled;

  return (
    <section aria-label="Tiến độ dự án" className="overflow-hidden rounded-xl border border-[#E6E9F0] bg-white">
      <dl className="grid grid-cols-2 gap-px bg-[#E6E9F0] sm:grid-cols-4">
        {figures.map((f) => (
          <Link key={f.label} to={f.to} className="bg-white px-4 py-3 hover:bg-[#F9FAFB]">
            <dt className="text-[12px] text-[#667085]">{f.label}</dt>
            <dd className={cn('mt-0.5 text-[20px] font-semibold tabular-nums', f.alert ? 'text-[#DC2626]' : 'text-[#182230]')}>{f.value}</dd>
          </Link>
        ))}
      </dl>
      <div className="space-y-2.5 border-t border-[#E6E9F0] px-4 py-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[13px] font-semibold text-[#182230]">Tiến độ {progress}%</h2>
          <p className="text-[12px] text-[#667085]">
            {stats.done}/{countable} công việc hoàn thành{stats.cancelled > 0 && `, không tính ${stats.cancelled} đã hủy`}
          </p>
        </div>
        <div className="flex h-2 gap-px overflow-hidden rounded-full bg-[#EEF1F6]">
          {segments.map(([status, count]) =>
            count > 0 ? <span key={status} title={`${TASK_STATUS_META[status].label}: ${count}`} className={TASK_STATUS_META[status].bar} style={{ flexGrow: count }} /> : null,
          )}
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#667085]">
          {segments.map(([status, count]) => (
            <li key={status} className="inline-flex items-center gap-1.5">
              <span className={cn('h-2 w-2 rounded-sm', TASK_STATUS_META[status].bar)} aria-hidden="true" />
              {TASK_STATUS_META[status].label} <span className="tabular-nums text-[#182230]">{count}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

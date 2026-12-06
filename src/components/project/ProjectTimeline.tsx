import { DueDate, StatusIcon } from '@/components/task/TaskIndicators';
import { useTaskDrawer } from '@/hooks/useTaskDrawer';
import type { ProjectSummary } from '@/types/project';
import type { Task } from '@/types/task';
import { daysBetween, formatDay, todayKey } from '@/utils/date';
import { cn } from '@/utils/cn';

function scheduleNote(project: ProjectSummary, today: string): { text: string; late: boolean } {
  const { startDate, endDate, status } = project;
  if (status === 'COMPLETED') return { text: 'Dự án đã hoàn thành', late: false };
  if (startDate && today < startDate) return { text: `Bắt đầu sau ${daysBetween(today, startDate)} ngày`, late: false };
  if (!endDate) return { text: 'Chưa đặt ngày kết thúc', late: false };
  const left = daysBetween(today, endDate);
  return left < 0 ? { text: `Trễ ${-left} ngày so với kế hoạch`, late: true } : { text: `Còn ${left} ngày`, late: false };
}

/** Schedule position compared with work completed, followed by the next deadlines. */
export function ProjectTimeline({ project, upcoming }: { project: ProjectSummary; upcoming: Task[] }) {
  const { openTask } = useTaskDrawer();
  const today = todayKey();
  const { startDate, endDate } = project;
  const span = startDate && endDate ? Math.max(1, daysBetween(startDate, endDate)) : null;
  const elapsed = span && startDate ? Math.min(100, Math.max(0, Math.round((daysBetween(startDate, today) / span) * 100))) : null;
  const note = scheduleNote(project, today);

  return (
    <section aria-label="Timeline dự án" className="rounded-xl border border-[#E6E9F0] bg-white">
      <div className="space-y-3 px-4 py-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[13px] font-semibold text-[#182230]">Timeline</h2>
          <p className={cn('text-[12px]', note.late ? 'font-medium text-[#DC2626]' : 'text-[#667085]')}>{note.text}</p>
        </div>
        {elapsed !== null && (
          <>
            <div className="relative h-2 rounded-full bg-[#EEF1F6]">
              <div className="h-full rounded-full bg-[#C7D2FE]" style={{ width: `${elapsed}%` }} />
              {elapsed > 0 && elapsed < 100 && <span title="Hôm nay" className="absolute -top-1 h-4 w-0.5 rounded bg-[#4F46E5]" style={{ left: `${elapsed}%` }} />}
            </div>
            <p className="text-[12px] text-[#667085]">
              Đã qua {elapsed}% thời gian, hoàn thành {project.progress}% công việc.
            </p>
          </>
        )}
        <div className="flex justify-between text-[12px] tabular-nums text-[#667085]">
          <span>Bắt đầu {formatDay(startDate)}</span>
          <span>Kết thúc {formatDay(endDate)}</span>
        </div>
      </div>
      <div className="border-t border-[#E6E9F0] px-4 py-2">
        <h3 className="py-1.5 text-[12px] font-medium text-[#667085]">Đến hạn tiếp theo</h3>
        {upcoming.length === 0 ? (
          <p className="pb-2 text-[13px] text-[#667085]">Không có công việc đang mở nào đặt hạn.</p>
        ) : (
          <ul className="divide-y divide-[#F2F4F7]">
            {upcoming.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => openTask(t.id)} className="flex w-full items-center gap-2.5 py-2 text-left hover:text-[#4F46E5]">
                  <StatusIcon status={t.status} />
                  <span className="w-16 shrink-0 font-mono text-[11px] text-[#667085]">{t.code}</span>
                  <span className="min-w-0 flex-1 truncate text-[13px]">{t.title}</span>
                  <DueDate task={t} short />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

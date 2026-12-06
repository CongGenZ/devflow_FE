import { UserAvatar } from '@/components/common/UserAvatar';
import { useTaskDrawer } from '@/hooks/useTaskDrawer';
import type { ProjectActivity } from '@/types/activity';
import { cn } from '@/utils/cn';
import { formatDateTime, formatRelativeTime } from '@/utils/format';
import { describeActivity } from './describeActivity';

interface ActivityListProps {
  activities: ProjectActivity[];
  /** Hide the task reference, e.g. inside that task's own history. */
  hideSubject?: boolean;
  className?: string;
}

export function ActivityList({ activities, hideSubject = false, className }: ActivityListProps) {
  const { openTask } = useTaskDrawer();

  return (
    <ul className={cn('divide-y divide-[#F2F4F7]', className)}>
      {activities.map((a) => {
        const sentence = describeActivity(a);
        const actor = a.actor?.fullName ?? 'Người dùng đã rời';
        const label = a.taskCode ? `${a.taskCode} ${a.subject ?? ''}` : (a.subject ?? '');
        return (
          <li key={a.id} className="flex items-start gap-2.5 py-2.5">
            <UserAvatar name={actor} src={a.actor?.avatarUrl} size="xs" className="mt-0.5" />
            <div className="min-w-0 flex-1 text-[13px] leading-5 text-[#667085]">
              <span className="font-medium text-[#182230]">{actor}</span> {sentence.before}{' '}
              {hideSubject && a.taskCode ? (
                'công việc này'
              ) : a.taskId ? (
                <button type="button" onClick={() => openTask(a.taskId as string)} className="text-left font-medium text-[#182230] hover:text-[#4F46E5]">
                  {label}
                </button>
              ) : (
                <span className="font-medium text-[#182230]">{label}</span>
              )}{' '}
              {sentence.after}
              <time dateTime={a.createdAt} title={formatDateTime(a.createdAt)} className="block text-[12px] text-[#98A2B3]">
                {formatRelativeTime(a.createdAt)}
              </time>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

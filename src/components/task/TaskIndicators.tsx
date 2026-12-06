import {
  AlertOctagon,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  CircleDashed,
  CircleDot,
  CircleEllipsis,
  Equal,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { UserAvatar } from '@/components/common/UserAvatar';
import { TASK_LABELS, TASK_PRIORITY_META, TASK_STATUS_META } from '@/constants/project';
import type { Person } from '@/types/project';
import type { TaskPriority, TaskStatus } from '@/types/task';
import { formatDay, formatShortDay } from '@/utils/date';
import { cn } from '@/utils/cn';
import { isOverdue } from '@/utils/task';

const STATUS_ICONS: Record<TaskStatus, LucideIcon> = {
  BACKLOG: CircleDashed,
  TODO: Circle,
  IN_PROGRESS: CircleDot,
  IN_REVIEW: CircleEllipsis,
  DONE: CheckCircle2,
  CANCELLED: XCircle,
};

const PRIORITY_ICONS: Record<TaskPriority, LucideIcon> = {
  URGENT: AlertOctagon,
  HIGH: ChevronUp,
  MEDIUM: Equal,
  LOW: ChevronDown,
};

export function StatusIcon({ status, className }: { status: TaskStatus; className?: string }) {
  const Icon = STATUS_ICONS[status];
  return <Icon className={cn('h-3.5 w-3.5 shrink-0', TASK_STATUS_META[status].text, className)} aria-hidden="true" />;
}

export function TaskStatusLabel({ status }: { status: TaskStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] text-[#182230]">
      <StatusIcon status={status} />
      {TASK_STATUS_META[status].label}
    </span>
  );
}

export function PriorityIcon({ priority, className }: { priority: TaskPriority; className?: string }) {
  const Icon = PRIORITY_ICONS[priority];
  const meta = TASK_PRIORITY_META[priority];
  return (
    <span title={`Ưu tiên: ${meta.label}`} className="inline-flex shrink-0">
      <Icon className={cn('h-3.5 w-3.5', meta.text, className)} aria-label={`Ưu tiên ${meta.label}`} />
    </span>
  );
}

export function PriorityLabel({ priority }: { priority: TaskPriority }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] text-[#182230]">
      <PriorityIcon priority={priority} />
      {TASK_PRIORITY_META[priority].label}
    </span>
  );
}

export function LabelChips({ labels, max = 2 }: { labels: string[]; max?: number }) {
  const known = TASK_LABELS.filter((l) => labels.includes(l.id));
  if (known.length === 0) return null;
  const hidden = known.slice(max);
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {known.slice(0, max).map((label) => (
        <span
          key={label.id}
          className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-[#E6E9F0] bg-white px-1.5 text-[11px] leading-[18px] text-[#475467]"
        >
          <span className={cn('h-1.5 w-1.5 rounded-full', label.dot)} aria-hidden="true" />
          {label.name}
        </span>
      ))}
      {hidden.length > 0 && (
        <span className="text-[11px] text-[#667085]" title={hidden.map((l) => l.name).join(', ')}>
          +{hidden.length}
        </span>
      )}
    </span>
  );
}

export function DueDate({
  task,
  short = false,
  className,
}: {
  task: { dueDate: string | null; status: TaskStatus };
  short?: boolean;
  className?: string;
}) {
  if (!task.dueDate) return short ? null : <span className="text-[12px] text-[#98A2B3]">—</span>;
  const late = isOverdue(task);
  return (
    <span
      className={cn('whitespace-nowrap text-[12px] tabular-nums', late ? 'font-medium text-[#DC2626]' : 'text-[#667085]', className)}
      title={late ? 'Đã quá hạn' : undefined}
    >
      {short ? formatShortDay(task.dueDate) : formatDay(task.dueDate)}
    </span>
  );
}

export function Assignee({ person, withName = true }: { person: Person | null; withName?: boolean }) {
  if (!person) {
    return withName ? (
      <span className="whitespace-nowrap text-[12px] text-[#98A2B3]">Chưa giao</span>
    ) : (
      <span className="h-6 w-6 shrink-0 rounded-full border border-dashed border-[#D0D5DD]" title="Chưa giao" />
    );
  }
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap" title={person.fullName}>
      <UserAvatar name={person.fullName} src={person.avatarUrl} size="xs" />
      {withName && person.fullName}
    </span>
  );
}

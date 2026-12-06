import { cn } from '@/utils/cn';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral' | 'brand' | 'info';

const TONE_STYLES: Record<BadgeTone, { pill: string; dot: string }> = {
  success: {
    pill: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    dot: 'bg-emerald-500',
  },
  warning: {
    pill: 'border-amber-200 bg-amber-50 text-amber-800',
    dot: 'bg-amber-500',
  },
  danger: {
    pill: 'border-rose-200 bg-rose-50 text-rose-700',
    dot: 'bg-rose-500',
  },
  neutral: {
    pill: 'border-[#E6E9F0] bg-[#F2F4F7] text-[#475467]',
    dot: 'bg-[#667085]',
  },
  brand: {
    pill: 'border-indigo-200 bg-indigo-50 text-indigo-700',
    dot: 'bg-[#4F46E5]',
  },
  info: {
    pill: 'border-sky-200 bg-sky-50 text-sky-700',
    dot: 'bg-sky-500',
  },
};

const STATUS_CONFIG: Record<string, { label: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'Hoạt động', tone: 'success' },
  INVITED: { label: 'Đã mời', tone: 'info' },
  PENDING_VERIFICATION: { label: 'Chờ xác minh', tone: 'warning' },
  ON_HOLD: { label: 'Tạm hoãn', tone: 'warning' },
  INACTIVE: { label: 'Ngừng hoạt động', tone: 'neutral' },
  SUSPENDED: { label: 'Tạm khóa', tone: 'danger' },
  ARCHIVED: { label: 'Đã lưu trữ', tone: 'neutral' },
  REMOVED: { label: 'Đã xóa', tone: 'danger' },
  OWNER: { label: 'Chủ sở hữu', tone: 'brand' },
  ADMIN: { label: 'Quản trị viên', tone: 'brand' },
  TEAM_LEAD: { label: 'Trưởng nhóm', tone: 'info' },
  MEMBER: { label: 'Thành viên', tone: 'neutral' },
  LEADER: { label: 'Trưởng nhóm KT', tone: 'info' },
  PM: { label: 'PM', tone: 'brand' },
  PO: { label: 'PO', tone: 'info' },
  BA: { label: 'BA', tone: 'neutral' },
  DEVELOPER: { label: 'Lập trình viên', tone: 'neutral' },
  QA: { label: 'QA', tone: 'warning' },
  UAT: { label: 'UAT', tone: 'success' },
};

export function getStatusLabel(status: string): string {
  return STATUS_CONFIG[status]?.label ?? status.replace(/_/g, ' ');
}

interface StatusBadgeProps {
  status: string;
  label?: string;
  tone?: BadgeTone;
  showDot?: boolean;
  className?: string;
}

export function StatusBadge({
  status,
  label,
  tone,
  showDot = true,
  className,
}: StatusBadgeProps) {
  const mapped = STATUS_CONFIG[status] ?? {
    label: status.replace(/_/g, ' '),
    tone: 'neutral' as BadgeTone,
  };
  const resolvedTone = tone ?? mapped.tone;
  const resolvedLabel = label ?? mapped.label;
  const styles = TONE_STYLES[resolvedTone];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap',
        styles.pill,
        className,
      )}
    >
      {showDot && <span className={cn('h-1.5 w-1.5 rounded-full', styles.dot)} aria-hidden="true" />}
      <span>{resolvedLabel}</span>
    </span>
  );
}


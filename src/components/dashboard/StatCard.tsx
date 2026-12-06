import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';
import { formatNumber, formatPercentDelta } from '@/utils/format';

interface StatCardProps {
  title: string;
  value: number;
  deltaPercent?: number | null;
  comparisonLabel?: string;
  detailText?: string;
  icon: LucideIcon;
  onClick?: () => void;
  className?: string;
}

export function StatCard({
  title,
  value,
  deltaPercent,
  comparisonLabel,
  detailText,
  icon: Icon,
  onClick,
  className,
}: StatCardProps) {
  const hasDelta = typeof deltaPercent === 'number';
  const isPositive = (deltaPercent ?? 0) >= 0;

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={cn(
        'group rounded-xl border border-[#E6E9F0] bg-white p-4 transition-colors sm:p-5',
        onClick && 'cursor-pointer hover:border-[#CFD5E2]',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-medium text-[#667085]">{title}</span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E6E9F0] bg-[#F7F8FC] text-[#4F46E5] transition-colors group-hover:border-indigo-200 group-hover:bg-indigo-50/70">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className="text-[24px] font-semibold leading-8 tracking-[-0.02em] text-[#182230] tabular-nums">
          {formatNumber(value)}
        </span>

        {hasDelta && (
        <span
          className={cn(
            'inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold tabular-nums',
            isPositive
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-rose-200 bg-rose-50 text-rose-700',
          )}
        >
          {isPositive ? (
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          ) : (
            <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
          )}
          {formatPercentDelta(deltaPercent)}
        </span>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 text-[12px] text-[#667085]">
        {comparisonLabel && <span>{comparisonLabel}</span>}
        {detailText && <span className="truncate text-right text-[11px]">{detailText}</span>}
      </div>
    </div>
  );
}


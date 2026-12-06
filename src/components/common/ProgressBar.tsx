import { cn } from '@/utils/cn';

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EEF1F6]"
      >
        <div
          className={cn('h-full rounded-full', value === 100 ? 'bg-[#16A34A]' : 'bg-[#4F46E5]')}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="w-9 shrink-0 text-right text-[12px] tabular-nums text-[#667085]">{value}%</span>
    </div>
  );
}

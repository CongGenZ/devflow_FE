import { cn } from '@/utils/cn';

interface LoadingStateProps {
  variant?: 'table' | 'cards' | 'list';
  rows?: number;
  className?: string;
}

export function LoadingState({
  variant = 'table',
  rows = 5,
  className,
}: LoadingStateProps) {
  if (variant === 'cards') {
    return (
      <div className={cn('grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4', className)}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-[116px] animate-pulse rounded-xl border border-[#E6E9F0] bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-24 rounded bg-[#EEF1F6]" />
              <div className="h-8 w-8 rounded-lg bg-[#EEF1F6]" />
            </div>
            <div className="mt-4 h-7 w-20 rounded bg-[#EEF1F6]" />
            <div className="mt-2.5 h-3 w-32 rounded bg-[#EEF1F6]" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'list') {
    return (
      <div className={cn('divide-y divide-[#E6E9F0]', className)}>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex animate-pulse items-start gap-3 py-3.5">
            <div className="h-8 w-8 shrink-0 rounded-full bg-[#EEF1F6]" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-3/4 rounded bg-[#EEF1F6]" />
              <div className="h-3 w-1/3 rounded bg-[#EEF1F6]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={cn('w-full overflow-hidden rounded-lg border border-[#E6E9F0] bg-white', className)}>
      <div className="border-b border-[#E6E9F0] bg-[#F9FAFB] px-4 py-3">
        <div className="h-3.5 w-48 animate-pulse rounded bg-[#E6E9F0]" />
      </div>
      <div className="divide-y divide-[#E6E9F0]">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex animate-pulse items-center justify-between gap-4 px-4 py-3.5">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-[#EEF1F6]" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-36 rounded bg-[#EEF1F6]" />
                <div className="h-3 w-24 rounded bg-[#EEF1F6]" />
              </div>
            </div>
            <div className="hidden h-3.5 w-20 rounded bg-[#EEF1F6] sm:block" />
            <div className="hidden h-3.5 w-16 rounded bg-[#EEF1F6] md:block" />
            <div className="h-5 w-16 rounded-md bg-[#EEF1F6]" />
          </div>
        ))}
      </div>
    </div>
  );
}


import { Check, ChevronDown, Filter } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/cn';

export interface FilterOption<T extends string = string> {
  label: string;
  value: T;
  count?: number;
}

interface FilterDropdownProps<T extends string = string> {
  label: string;
  value: T;
  options: FilterOption<T>[];
  onChange: (value: T) => void;
  className?: string;
}

export function FilterDropdown<T extends string = string>({
  label,
  value,
  options,
  onChange,
  className,
}: FilterDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const toggle = () => {
    const left = containerRef.current?.getBoundingClientRect().left ?? 0;
    // 280px is the widest the list can grow.
    setAlignRight(left + 280 > window.innerWidth);
    setOpen((prev) => !prev);
  };

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    if (open) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const selectedOption = options.find((o) => o.value === value);
  const isFiltered = value !== 'ALL';

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={toggle}
        className={cn(
          'inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-[13px] font-medium transition-colors',
          isFiltered
            ? 'border-indigo-200 bg-indigo-50/70 text-[#4F46E5]'
            : 'border-[#E6E9F0] bg-white text-[#182230] hover:bg-[#F7F8FC]',
        )}
      >
        <Filter className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
        <span className="text-[#667085]">{label}:</span>
        <span className="font-semibold">{selectedOption?.label ?? value}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className={cn(
            'absolute z-30 mt-1.5 max-h-72 w-max min-w-[190px] max-w-[280px] overflow-y-auto rounded-lg border border-[#E6E9F0] bg-white p-1 shadow-lg shadow-slate-900/5 scrollbar-thin',
            alignRight ? 'right-0' : 'left-0',
          )}
        >
          {options.map((option) => {
            const active = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors',
                  active
                    ? 'bg-indigo-50 font-medium text-[#4F46E5]'
                    : 'text-[#182230] hover:bg-[#F7F8FC]',
                )}
              >
                <span className="flex items-center gap-2">
                  <Check
                    className={cn('h-3.5 w-3.5', active ? 'opacity-100' : 'opacity-0')}
                    aria-hidden="true"
                  />
                  <span>{option.label}</span>
                </span>
                {option.count !== undefined && (
                  <span className="text-[11px] text-[#667085] tabular-nums">{option.count}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}


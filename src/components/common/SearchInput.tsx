import { Search, X } from 'lucide-react';
import { cn } from '@/utils/cn';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  shortcutHint?: string;
  inputRef?: React.RefObject<HTMLInputElement>;
  onFocus?: () => void;
  ariaLabel?: string;
  className?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Tìm kiếm...',
  shortcutHint,
  inputRef,
  onFocus,
  ariaLabel,
  className,
}: SearchInputProps) {
  return (
    <div className={cn('relative flex items-center', className)}>
      <Search
        className="pointer-events-none absolute left-3 h-4 w-4 text-[#667085]"
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        aria-label={ariaLabel ?? placeholder}
        placeholder={placeholder}
        className="h-9 w-full rounded-lg border border-[#E6E9F0] bg-white pl-9 pr-14 text-[13px] text-[#182230] placeholder-[#667085] transition-colors hover:border-[#CFD5E2] focus:border-[#4F46E5] focus:outline-none"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Xóa tìm kiếm"
          className="absolute right-2 rounded p-1 text-[#667085] transition-colors hover:bg-[#F2F4F7] hover:text-[#182230]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : (
        shortcutHint && (
          <kbd className="pointer-events-none absolute right-2.5 hidden rounded border border-[#E6E9F0] bg-[#F7F8FC] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#667085] sm:inline-block">
            {shortcutHint}
          </kbd>
        )
      )}
    </div>
  );
}


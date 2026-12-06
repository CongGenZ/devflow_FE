import { TASK_LABELS } from '@/constants/project';
import { cn } from '@/utils/cn';

interface LabelPickerProps {
  value: string[];
  onChange: (labels: string[]) => void;
  disabled?: boolean;
}

export function LabelPicker({ value, onChange, disabled }: LabelPickerProps) {
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  return (
    <div role="group" aria-label="Nhãn" className="flex flex-wrap gap-1.5">
      {TASK_LABELS.map((label) => {
        const selected = value.includes(label.id);
        if (disabled && !selected) return null;
        return (
          <button
            key={label.id}
            type="button"
            disabled={disabled}
            aria-pressed={selected}
            onClick={() => toggle(label.id)}
            className={cn(
              'inline-flex h-6 items-center gap-1.5 rounded-md border px-2 text-[12px] transition-colors',
              selected
                ? 'border-indigo-300 bg-indigo-50 font-medium text-[#4338CA]'
                : 'border-[#E6E9F0] bg-white text-[#667085] hover:border-[#CFD5E2] hover:text-[#182230]',
            )}
          >
            <span className={cn('h-1.5 w-1.5 rounded-full', label.dot)} aria-hidden="true" />
            {label.name}
          </button>
        );
      })}
      {disabled && value.length === 0 && <span className="text-[12px] text-[#98A2B3]">Không có nhãn</span>}
    </div>
  );
}

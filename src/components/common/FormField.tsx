import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

const BASE =
  'w-full rounded-lg border border-[#E6E9F0] bg-white text-[13px] text-[#182230] placeholder:text-[#98A2B3] focus:border-[#4F46E5] focus:outline-none disabled:bg-[#F9FAFB] disabled:text-[#667085] aria-[invalid=true]:border-rose-400';

/** Class for single-line inputs and selects. */
export const controlClass = `${BASE} h-9 px-3`;
export const textareaClass = `${BASE} px-3 py-2 leading-5`;

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}

export function FormField({ id, label, required, error, hint, className, children }: FormFieldProps) {
  return (
    <div className={cn('min-w-0', className)}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-[#182230]">
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      {children}
      {error ? (
        <p role="alert" className="mt-1 text-[12px] text-rose-600">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 text-[12px] text-[#667085]">{hint}</p>
      )}
    </div>
  );
}

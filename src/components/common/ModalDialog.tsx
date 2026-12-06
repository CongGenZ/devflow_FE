import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useOverlay } from '@/hooks/useEscapeKey';
import { cn } from '@/utils/cn';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP: Record<NonNullable<ModalDialogProps['size']>, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

export function ModalDialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: ModalDialogProps) {
  useOverlay(open, onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-dialog-title"
    >
      <div
        className="fixed inset-0 bg-[#0B1220]/45 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={cn(
          'relative z-10 w-full overflow-hidden rounded-xl border border-[#E6E9F0] bg-white shadow-xl shadow-slate-900/10',
          SIZE_MAP[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E6E9F0] px-5 py-4">
          <div className="min-w-0">
            <h2 id="modal-dialog-title" className="text-[15px] font-semibold text-[#182230]">
              {title}
            </h2>
            {description && <p className="mt-0.5 text-[13px] text-[#667085]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="rounded-lg p-1 text-[#667085] transition-colors hover:bg-[#F2F4F7] hover:text-[#182230]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto px-5 py-4 scrollbar-thin">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2.5 border-t border-[#E6E9F0] bg-[#F9FAFB] px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}


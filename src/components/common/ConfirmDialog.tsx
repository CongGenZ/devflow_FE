import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { cn } from '@/utils/cn';
import { ModalDialog } from './ModalDialog';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  loading?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  variant = 'danger',
  loading = false,
}: ConfirmDialogProps) {
  const isDanger = variant === 'danger';

  return (
    <ModalDialog
      open={open}
      onClose={loading ? () => undefined : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E6E9F0] bg-white px-3.5 text-[13px] font-medium text-[#182230] transition-colors hover:bg-[#F2F4F7] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void onConfirm()}
            className={cn(
              'inline-flex h-9 items-center justify-center rounded-lg px-3.5 text-[13px] font-medium text-white transition-colors disabled:opacity-60',
              isDanger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#4F46E5] hover:bg-[#4338CA]',
            )}
          >
            {loading ? 'Đang xử lý...' : confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
            isDanger
              ? 'border-rose-200 bg-rose-50 text-rose-600'
              : 'border-indigo-200 bg-indigo-50 text-[#4F46E5]',
          )}
        >
          {isDanger ? (
            <AlertTriangle className="h-4.5 w-4.5" aria-hidden="true" />
          ) : (
            <ShieldAlert className="h-4.5 w-4.5" aria-hidden="true" />
          )}
        </div>
        <p className="text-[13px] leading-5 text-[#667085]">{description}</p>
      </div>
    </ModalDialog>
  );
}


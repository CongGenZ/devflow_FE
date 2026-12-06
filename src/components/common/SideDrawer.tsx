import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { useOverlay } from '@/hooks/useEscapeKey';

interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  header: ReactNode;
  headerActions?: ReactNode;
  children: ReactNode;
}

export function SideDrawer({ open, onClose, ariaLabel, header, headerActions, children }: SideDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useOverlay(open, onClose);

  // Move focus into the panel and give it back to the opener on close.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => opener?.focus?.();
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={ariaLabel}>
      <div className="fixed inset-0 bg-[#0B1220]/30" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="relative z-10 flex h-full w-full max-w-[920px] animate-drawer-in flex-col border-l border-[#E6E9F0] bg-white shadow-xl shadow-slate-900/10 focus:outline-none"
      >
        <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#E6E9F0] px-4 sm:px-5">
          <div className="min-w-0 flex-1">{header}</div>
          <div className="flex shrink-0 items-center gap-1">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="rounded-lg p-1.5 text-[#667085] transition-colors hover:bg-[#F2F4F7] hover:text-[#182230]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">{children}</div>
      </div>
    </div>
  );
}

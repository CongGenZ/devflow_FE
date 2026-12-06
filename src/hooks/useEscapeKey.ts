import { useEffect, useRef } from 'react';

/** Open overlays, innermost last, so Escape only dismisses the top one. */
const stack: Array<{ current: () => void }> = [];

function handleKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && !event.defaultPrevented) stack[stack.length - 1]?.current();
}

/** Registers an overlay: Escape closes it and page scrolling is locked while any overlay is open. */
export function useOverlay(open: boolean, onClose: () => void): void {
  const handler = useRef(onClose);
  handler.current = onClose;

  useEffect(() => {
    if (!open) return;
    const entry = { current: () => handler.current() };
    if (stack.length === 0) {
      document.addEventListener('keydown', handleKey);
      document.body.style.overflow = 'hidden';
    }
    stack.push(entry);
    return () => {
      stack.splice(stack.indexOf(entry), 1);
      if (stack.length === 0) {
        document.removeEventListener('keydown', handleKey);
        document.body.style.overflow = '';
      }
    };
  }, [open]);
}

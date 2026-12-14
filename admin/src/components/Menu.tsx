import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Click-to-open popover menu anchored to its trigger. */
export function Menu({
  trigger, children, align = 'end', side = 'bottom', className,
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'start' | 'end';
  /** Which side of the trigger the menu opens on; `right` aligns bottom edges. */
  side?: 'bottom' | 'top' | 'right';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  // Closing from inside the menu (item chosen, Escape) hands focus back to the
  // trigger, so a dialog opened from an item can restore focus there later.
  const closeToTrigger = () => {
    setOpen(false);
    root.current?.querySelector<HTMLElement>('button, a[href], [tabindex]')?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeToTrigger();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      {trigger({ open, toggle: () => setOpen((v) => !v) })}
      {open && (
        <div
          role="menu"
          className={cn(
            'absolute z-40 min-w-[200px] rounded-14 border border-line-in bg-panel p-1.5 shadow-[0_12px_18px_rgb(0_0_0/10%),0_2px_4px_rgb(0_0_0/5%)]',
            side === 'right'
              ? 'bottom-0 left-[calc(100%+10px)] origin-bottom-left animate-[pop-in_.15s_var(--ease)]'
              : cn(
                side === 'top' ? 'bottom-[calc(100%+6px)]' : 'top-[calc(100%+6px)]',
                align === 'end' ? 'right-0' : 'left-0',
                side === 'top'
                  ? (align === 'end' ? 'origin-bottom-right' : 'origin-bottom-left')
                  : (align === 'end' ? 'origin-top-right' : 'origin-top-left'),
                side === 'top' ? 'animate-[pop-in_.15s_var(--ease)]' : 'animate-[pop_.15s_var(--ease)]',
              ),
            className,
          )}
        >
          {children(closeToTrigger)}
        </div>
      )}
    </div>
  );
}

export function MenuItem({
  icon, children, onSelect, danger,
}: { icon?: ReactNode; children: ReactNode; onSelect: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onSelect}
      className={cn(
        'flex h-8 w-full items-center gap-2.5 rounded-10 px-2.5 text-left text-13 transition-colors hover:bg-hover',
        danger ? 'text-red-ink' : 'text-ink',
      )}
    >
      {icon}
      {children}
    </button>
  );
}

export function MenuSeparator() {
  return <div className="my-1 h-px bg-line-in" />;
}

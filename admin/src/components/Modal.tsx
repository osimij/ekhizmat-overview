import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';
import { Icon } from './Icon';

/** Ref that always holds the latest value, so effects needn't depend on it. */
function useLatest<T>(value: T) {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

/**
 * While any dialog is open, the app (#root) is inert: Tab can't leave the
 * dialog and screen readers don't read the page behind it. Dialogs portal into
 * <body>, outside #root, so they stay interactive. Counted so nested dialogs
 * don't release the lock early. Focus returns to the opener on close.
 */
let locks = 0;
function useDialogLock(open: boolean, initialFocus: () => HTMLElement | null | undefined) {
  const focusRef = useLatest(initialFocus);
  useEffect(() => {
    if (!open) return;
    const root = document.getElementById('root');
    // Record the opener before anything inside the dialog takes focus
    // (don't use autoFocus in dialogs: it runs first and hides the opener).
    const prev = document.activeElement as HTMLElement | null;
    if (locks++ === 0 && root) root.inert = true;
    focusRef.current()?.focus();
    return () => {
      if (--locks === 0 && root) root.inert = false;
      prev?.focus();
    };
  }, [open, focusRef]);
}

/**
 * Dialog: white, 18px corners, 24px padding, veil shadow, close button
 * top-right; scrim rgba(0,0,0,.4) + 8px backdrop blur.
 */
export function Modal({
  open, onClose, title, description, children, footer, width = 840, className,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  width?: number;
  className?: string;
}) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useLatest(onClose);
  useDialogLock(open, () => panel.current);

  // Depends on `open` only: an inline onClose must not re-run this (it would
  // steal focus from inputs inside the dialog on every keystroke).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, closeRef]);

  if (!open) return null;

  return createPortal(
    // Outer layer scrolls; inner flex centers with margin-free min-h-full so a
    // dialog taller than the viewport starts at the top instead of being clipped.
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="fixed inset-0 bg-scrim backdrop-blur-[8px] animate-[fade_.2s_var(--ease)]" onClick={onClose} />
      <div className="pointer-events-none relative flex min-h-full items-center justify-center p-6">
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        style={{ maxWidth: width }}
        className={cn('pointer-events-auto relative w-full rounded-18 bg-panel p-6 shadow-veil outline-none animate-[pop_.2s_var(--ease)]', className)}
      >
        <h2 id={titleId} className="h2 pr-10 text-ink">{title}</h2>
        {description && <p className="pt-1 text-13 text-ink-3">{description}</p>}
        {children && <div className="pt-5">{children}</div>}
        {footer && <div className="flex justify-end gap-2 pt-5">{footer}</div>}
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="absolute right-4 top-4 grid size-8 place-items-center rounded-10 text-ink-2 hover:bg-hover hover:text-ink"
        >
          <Icon name="x" size={18} />
        </button>
      </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Confirm dialog: 400px, centered 44px tinted icon tile, 16px title, 13px body,
 * two equal-width buttons.
 */
export function ConfirmDialog({
  open, onClose, onConfirm, title, description, icon, confirmLabel, cancelLabel = 'Отмена', tone = 'danger',
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  confirmLabel: ReactNode;
  cancelLabel?: ReactNode;
  tone?: 'danger' | 'primary';
}) {
  const titleId = useId();
  const descId = useId();
  const closeRef = useLatest(onClose);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  // Destructive confirms focus the safe choice; others focus the action.
  useDialogLock(open, () => (tone === 'danger' ? cancelRef.current : confirmRef.current));
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, closeRef]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center p-6">
      <div className="fixed inset-0 bg-scrim backdrop-blur-[8px] animate-[fade_.2s_var(--ease)]" onClick={onClose} />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className="relative flex w-full max-w-[400px] flex-col items-center rounded-18 bg-panel p-6 text-center shadow-veil animate-[pop_.2s_var(--ease)]"
      >
        {icon && (
          <span className={cn('grid size-11 place-items-center rounded-14', tone === 'danger' ? 'bg-red-tint text-red-ink' : 'bg-blue-tint text-blue-ink')}>
            {icon}
          </span>
        )}
        <h2 id={titleId} className="h2 pt-3 text-ink">{title}</h2>
        {description && <p id={descId} className="pt-1 text-13 text-ink-2">{description}</p>}
        <div className="grid w-full grid-cols-2 gap-2 pt-5">
          <button ref={cancelRef} type="button" onClick={onClose} className="h-8 rounded-10 bg-panel shadow-raised hover:bg-field-on-panel text-13 font-medium text-ink">
            {cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            className={cn('h-8 rounded-10 text-13 font-medium text-white', tone === 'danger' ? 'bg-red-fill hover:bg-red' : 'bg-blue hover:bg-blue-hover')}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

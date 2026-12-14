import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';
import type { Locale } from '@/mocks/builder/types';
import { locales } from './model';

/**
 * Text edited in place on the canvas (labels, titles). Plain text only; Enter finishes
 * unless `multiline`. The empty state shows `placeholder` faint — used for the
 * other-language fallback when a translation is missing.
 */
export function EditableText({
  value, onChange, placeholder, readOnly, multiline, className, label, onFocus, title,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  readOnly?: boolean;
  multiline?: boolean;
  className?: string;
  label: string;
  onFocus?: () => void;
  /** Titles (form name, step name) get a quiet grey surface on hover so they read as editable. */
  title?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && document.activeElement !== el && el.textContent !== value) el.textContent = value;
  }, [value]);

  if (readOnly) return <span className={className}>{value || <span className="text-ink-faint">{placeholder}</span>}</span>;

  const onKeyDown = (e: KeyboardEvent<HTMLSpanElement>) => {
    if (e.key === 'Enter' && !multiline) { e.preventDefault(); e.currentTarget.blur(); }
    if (e.key === 'Escape') e.currentTarget.blur();
  };

  return (
    <span
      ref={ref}
      role="textbox"
      aria-label={label}
      aria-multiline={multiline || undefined}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck={false}
      data-placeholder={placeholder}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      onInput={(e) => {
        const text = e.currentTarget.textContent ?? '';
        if (!text) e.currentTarget.innerHTML = '';
        onChange(text);
      }}
      className={cn(
        // No ring while typing: the caret and the selected field's outline already say "editing".
        'cursor-text rounded-7 outline-none transition-[background-color,box-shadow] duration-150',
        title && 'hover:bg-hover hover:shadow-[0_0_0_4px_var(--hover)] focus:bg-transparent focus:shadow-none',
        'empty:before:pointer-events-none empty:before:text-ink-faint empty:before:content-[attr(data-placeholder)]',
        className,
      )}
    />
  );
}

export type ToastState = { message: string; action?: { label: string; run: () => void } } | null;

/** Dark toast with an optional inline action ("Отменить"). */
export function Toast({ toast, onDone }: { toast: ToastState; onDone: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(onDone, 4000);
    return () => window.clearTimeout(t);
  }, [toast, onDone]);
  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-3 rounded-pill bg-ink py-1.5 pl-4 pr-1.5 text-13 text-white shadow-veil transition-[opacity,transform] duration-200 ease-ui',
        toast ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0',
        toast && !toast.action && 'pr-4',
      )}
    >
      <span className="min-h-7 content-center">{toast?.message}</span>
      {toast?.action && (
        <button
          type="button"
          onClick={() => { toast.action!.run(); onDone(); }}
          className="h-7 rounded-pill bg-white/15 px-3 font-medium text-white hover:bg-white/25"
        >
          {toast.action.label}
        </button>
      )}
    </div>,
    document.body,
  );
}

/** Small keyboard hint chip. */
export function Kbd({ children }: { children: string }) {
  return <kbd className="inline-grid h-5 min-w-5 place-items-center rounded-7 bg-field px-1 font-sans text-11 text-ink-3">{children}</kbd>;
}

/** One language switch for editing and preview; a dot marks languages with missing texts. */
export function LangSwitch({ lang, setLang, missing }: { lang: Locale; setLang: (l: Locale) => void; missing: Record<Locale, number> }) {
  return (
    <div role="radiogroup" aria-label="Язык формы" className="flex items-center gap-0.5 rounded-10 bg-track p-0.5">
      {locales.map((l) => (
        <button
          key={l.id}
          type="button"
          role="radio"
          aria-checked={lang === l.id}
          title={missing[l.id] ? `${l.name}: ${missing[l.id]} без перевода` : `${l.name}: всё переведено`}
          onClick={() => setLang(l.id)}
          className={cn(
            'relative h-7 min-w-10 rounded-7 px-2.5 text-12 font-medium transition-colors',
            lang === l.id ? 'bg-panel text-ink shadow-raised' : 'text-ink-3 hover:text-ink',
          )}
        >
          {l.label}
          {missing[l.id] > 0 && <span className="absolute right-1 top-1 size-1.5 rounded-full bg-amber-solid" />}
        </button>
      ))}
    </div>
  );
}

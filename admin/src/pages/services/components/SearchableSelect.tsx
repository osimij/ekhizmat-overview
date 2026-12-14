import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Icon } from '@/components';
import { cn } from '@/lib/cn';

export type SearchableOption = { value: string; label: string };

/**
 * Combobox: 52px field-styled trigger, popover with a search box and a
 * filtered option list (web-dev SearchableSelect.tsx). Candidate for promotion.
 */
export function SearchableSelect({
  id, value, options, onChange, placeholder, searchPlaceholder, emptyMessage, invalid, describedBy,
}: {
  id?: string;
  value: string;
  options: SearchableOption[];
  onChange: (value: string) => void;
  placeholder: string;
  searchPlaceholder: string;
  emptyMessage: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const selected = options.find((o) => o.value === value);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options).slice(0, 50);
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const choose = (v: string) => {
    onChange(v);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={root} className="relative">
      <button
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onClick={() => { setOpen((v) => !v); setActive(0); }}
        className={cn(
          'flex h-9 w-full items-center gap-2 rounded-10 bg-field px-3 text-left text-13 outline-none transition-shadow focus:ring-2 focus:ring-focus',
          invalid && 'ring-2 ring-red',
        )}
      >
        <span className={cn('min-w-0 flex-1 truncate', selected ? 'text-ink' : 'text-ink-2')}>{selected?.label ?? placeholder}</span>
        <Icon name="chev-d" size={16} className={cn('shrink-0 text-ink-2 transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="absolute inset-x-0 top-[calc(100%+6px)] z-40 rounded-18 border border-line-in bg-panel p-2 shadow-[0_12px_18px_rgb(0_0_0/10%),0_2px_4px_rgb(0_0_0/5%)] animate-[pop_.15s_var(--ease)]">
          <span className="relative block">
            <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input
              ref={search}
              type="search"
              value={query}
              placeholder={searchPlaceholder}
              aria-controls={listId}
              onChange={(e) => { setQuery(e.target.value); setActive(0); }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, filtered.length - 1)); }
                if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
                if (e.key === 'Enter' && filtered[active]) { e.preventDefault(); choose(filtered[active].value); }
                if (e.key === 'Escape') setOpen(false);
              }}
              className="h-8 w-full rounded-10 bg-field pl-9 pr-3 text-13 text-ink outline-none placeholder:text-ink-3"
            />
          </span>
          <ul id={listId} role="listbox" className="mt-1 max-h-[280px] overflow-y-auto">
            {filtered.length === 0 ? (
              <li className="px-3 py-3 text-13 text-ink-3">{emptyMessage}</li>
            ) : (
              filtered.map((o, i) => (
                <li
                  key={o.value}
                  role="option"
                  aria-selected={o.value === value}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(o.value)}
                  className={cn(
                    'flex cursor-pointer items-start gap-2 rounded-10 px-3 py-2 text-13 text-ink',
                    i === active && 'bg-hover',
                  )}
                >
                  <span className="min-w-0 flex-1">{o.label}</span>
                  {o.value === value && <Icon name="check" size={16} className="mt-0.5 shrink-0 text-blue-ink" />}
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

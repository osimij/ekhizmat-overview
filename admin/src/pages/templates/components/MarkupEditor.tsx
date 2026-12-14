import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';

/**
 * Port of DocumentTemplateMarkupEditor: a monospace textarea that suggests
 * supported placeholders after `{{` and inserts `{{name}}` on Enter / Tab / click.
 */
export function MarkupEditor({
  id, value, onChange, suggestions, maxLength, invalid, className,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  suggestions: string[];
  maxLength?: number;
  invalid?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const listId = `${id ?? 'markup'}-suggestions`;

  const filtered = useMemo(() => {
    if (query === null) return [];
    const q = query.toLowerCase();
    return suggestions.filter((s) => s.toLowerCase().includes(q)).slice(0, 8);
  }, [query, suggestions]);

  function refresh(el: HTMLTextAreaElement) {
    const before = el.value.slice(0, el.selectionStart);
    const open = before.lastIndexOf('{{');
    const candidate = open >= 0 ? before.slice(open + 2) : null;
    if (candidate === null || candidate.includes('}}') || !/^[A-Za-z0-9._-]*$/.test(candidate)) { setQuery(null); return; }
    if (candidate !== query) setActive(0);
    setQuery(candidate);
  }

  function insert(name: string) {
    const el = ref.current;
    if (!el) return;
    const before = value.slice(0, el.selectionStart);
    const open = before.lastIndexOf('{{');
    const start = open >= 0 ? open : el.selectionStart;
    const token = `{{${name.replace(/\*$/, 'field')}}}`;
    const next = value.slice(0, start) + token + value.slice(el.selectionEnd);
    onChange(next);
    setQuery(null);
    const caret = start + token.length;
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(caret, caret); });
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (filtered.length === 0) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => (i + 1) % filtered.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (i - 1 + filtered.length) % filtered.length); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); insert(filtered[active]!); }
    else if (e.key === 'Escape') { e.preventDefault(); setQuery(null); }
  }

  return (
    <div className="relative">
      <textarea
        ref={ref}
        id={id}
        value={value}
        maxLength={maxLength}
        spellCheck={false}
        aria-invalid={invalid || undefined}
        aria-autocomplete="list"
        aria-expanded={filtered.length > 0}
        aria-controls={filtered.length > 0 ? listId : undefined}
        aria-activedescendant={filtered.length > 0 ? `${listId}-${active}` : undefined}
        onChange={(e) => { onChange(e.target.value); refresh(e.target); }}
        onKeyUp={(e) => refresh(e.currentTarget)}
        onKeyDown={onKeyDown}
        onBlur={() => requestAnimationFrame(() => setQuery(null))}
        className={cn(
          'min-h-[200px] w-full resize-y rounded-14 bg-field px-4 py-3 font-mono text-12 leading-5 text-ink outline-none placeholder:text-ink-3 focus:ring-2 focus:ring-focus',
          invalid && 'ring-2 ring-red-ink',
          className,
        )}
      />
      {filtered.length > 0 && (
        <div id={listId} role="listbox" aria-label="Подсказки поддерживаемых подстановок" className="absolute left-3 top-full z-10 mt-1 w-[300px] rounded-14 border border-line-in bg-panel p-1.5 shadow-veil">
          {filtered.map((s, i) => (
            <button
              key={s}
              id={`${listId}-${i}`}
              type="button"
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insert(s)}
              className={cn('block w-full rounded-10 px-2.5 py-1.5 text-left font-mono text-12', i === active ? 'bg-blue-tint text-blue-ink' : 'text-ink hover:bg-hover')}
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

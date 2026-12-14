import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, type IconName } from '@/components';
import { cn } from '@/lib/cn';
import type { FieldType } from '@/mocks/builder/types';
import { type LibraryField, fallback, kindGroups, kindOf } from './model';
import { useReadyFields } from './readyFields';

type Item =
  | { kind: 'type'; id: string; type: FieldType; icon: IconName; label: string; hint: string; group: string }
  | { kind: 'library'; id: string; item: LibraryField; icon: IconName; label: string; hint: string; group: string };

const LIBRARY = 'Готовые поля';
const COLS = 4;

const typeItems = (from: number, to?: number) => kindGroups.slice(from, to)
  .flatMap((g) => g.kinds.map((k): Item => ({ kind: 'type', id: k.type, type: k.type, icon: k.icon, label: k.label, hint: k.hint, group: g.label })));
/** Ready fields: the 8 most recent, so the picker still fits without scrolling. */
const readyItems = (ready: LibraryField[]) => ready.slice(0, 8)
  .map((l): Item => ({ kind: 'library', id: l.id, item: l, icon: kindOf(l.field.type).icon, label: fallback(l.field.label), hint: 'С переводами', group: LIBRARY }));

/**
 * Field picker over the whole page (blurred backdrop): every type and ready-made field is
 * visible at once, no scrolling. Type to filter, arrows move, Enter adds, Esc closes.
 */
export function AddFieldDialog({
  open, stepName, onPickType, onPickLibrary, onClose,
}: {
  open: boolean;
  stepName?: string;
  onPickType: (type: FieldType) => void;
  onPickLibrary: (item: LibraryField) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const grid = useRef<HTMLDivElement>(null);
  const ready = useReadyFields();
  const items = useMemo(() => [...typeItems(0, 3), ...readyItems(ready), ...typeItems(3)], [ready]);

  useEffect(() => { if (open) { setQ(''); setActive(0); } }, [open]);
  useEffect(() => setActive(0), [q]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? items.filter((i) => `${i.label} ${i.hint} ${i.group}`.toLowerCase().includes(s)) : items;
  }, [q, items]);
  const groups = useMemo(() => [...new Set(shown.map((i) => i.group))], [shown]);

  useEffect(() => {
    grid.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;

  const pick = (i: Item | undefined) => {
    if (!i) return;
    if (i.kind === 'type') onPickType(i.type);
    else onPickLibrary(i.item);
  };
  const move = (d: number) => setActive((a) => Math.min(Math.max(a + d, 0), shown.length - 1));

  return createPortal(
    <div
      className="fixed inset-0 z-50 grid place-items-center p-10"
      onKeyDown={(e) => {
        if (e.key === 'Escape') { e.preventDefault(); onClose(); }
        if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
        if (e.key === 'ArrowDown') { e.preventDefault(); move(COLS); }
        if (e.key === 'ArrowUp') { e.preventDefault(); move(-COLS); }
        if (e.key === 'Enter') { e.preventDefault(); pick(shown[active]); }
      }}
    >
      <div className="fixed inset-0 bg-[rgb(241_241_242/55%)] backdrop-blur-[14px] animate-[fade_.2s_var(--ease)]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Добавить поле"
        className="relative flex max-h-full w-full max-w-[920px] flex-col rounded-24 bg-panel shadow-[0_0_0_1px_var(--line-in),0_24px_48px_rgb(0_0_0/10%)] animate-[pop_.2s_var(--ease)]"
      >
        <div className="flex items-start gap-4 px-6 pb-4 pt-5">
          <div className="min-w-0 flex-1">
            <h2 className="text-20 font-medium text-ink">Добавить поле</h2>
            {stepName && <p className="truncate pt-0.5 text-13 text-ink-3">в шаг «{stepName}»</p>}
          </div>
          <button type="button" aria-label="Закрыть" onClick={onClose} className="grid size-8 place-items-center rounded-10 text-ink-3 hover:bg-hover hover:text-ink">
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="px-6">
          <div className="relative">
            <Icon name="search" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Найти: дата, телефон, файл…"
              aria-label="Найти поле"
              className="h-10 w-full rounded-10 bg-field-on-panel pl-10 pr-3 text-13 text-ink outline-none placeholder:text-ink-3 focus:bg-panel focus:ring-2 focus:ring-focus"
            />
          </div>
        </div>

        <div ref={grid} className="flex min-h-0 flex-col gap-5 overflow-y-auto overscroll-contain px-6 pb-6 pt-5">
          {groups.map((g) => (
            <section key={g} aria-label={g} className="flex flex-col gap-2">
              <h3 className="flex items-center gap-1.5 text-12 text-ink-3">
                {g === LIBRARY && <Icon name="star8" size={12} />}
                {g}
              </h3>
              <div className="grid grid-cols-4 gap-1.5">
                {shown.map((i, n) => (i.group !== g ? null : (
                  <button
                    key={`${i.kind}:${i.id}`}
                    type="button"
                    data-i={n}
                    onMouseMove={() => setActive(n)}
                    onClick={() => pick(i)}
                    className={cn(
                      'flex min-w-0 items-center gap-3 rounded-14 p-2.5 text-left transition-colors duration-150',
                      n === active ? 'bg-field-on-panel' : 'hover:bg-field-on-panel',
                    )}
                  >
                    <span className={cn(
                      'grid size-9 shrink-0 place-items-center rounded-10 transition-colors duration-150',
                      n === active ? 'bg-panel text-blue-ink shadow-card' : 'bg-field-on-panel text-ink-2',
                    )}
                    >
                      <Icon name={i.icon} size={17} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-13 text-ink">{i.label}</span>
                      <span className="block truncate text-12 text-ink-3">{i.hint}</span>
                    </span>
                  </button>
                )))}
              </div>
            </section>
          ))}
          {!shown.length && <p className="py-10 text-center text-13 text-ink-3">Ничего не найдено по «{q}»</p>}
        </div>
      </div>
    </div>,
    document.body,
  );
}

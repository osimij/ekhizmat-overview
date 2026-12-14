import { useState } from 'react';
import { Icon } from '@/components';
import { cn } from '@/lib/cn';
import type { Locale } from '@/mocks/builder/types';
import type { Dnd } from './Canvas';
import { type FbDraft, fallback, missingIn, stepTypeOf, tx } from './model';
import type { FormDraftApi } from './useFormDraft';

/**
 * Steps of the form, in order, across the top. Click opens a step; drag a step to reorder;
 * drop a field on a step to move it there. "Шаг" adds a step of any type.
 */
export function StepsBar({
  draft, api, lang, active, onOpen, onAdd, readOnly, dnd,
}: {
  draft: FbDraft;
  api: FormDraftApi;
  lang: Locale;
  active: string;
  onOpen: (key: string) => void;
  onAdd: () => void;
  readOnly: boolean;
  dnd: Dnd;
}) {
  // Step being dragged, and the gap it would land in (0…steps.length).
  const [moving, setMoving] = useState<string | null>(null);
  const [gap, setGap] = useState<number | null>(null);
  const missing = new Set(missingIn(draft, lang).map((m) => m.stepKey));
  const activeIndex = draft.steps.findIndex((s) => s.key === active);

  return (
    <nav aria-label="Шаги формы" className="flex min-w-0 items-start gap-2 pb-0.5 pt-1">
      {/* Fixed 56px tall (labels always reserve two lines), so the form card below starts on the
          same line on every form and lines up with the section tiles. */}
      <ol className="flex min-w-0 flex-1 gap-1.5">
        {draft.steps.map((s, i) => {
          const type = stepTypeOf(s.type);
          const on = s.key === active;
          const title = tx(s.title, lang) || fallback(s.title) || 'Без названия';
          const fieldTarget = !!dnd.drag && s.type === 'form' && dnd.dropAt?.stepKey === s.key && s.key !== active;
          return (
            // Width follows the name (flex-auto), so a long name takes room from short ones instead of
            // wrapping; only when all of them don't fit does a name break onto its second line.
            <li key={s.key} className="relative min-w-0 flex-auto">
              {moving && gap === i && <span className="absolute -left-1 -top-1 bottom-0 z-10 w-0.5 rounded-pill bg-focus" />}
              {moving && gap === i + 1 && i === draft.steps.length - 1 && <span className="absolute -right-1 -top-1 bottom-0 z-10 w-0.5 rounded-pill bg-focus" />}
              {/* A step reads as a segment of the citizen's progress line with its name under it — not a button. */}
              <a
                href={`#${s.key}`}
                draggable={!readOnly}
                aria-current={on ? 'step' : undefined}
                title={`${i + 1}. ${title} · ${type.label}`}
                onClick={(e) => { e.preventDefault(); onOpen(s.key); }}
                onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', s.key); setMoving(s.key); }}
                onDragEnd={() => { setMoving(null); setGap(null); }}
                onDragOver={(e) => {
                  if (moving) {
                    e.preventDefault();
                    const r = e.currentTarget.getBoundingClientRect();
                    setGap(e.clientX < r.left + r.width / 2 ? i : i + 1);
                  } else if (dnd.drag && s.type === 'form') {
                    // A field (or a palette item) over another step: drop moves / adds it there.
                    e.preventDefault();
                    dnd.over({ stepKey: s.key, index: s.fields.length });
                  }
                }}
                onDragLeave={() => { if (fieldTarget) dnd.over(null); }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (moving && gap !== null) api.reorderStep(moving, gap);
                  else if (dnd.drag) dnd.drop();
                  setMoving(null);
                  setGap(null);
                }}
                className={cn(
                  'group/step flex flex-col gap-1.5 outline-none',
                  moving === s.key && 'opacity-40',
                  !readOnly && 'cursor-grab active:cursor-grabbing',
                )}
              >
                {/* Steps before the open one read as passed (light blue), like the citizen's progress line. */}
                <span className={cn(
                  'h-1 rounded-pill transition-colors',
                  on ? 'bg-blue' : fieldTarget ? 'bg-blue/50' : i < activeIndex ? 'bg-blue/25 group-hover/step:bg-blue/40' : 'bg-[rgb(27_29_32/10%)] group-hover/step:bg-[rgb(27_29_32/22%)]',
                )}
                />
                {/* Up to two lines, balanced, instead of cutting long names to «Место и дата рег…». */}
                <span className={cn(
                  'flex min-h-10 min-w-0 items-start gap-1.5 pr-2 text-13 transition-colors group-focus-visible/step:underline',
                  on ? 'text-ink' : fieldTarget ? 'text-blue-ink' : 'text-ink-3 group-hover/step:text-ink',
                )}
                >
                  <span className={cn('shrink-0 tabular-nums', on ? 'text-blue-ink' : 'text-ink-faint')}>{i + 1}</span>
                  {s.type !== 'form' && <Icon name={type.icon} size={14} className={cn('mt-0.5 shrink-0', on && 'text-blue-ink')} />}
                  <span className={cn('line-clamp-2 min-w-0 break-words [text-wrap:balance]', on && 'font-medium')}>{title}</span>
                  {missing.has(s.key) && <span title="Нет перевода" className="mt-[7px] size-1.5 shrink-0 rounded-full bg-amber-solid" />}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
      {!readOnly && (
        <button
          type="button"
          onClick={onAdd}
          aria-label="Добавить шаг"
          title="Добавить шаг"
          className="-mt-1.5 grid size-7 shrink-0 place-items-center rounded-full text-blue-ink transition-colors hover:bg-blue-tint"
        >
          <Icon name="plus" size={16} />
        </button>
      )}
    </nav>
  );
}

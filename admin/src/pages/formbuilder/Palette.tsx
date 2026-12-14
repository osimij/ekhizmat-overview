import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { DragDropVerticalIcon } from '@hugeicons/core-free-icons';
import { Icon, SegmentedControl } from '@/components';
import { cn } from '@/lib/cn';
import type { FieldType, Locale } from '@/mocks/builder/types';
import type { DragItem, Dnd } from './Canvas';
import { type LibraryField, fallback, kindGroups, kindOf, libraryMissing, tx } from './model';
import { useReadyFields } from './readyFields';

/**
 * Left panel: everything that can go on the form. Drag an item onto the step, or click it to
 * add after the selected field. «Готовые поля» are saved once with all three languages.
 */
export function Palette({
  lang, disabled, dnd, onPickType, onPickReady,
}: {
  lang: Locale;
  /** Why fields can't be added right now (read-only form, non-form step). */
  disabled?: string;
  dnd: Dnd;
  onPickType: (type: FieldType) => void;
  onPickReady: (item: LibraryField) => void;
}) {
  const [tab, setTab] = useState<'types' | 'ready'>('types');
  const [q, setQ] = useState('');
  const ready = useReadyFields();
  const s = q.trim().toLowerCase();

  const groups = useMemo(() => kindGroups
    .map((g) => ({ ...g, kinds: g.kinds.filter((k) => !s || `${k.label} ${k.hint}`.toLowerCase().includes(s)) }))
    .filter((g) => g.kinds.length), [s]);
  const readyShown = useMemo(() => ready.filter((r) => !s
    || `${r.field.label.ru} ${r.field.label.tj} ${r.field.label.en} ${r.field.key}`.toLowerCase().includes(s)), [ready, s]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-18 bg-panel shadow-card">
      <div className="flex flex-col gap-3 px-4 pb-3 pt-4">
        <div>
          <p className="text-14 font-medium text-ink">Элементы</p>
          <p className="pt-0.5 text-12 text-ink-3">Перетащите на форму или нажмите</p>
        </div>
        <SegmentedControl
          label="Что добавить"
          className="w-full [&>button]:flex-1"
          value={tab}
          onChange={setTab}
          options={[{ value: 'types', label: 'Типы полей' }, { value: 'ready', label: `Готовые · ${ready.length}` }]}
        />
        <div className="relative">
          <Icon name="search" size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tab === 'types' ? 'Найти тип поля' : 'Найти готовое поле'}
            aria-label="Найти поле"
            className="h-8 w-full rounded-10 bg-field-on-panel pl-9 pr-3 text-13 text-ink outline-none placeholder:text-ink-3 focus:bg-panel focus:ring-2 focus:ring-focus"
          />
        </div>
        {disabled && <p className="rounded-10 bg-field-on-panel px-3 py-2 text-12 text-ink-2">{disabled}</p>}
      </div>

      <div className={cn('min-h-0 flex-1 overflow-y-auto border-t border-line-in px-3 pb-4', disabled && 'pointer-events-none opacity-40')}>
        {tab === 'types' ? (
          <>
            {groups.map((g) => (
              <section key={g.id} aria-label={g.label} className="flex flex-col gap-1.5 pt-4">
                <h3 className="px-1 text-12 text-ink-3">{g.label}</h3>
                {g.kinds.map((k) => (
                  <Item
                    key={k.type}
                    icon={<Icon name={k.icon} size={16} className="shrink-0" />}
                    label={k.label}
                    item={{ kind: 'type', type: k.type }}
                    dnd={dnd}
                    onClick={() => onPickType(k.type)}
                  />
                ))}
              </section>
            ))}
            {!groups.length && <p className="px-1 py-6 text-13 text-ink-3">Ничего не найдено</p>}
          </>
        ) : (
          <div className="flex flex-col gap-1.5 pt-4">
            {readyShown.map((r) => {
              const miss = libraryMissing(r);
              return (
                <Item
                  key={r.id}
                  icon={<Icon name={kindOf(r.field.type).icon} size={16} className="shrink-0" />}
                  label={tx(r.field.label, lang) || fallback(r.field.label)}
                  sub={miss.length ? `${kindOf(r.field.type).label} · нет ${miss.map((m) => m.toUpperCase()).join(', ')}` : `${kindOf(r.field.type).label} · TJ RU EN`}
                  item={{ kind: 'ready', id: r.id }}
                  dnd={dnd}
                  onClick={() => onPickReady(r)}
                />
              );
            })}
            {!readyShown.length && (
              <p className="px-1 py-6 text-13 text-ink-3">
                {s ? 'Ничего не найдено' : 'Пока пусто. Сохраните поле из формы — «В готовые поля» в его настройках.'}
              </p>
            )}
          </div>
        )}
      </div>

      {tab === 'ready' && (
        <Link to="/forms/library" className="flex h-11 shrink-0 items-center gap-2 border-t border-line-in px-4 text-13 text-blue-ink hover:bg-hover">
          <span className="flex-1">Все готовые поля</span>
          <Icon name="arrow-ur" size={14} />
        </Link>
      )}
    </div>
  );
}

/** A tile you can pick up: grey surface, grip always visible, lifts on hover. */
function Item({
  icon, label, sub, item, dnd, onClick,
}: { icon: ReactNode; label: string; sub?: string; item: DragItem; dnd: Dnd; onClick: () => void }) {
  return (
    <button
      type="button"
      draggable
      onDragStart={(e) => { e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', label); dnd.start(item); }}
      onDragEnd={dnd.end}
      onClick={onClick}
      title="Перетащите на форму или нажмите, чтобы добавить"
      className={cn(
        // Raised chips: things you pick up and drag. Grey wells are for typing into.
        'group/item flex w-full cursor-grab items-center gap-2.5 rounded-10 bg-panel px-3 text-left text-13 text-ink shadow-raised transition-[background-color,box-shadow] duration-150',
        'hover:shadow-[0_0_0_1px_rgb(0_0_0/10%),0_2px_6px_rgb(0_0_0/8%)] active:cursor-grabbing active:bg-field-on-panel',
        sub ? 'min-h-12 py-2' : 'h-9',
      )}
    >
      <span className="text-ink-2 group-hover/item:text-blue-ink">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate">{label}</span>
        {sub && <span className="block truncate text-12 text-ink-3">{sub}</span>}
      </span>
      <Icon icon={DragDropVerticalIcon} size={15} className="shrink-0 text-ink-3 group-hover/item:text-ink" />
    </button>
  );
}

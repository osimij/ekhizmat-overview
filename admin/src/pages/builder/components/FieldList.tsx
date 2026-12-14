import { useState, type ReactNode } from 'react';
import { Icon, Textarea } from '@/components';
import { cn } from '@/lib/cn';
import { choiceTypes, fieldTypeDef, fieldTypes, metaLessTypes, placeholderTypes } from '@/mocks/builder/fieldTypes';
import type { BuilderField, FieldType, FormStep, Locale, LocalizedText } from '@/mocks/builder/types';
import { Toggle, controlClass } from './primitives';

const locales: { id: Locale; label: string }[] = [
  { id: 'tj', label: 'TJ' },
  { id: 'ru', label: 'RU' },
  { id: 'en', label: 'EN' },
];

function optionsCount(n: number) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} вариант`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} варианта`;
  return `${n} вариантов`;
}

/**
 * Figma 112:190 / 113:1238 "FieldEditorList": grip · type tile · label + meta (type pill,
 * required, options count) · up / down / delete. Clicking a row expands its settings
 * (web-dev ServiceFormSchemaEditor FieldEditorList).
 */
export function FieldList({
  fields, openIds, readOnly, steps, onToggle, onUpdate, onDelete, onMove, onReorder,
}: {
  fields: BuilderField[];
  openIds: Set<string>;
  readOnly: boolean;
  steps?: FormStep[];
  onToggle: (id: string) => void;
  onUpdate: (id: string, next: BuilderField, coalesce?: string) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, dir: 'up' | 'down') => void;
  onReorder: (id: string, targetId: string, position: 'before' | 'after') => void;
}) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [drop, setDrop] = useState<{ id: string; position: 'before' | 'after' } | null>(null);

  if (fields.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-18 bg-panel px-6 py-10 text-center">
        <Icon name="edit" size={22} className="text-ink-3" />
        <p className="text-13 text-ink-3">
          Новых полей пока нет.
          <br />
          Добавьте поле из палитры или оставьте этот шаг пустым.
        </p>
      </div>
    );
  }

  return (
    <div aria-label="Поля формы" className="overflow-hidden rounded-18 bg-panel">
      {fields.map((field, index) => {
        const def = fieldTypeDef(field.type);
        const open = openIds.has(field.id);
        const showMeta = !metaLessTypes.includes(field.type);
        const dropHere = drop?.id === field.id ? drop.position : null;
        return (
          <div
            key={field.id}
            className={cn(
              'relative',
              index > 0 && 'border-t border-line-in',
              dragId === field.id && 'opacity-50',
              dropHere === 'before' && 'shadow-[inset_0_2px_0_var(--blue)]',
              dropHere === 'after' && 'shadow-[inset_0_-2px_0_var(--blue)]',
            )}
          >
            <div
              className="flex h-14 items-center gap-1 pr-3"
              onDragOver={(e) => {
                if (!dragId || dragId === field.id) return;
                e.preventDefault();
                const rect = e.currentTarget.getBoundingClientRect();
                setDrop({ id: field.id, position: e.clientY < rect.top + rect.height / 2 ? 'before' : 'after' });
              }}
              onDragLeave={() => drop?.id === field.id && setDrop(null)}
              onDrop={(e) => {
                e.preventDefault();
                if (dragId && drop) onReorder(dragId, drop.id, drop.position);
                setDragId(null);
                setDrop(null);
              }}
            >
              <span
                aria-hidden
                draggable={!readOnly}
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', field.id);
                  setDragId(field.id);
                }}
                onDragEnd={() => { setDragId(null); setDrop(null); }}
                className={cn('grid h-full w-6 shrink-0 place-items-center', !readOnly && 'cursor-grab')}
              >
                <span className="size-[2.3px] rounded-full bg-ink-3" />
              </span>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => onToggle(field.id)}
                className="grid min-w-0 flex-1 grid-cols-[32px_minmax(0,1fr)] items-center gap-3 rounded-14 px-4 py-2 text-left"
              >
                <span className={cn('grid size-8 place-items-center rounded-10', open ? 'bg-blue-tint text-blue-ink' : 'bg-field text-ink-2')}>
                  <Icon name={def.icon} size={17} />
                </span>
                <span className="flex min-w-0 flex-col">
                  <b className="truncate text-14 font-medium text-ink">
                    {field.type === 'divider' ? 'Разделитель' : field.label.ru || field.label.tj || 'Без названия'}
                  </b>
                  <span className="flex h-[18px] items-center gap-1.5 overflow-hidden text-12">
                    <span
                      className={cn(
                        'shrink-0 rounded-pill px-[7px] py-px',
                        field.type === 'source' ? 'bg-field text-green' : 'bg-field text-ink-2',
                      )}
                    >
                      {def.label}
                    </span>
                    {showMeta && (
                      <span className={field.required ? 'text-ink-2' : 'text-ink-3'}>
                        {field.required ? 'обязательно' : 'необязательно'}
                      </span>
                    )}
                    {showMeta && field.options.length > 0 && (
                      <span className="text-ink-3">· {optionsCount(field.options.length)}</span>
                    )}
                  </span>
                </span>
              </button>
              {!readOnly && (
                <span className="flex shrink-0 items-center gap-1">
                  <RowAction label="Переместить вверх" disabled={index === 0} onClick={() => onMove(field.id, 'up')}>
                    <Icon name="chev-u" size={17} />
                  </RowAction>
                  <RowAction label="Переместить вниз" disabled={index === fields.length - 1} onClick={() => onMove(field.id, 'down')}>
                    <Icon name="chev-d" size={17} />
                  </RowAction>
                  <RowAction label="Удалить" onClick={() => onDelete(field.id)}>
                    <Icon name="trash" size={17} />
                  </RowAction>
                </span>
              )}
            </div>
            {open && (
              <FieldSettings field={field} readOnly={readOnly} steps={steps} onChange={(next, key) => onUpdate(field.id, next, key)} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function RowAction({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-8 place-items-center rounded-10 text-ink-2 transition-colors hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}

/** Expanded field body: localized label, machine key, placeholder, options, help, required. */
function FieldSettings({
  field, readOnly, steps, onChange,
}: { field: BuilderField; readOnly: boolean; steps?: FormStep[]; onChange: (next: BuilderField, coalesce: string) => void }) {
  const setText = (prop: 'label' | 'placeholder' | 'help', loc: Locale, value: string) =>
    onChange({ ...field, [prop]: { ...field[prop], [loc]: value } as LocalizedText }, `${field.id}:${prop}:${loc}`);
  const keyValid = /^[A-Za-z][A-Za-z0-9_-]*$/.test(field.key);
  const isStatic = field.type === 'divider';

  return (
    <div className="flex flex-col gap-4 border-t border-line-in bg-panel px-4 pb-4 pt-4 pl-[52px]">
      {!isStatic && (
        <Localized
          label="Название поля для гражданина"
          required
          value={field.label}
          readOnly={readOnly}
          invalid={!field.label.ru.trim() && !field.label.tj.trim()}
          onChange={(loc, v) => setText('label', loc, v)}
        />
      )}

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col">
          <span className="pb-1.5 text-13 font-medium text-ink">Тип поля</span>
          <span className="relative">
            <select
              value={field.type}
              disabled={readOnly}
              onChange={(e) => onChange({ ...field, type: e.target.value as FieldType }, `${field.id}:type`)}
              className={cn(controlClass, 'h-9 appearance-none pr-10')}
            >
              {fieldTypes.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
            </select>
            <Icon name="chev-d" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
          </span>
        </label>
        <label className="flex flex-col">
          <span className="pb-1.5 text-13 font-medium text-ink">Машинный ключ</span>
          <input
            value={field.key}
            readOnly={readOnly}
            spellCheck={false}
            aria-invalid={!keyValid}
            onChange={(e) => onChange({ ...field, key: e.target.value }, `${field.id}:key`)}
            className={cn(controlClass, 'h-9', !keyValid && 'ring-2 ring-red')}
          />
        </label>
      </div>
      <p className={cn('-mt-2 text-12', keyValid ? 'text-ink-3' : 'text-red-ink')}>
        {keyValid
          ? 'Стабильный ключ, используемый процессом и данными отправленного заявления.'
          : 'Используйте уникальный ключ, начинающийся с буквы; разрешены буквы, цифры, подчёркивания и дефисы.'}
      </p>

      {steps && steps.length > 1 && (
        <label className="flex flex-col">
          <span className="pb-1.5 text-13 font-medium text-ink">Шаг формы</span>
          <span className="relative">
            <select
              value={field.step ?? steps[0].key}
              disabled={readOnly}
              onChange={(e) => onChange({ ...field, step: e.target.value }, `${field.id}:step`)}
              className={cn(controlClass, 'h-9 appearance-none pr-10')}
            >
              {steps.map((s, i) => <option key={s.key} value={s.key}>{`Шаг ${i + 1} · ${s.title.ru}`}</option>)}
            </select>
            <Icon name="chev-d" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
          </span>
        </label>
      )}

      {placeholderTypes.includes(field.type) && (
        <Localized label="Подсказка внутри поля" note="необязательно" value={field.placeholder} readOnly={readOnly} onChange={(loc, v) => setText('placeholder', loc, v)} />
      )}

      {choiceTypes.includes(field.type) && (
        <fieldset className="flex flex-col">
          <legend className="pb-1.5 text-13 font-medium text-ink">Варианты — по одному в каждой строке</legend>
          <div className="grid grid-cols-3 gap-3">
            {locales.map((l) => (
              <label key={l.id} className="flex flex-col gap-1.5">
                <span className="text-12 text-ink-3">{l.label}</span>
                <Textarea
                  rows={4}
                  readOnly={readOnly}
                  value={field.options.map((o) => o.label[l.id]).join('\n')}
                  onChange={(e) => {
                    const lines = e.target.value.split('\n');
                    const options = lines.map((line, i) => {
                      const prev = field.options[i];
                      return {
                        value: prev?.value ?? `option-${i + 1}`,
                        label: { ...(prev?.label ?? { tj: '', ru: '', en: '' }), [l.id]: line },
                      };
                    });
                    onChange({ ...field, options }, `${field.id}:options:${l.id}`);
                  }}
                  className="min-h-[112px] read-only:text-ink-3"
                />
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {field.type === 'source' && (
        <label className="flex flex-col">
          <span className="pb-1.5 text-13 font-medium text-ink">Источник данных</span>
          <input
            value={field.source ?? ''}
            readOnly={readOnly}
            placeholder="из реестра..."
            onChange={(e) => onChange({ ...field, source: e.target.value }, `${field.id}:source`)}
            className={cn(controlClass, 'h-9')}
          />
        </label>
      )}

      {!metaLessTypes.includes(field.type) && (
        <Localized label="Поясняющий текст" note="необязательно" value={field.help} readOnly={readOnly} onChange={(loc, v) => setText('help', loc, v)} />
      )}

      {!metaLessTypes.includes(field.type) && (
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-14 font-medium text-ink">Обязательное поле</p>
            <p className="text-13 text-ink-3">гражданин должен его заполнить</p>
          </div>
          <Toggle
            label="Обязательное поле"
            checked={field.required}
            disabled={readOnly}
            onChange={(next) => onChange({ ...field, required: next }, `${field.id}:required`)}
          />
        </div>
      )}
    </div>
  );
}

function Localized({
  label, note, required, value, readOnly, invalid, onChange,
}: {
  label: string;
  note?: string;
  required?: boolean;
  value: LocalizedText;
  readOnly: boolean;
  invalid?: boolean;
  onChange: (loc: Locale, v: string) => void;
}) {
  return (
    <fieldset className="flex flex-col">
      <legend className="pb-1.5 text-13 font-medium text-ink">
        {label}
        {required && <span className="text-red"> *</span>}
        {note && <span className="text-ink-3"> · {note}</span>}
      </legend>
      <div className="grid grid-cols-3 gap-3">
        {locales.map((l) => (
          <label key={l.id} className="flex flex-col gap-1.5">
            <span className="text-12 text-ink-3">{l.label}</span>
            <input
              value={value[l.id]}
              readOnly={readOnly}
              spellCheck={false}
              onChange={(e) => onChange(l.id, e.target.value)}
              className={cn(controlClass, 'h-9', invalid && l.id !== 'en' && 'ring-2 ring-red')}
            />
          </label>
        ))}
      </div>
      {invalid && <p className="pt-2 text-12 text-red-ink">Введите название поля.</p>}
    </fieldset>
  );
}

import { useState, type DragEvent } from 'react';
import { DragDropVerticalIcon, Copy01Icon } from '@hugeicons/core-free-icons';
import { Icon } from '@/components';
import { cn } from '@/lib/cn';
import logo from '@/assets/logo.png';
import type { FieldType, Locale } from '@/mocks/builder/types';
import { CitizenField } from './CitizenField';
import { type FbDraft, type FbField, type FbStep, fallback, fullOnlyTypes, keyProblem, labelPatch, prefillBlocks, stepTypeOf, tx } from './model';
import { EditableText } from './parts';
import { StepBody } from './StepBody';
import type { FormDraftApi, Where } from './useFormDraft';

export type Sel = { kind: 'field'; id: string } | { kind: 'step'; key: string } | { kind: 'prefill' } | null;
/** What is being dragged: a field already on the form, a field type, or a ready field. */
export type DragItem = { kind: 'field'; id: string } | { kind: 'type'; type: FieldType } | { kind: 'ready'; id: string };
export type Dnd = {
  drag: DragItem | null;
  dropAt: Where | null;
  start: (item: DragItem) => void;
  over: (at: Where | null) => void;
  /** Drop at `dropAt`: move the field, or add the new one there. */
  drop: () => void;
  end: () => void;
};

type CanvasProps = {
  draft: FbDraft;
  step: FbStep;
  api: FormDraftApi;
  lang: Locale;
  sel: Sel;
  setSel: (s: Sel) => void;
  readOnly: boolean;
  onAdd: () => void;
  onDelete: (id: string) => void;
  dnd: Dnd;
};

export const isHalf = (f: FbField) => f.width === 'half' && !fullOnlyTypes.includes(f.type);

/**
 * One step of the citizen's form, as the editing surface: click to select, type on it,
 * drop fields from the palette, drag to move. Half-width fields share a row.
 */
export function Canvas(props: CanvasProps) {
  const { draft, step, api, lang, sel, setSel, readOnly, dnd } = props;
  const index = draft.steps.findIndex((s) => s.key === step.key);
  const type = stepTypeOf(step.type);
  const isForm = step.type === 'form';
  const atEnd = !!dnd.drag && dnd.dropAt?.stepKey === step.key && dnd.dropAt.index === step.fields.length;

  return (
    <div className="mx-auto w-full max-w-[720px] pb-10" onClick={() => setSel(null)}>
      <section
        id={`fb-step-${step.key}`}
        onDragOver={(e) => {
          if (!dnd.drag || !isForm || readOnly) return;
          e.preventDefault();
          dnd.over({ stepKey: step.key, index: step.fields.length });
        }}
        onDrop={(e) => { if (dnd.drag) { e.preventDefault(); dnd.drop(); } }}
        className="rounded-24 bg-panel px-8 pb-8 pt-7 shadow-card"
      >
        <div className="flex items-center gap-2">
          <img src={logo} alt="" className="size-6 object-contain" />
          <span className="text-14 font-medium text-ink">eKhizmat</span>
        </div>
        <h1 className="pt-3 text-24 font-medium text-ink" onClick={(e) => e.stopPropagation()}>
          <EditableText
            title
            label="Название формы"
            value={tx(draft.names, lang)}
            placeholder={fallback(draft.names) || 'Название формы'}
            readOnly={readOnly}
            multiline
            onChange={(v) => api.setNames({ ...draft.names, [lang]: v })}
          />
        </h1>
        {index === 0 && <Prefill draft={draft} lang={lang} selected={sel?.kind === 'prefill'} onSelect={() => setSel({ kind: 'prefill' })} />}

        {/* Step heading: citizen's progress bar, then the title (click → step settings). */}
        <div
          className="mt-5 pb-3"
          onClick={(e) => { e.stopPropagation(); setSel({ kind: 'step', key: step.key }); }}
        >
          <p className="flex items-center gap-1.5 pb-0.5 text-12 text-ink-3">
            {draft.steps.length > 1 && <span>Шаг {index + 1} из {draft.steps.length}</span>}
            {!isForm && <><span aria-hidden>·</span><Icon name={type.icon} size={13} />{type.label}</>}
          </p>
          <h2 className="text-20 font-medium text-ink">
            <EditableText
              title
              label={`Название шага ${index + 1}`}
              value={tx(step.title, lang)}
              placeholder={fallback(step.title) || 'Название шага'}
              readOnly={readOnly}
              onChange={(v) => api.renameStep(step.key, { ...step.title, [lang]: v })}
            />
          </h2>
        </div>

        {isForm ? (
          <>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1 pt-1">
              {step.fields.map((f, i) => <FieldBlock key={f.id} {...props} field={f} where={{ stepKey: step.key, index: i }} />)}
            </div>

            {readOnly ? (
              !step.fields.length && <p className="py-3 text-13 text-ink-3">На этом шаге нет полей</p>
            ) : (
              <div className="pt-3" onClick={(e) => e.stopPropagation()}>
                {atEnd && step.fields.length > 0 && <div className="mb-3 h-0.5 rounded-pill bg-focus" />}
                {!step.fields.length ? (
                  <button
                    type="button"
                    onClick={props.onAdd}
                    className={cn(
                      'flex w-full flex-col items-center gap-1 rounded-18 border border-dashed px-6 py-8 text-center transition-colors',
                      atEnd ? 'border-focus bg-blue-tint' : 'border-control-line hover:bg-hover',
                    )}
                  >
                    <Icon name="plus" size={18} className="text-blue-ink" />
                    <span className="text-13 font-medium text-ink">Перетащите поле слева или нажмите, чтобы выбрать</span>
                    <span className="text-12 text-ink-3">Готовые поля уже переведены на три языка</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={props.onAdd}
                    className="-ml-3 flex h-8 items-center gap-1.5 rounded-10 px-3 text-13 font-medium text-blue-ink transition-colors hover:bg-blue-tint"
                  >
                    <Icon name="plus" size={16} />
                    Добавить поле
                  </button>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="pt-2" onClick={(e) => { e.stopPropagation(); setSel({ kind: 'step', key: step.key }); }}>
            <StepBody step={step} draft={draft} lang={lang} />
            {!readOnly && <p className="pt-5 text-12 text-ink-3">Этот шаг собирается из настроек справа — поля в него не добавляются.</p>}
          </div>
        )}
      </section>
    </div>
  );
}

function Prefill({ draft, lang, selected, onSelect }: { draft: FbDraft; lang: Locale; selected: boolean; onSelect: () => void }) {
  const on = prefillBlocks.filter((b) => draft.prefill.includes(b.id));
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onSelect(); }}
      className={cn(
        '-mx-3 mt-2 flex w-[calc(100%+24px)] flex-col rounded-14 px-3 py-2.5 text-left transition-colors',
        selected ? 'bg-blue-tint/50 ring-2 ring-focus' : 'hover:bg-hover',
      )}
    >
      <span className="flex items-center gap-2 text-13 font-medium text-ink">
        <Icon name="shield-check" size={16} className="text-green" />
        {lang === 'tj' ? 'Маълумот аз феҳристҳо' : lang === 'en' ? 'Data from registries' : 'Данные из реестров'}
      </span>
      <span className="pt-0.5 text-12 text-ink-3">
        {on.length ? 'Гражданин только проверяет их — вводить заново не нужно' : 'Не используются · нажмите, чтобы выбрать'}
      </span>
      {on.length > 0 && (
        <span className="flex flex-wrap gap-1.5 pt-2.5">
          {/* Not inputs and not buttons: a light dashed outline, no fill — "these come in on their own". */}
          {on.map((b) => <span key={b.id} className="inline-flex h-7 items-center rounded-10 border border-dashed border-[rgb(27_29_32/18%)] px-2.5 text-12 text-ink-2">{b.label}</span>)}
        </span>
      )}
    </button>
  );
}

function FieldBlock({ field, where, ...p }: CanvasProps & { field: FbField; where: Where }) {
  const { api, lang, sel, setSel, readOnly, onDelete, dnd, draft } = p;
  const selected = sel?.kind === 'field' && sel.id === field.id;
  const missing = field.type !== 'divider' && !tx(field.label, lang);
  const half = isHalf(field);
  const badKey = keyProblem(draft, field);
  const select = () => setSel({ kind: 'field', id: field.id });
  const dragging = dnd.drag?.kind === 'field' && dnd.drag.id === field.id;
  const here = !!dnd.drag && dnd.dropAt?.stepKey === where.stepKey;
  const before = here && dnd.dropAt!.index === where.index;
  const after = here && dnd.dropAt!.index === where.index + 1 && half;

  const cond = field.showIf && draft.steps.flatMap((s) => s.fields).find((f) => f.id === field.showIf!.fieldId);
  const condValue = cond?.options.find((o) => o.value === field.showIf!.value);

  const labelEditor = field.type === 'divider' ? undefined : (
    <EditableText
      label="Название поля"
      value={tx(field.label, lang)}
      placeholder={fallback(field.label) || 'Название поля'}
      readOnly={readOnly}
      multiline={field.type === 'static-text'}
      onFocus={select}
      onChange={(v) => api.updateField(field.id, labelPatch(field, lang, v), `label:${field.id}:${lang}`)}
    />
  );

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (!dnd.drag || readOnly) return;
    e.preventDefault();
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    // Half-width fields split left/right, full-width ones top/bottom.
    const first = half ? e.clientX < r.left + r.width / 2 : e.clientY < r.top + r.height / 2;
    dnd.over({ stepKey: where.stepKey, index: first ? where.index : where.index + 1 });
  };

  return (
    <div
      id={`fb-field-${field.id}`}
      onClick={(e) => { e.stopPropagation(); select(); }}
      onDragOver={onDragOver}
      className={cn(
        'group/field relative -mx-3 scroll-my-24 rounded-14 px-3 py-2.5 transition-[background-color,box-shadow,opacity] duration-150',
        half ? 'col-span-1' : 'col-span-2',
        // Outline only — a fill would blend with the grey inputs inside.
        selected ? 'shadow-[0_0_0_2px_var(--focus)]' : !readOnly && 'hover:shadow-[0_0_0_1px_var(--control-line)]',
        dragging && 'opacity-40',
      )}
    >
      {before && <span className={cn('absolute z-10 rounded-pill bg-focus', half ? '-left-0.5 inset-y-2 w-0.5' : 'inset-x-3 -top-1 h-0.5')} />}
      {after && <span className="absolute -right-0.5 inset-y-2 z-10 w-0.5 rounded-pill bg-focus" />}

      {cond && (
        <p className="flex items-center gap-1.5 pb-2 text-12 text-ink-3">
          <Icon name="filter" size={13} className="shrink-0" />
          <span className="truncate">Если «{tx(cond.label, lang) || fallback(cond.label)}» — {condValue ? tx(condValue.label, lang) || fallback(condValue.label) : '…'}</span>
        </p>
      )}

      <CitizenField field={field} lang={lang} label={labelEditor} />

      {(missing || badKey) && (
        <span className="absolute left-3 top-0 flex -translate-y-1/2 gap-1">
          {badKey && <span className="flex items-center gap-1 rounded-pill bg-field px-2 text-11 text-ink-2"><span aria-hidden className="size-1.5 rounded-full bg-red-solid" />{badKey.short}</span>}
          {missing && <span className="flex items-center gap-1 rounded-pill bg-field px-2 text-11 text-ink-2"><span aria-hidden className="size-1.5 rounded-full bg-amber-solid" />Нет перевода</span>}
        </span>
      )}

      {!readOnly && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={cn(
            'absolute -top-3.5 right-2 flex items-center gap-0.5 rounded-10 bg-panel p-0.5 shadow-[0_0_0_1px_var(--line),0_2px_6px_rgb(0_0_0/6%)] transition-opacity duration-150',
            selected ? 'opacity-100' : 'pointer-events-none opacity-0 group-hover/field:pointer-events-auto group-hover/field:opacity-100',
          )}
        >
          <span
            draggable
            role="button"
            tabIndex={-1}
            aria-label="Перетащить поле"
            title="Перетащить — в другое место или на шаг сверху"
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', field.id);
              const block = document.getElementById(`fb-field-${field.id}`);
              if (block) e.dataTransfer.setDragImage(block, 24, 24);
              dnd.start({ kind: 'field', id: field.id });
            }}
            onDragEnd={dnd.end}
            className="grid size-7 cursor-grab place-items-center rounded-10 text-ink-3 hover:bg-hover hover:text-ink active:cursor-grabbing"
          >
            <Icon icon={DragDropVerticalIcon} size={15} />
          </span>
          <button type="button" aria-label="Дублировать поле" title="Дублировать" onClick={() => { const id = api.duplicateField(field.id); setSel({ kind: 'field', id }); }} className="grid size-7 place-items-center rounded-10 text-ink-3 hover:bg-hover hover:text-ink">
            <Icon icon={Copy01Icon} size={15} />
          </button>
          <button type="button" aria-label="Удалить поле" title="Удалить" onClick={() => onDelete(field.id)} className="grid size-7 place-items-center rounded-10 text-ink-3 hover:bg-red-tint hover:text-red-ink">
            <Icon name="trash" size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

/* ───────────── Preview: the form exactly as the citizen walks it ───────────── */

export function PreviewForm({ draft, lang }: { draft: FbDraft; lang: Locale }) {
  const [index, setIndex] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  const steps = draft.steps;
  const step = steps[Math.min(index, steps.length - 1)];
  const visible = step.fields.filter((f) => !f.showIf || values[f.showIf.fieldId] === f.showIf.value);
  const t = { tj: ['Бозгашт', 'Идома', 'Фиристодан'], ru: ['Назад', 'Продолжить', 'Отправить заявление'], en: ['Back', 'Continue', 'Submit'] }[lang];
  const last = index >= steps.length - 1;

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col pb-10 pt-2">
      <section className="rounded-24 bg-panel px-8 pb-7 pt-7 shadow-card">
        <div className="flex items-center gap-2">
          <img src={logo} alt="" className="size-6 object-contain" />
          <span className="text-14 font-medium text-ink">eKhizmat</span>
        </div>
        <h1 className="pt-4 text-24 font-medium text-ink">{tx(draft.names, lang) || fallback(draft.names)}</h1>
        {steps.length > 1 && (
          <div className="flex gap-1 pt-5" aria-label={`Шаг ${index + 1} из ${steps.length}`}>
            {steps.map((s, i) => <span key={s.key} className={cn('h-1 flex-1 rounded-pill', i <= index ? 'bg-blue' : 'bg-field')} />)}
          </div>
        )}
        <h2 className="pt-5 text-16 font-medium text-ink">{tx(step.title, lang) || fallback(step.title)}</h2>
        {step.type === 'form' ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-5 pt-4">
            {visible.map((f) => (
              <div key={f.id} className={isHalf(f) ? 'col-span-1' : 'col-span-2'}>
                <CitizenField
                  field={f}
                  lang={lang}
                  interactive
                  value={values[f.id]}
                  onValue={(v) => setValues((x) => ({ ...x, [f.id]: v }))}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="pt-4"><StepBody step={step} draft={draft} lang={lang} interactive values={values} /></div>
        )}
        <div className="flex gap-2 pt-6">
          {index > 0 && (
            <button type="button" onClick={() => setIndex(index - 1)} className="h-9 flex-1 rounded-pill bg-panel shadow-raised hover:bg-field-on-panel text-13 font-medium text-ink">{t[0]}</button>
          )}
          <button type="button" onClick={() => !last && setIndex(index + 1)} className="h-9 flex-1 rounded-pill bg-blue text-13 font-medium text-white hover:bg-blue-hover">
            {last ? t[2] : t[1]}
          </button>
        </div>
      </section>
    </div>
  );
}

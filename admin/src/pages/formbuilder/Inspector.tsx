import { useState, type ReactNode } from 'react';
import { Button, Icon, Select, SegmentedControl, Switch } from '@/components';
import { cn } from '@/lib/cn';
import type { Locale, LocalizedText } from '@/mocks/builder/types';
import type { Sel } from './Canvas';
import {
  type FbDraft, type FbField, type FbStep, type StepConfig, choiceTypes, dictionaries, fallback, fullOnlyTypes, kindGroups, kindOf,
  cleanKey, keyProblem, labelPatch, locales, missingIn, placeholderTypes, prefillBlocks, staticTypes, stepTypeOf, stepTypes, tx,
} from './model';
import { saveFieldAsReady } from './readyFields';
import type { FormDraftApi } from './useFormDraft';

type Props = {
  draft: FbDraft;
  api: FormDraftApi;
  lang: Locale;
  setLang: (l: Locale) => void;
  sel: Sel;
  setSel: (s: Sel) => void;
  readOnly: boolean;
  onDelete: (id: string) => void;
  onToast: (m: string) => void;
};

/** Right panel: settings of whatever is selected — field, step, registry data, or the form itself. */
export function Inspector(p: Props) {
  const { sel, draft } = p;
  const field = sel?.kind === 'field' ? draft.steps.flatMap((s) => s.fields).find((f) => f.id === sel.id) : undefined;
  const step = sel?.kind === 'step' ? draft.steps.find((s) => s.key === sel.key) : undefined;

  return (
    <div className="flex flex-col rounded-18 bg-panel shadow-card">
      {field ? <FieldSettings key={field.id} {...p} field={field} />
        : step ? <StepSettings key={step.key} {...p} stepKey={step.key} />
          : sel?.kind === 'prefill' ? <PrefillSettings {...p} />
            : <FormSettings {...p} />}
    </div>
  );
}

function Head({ icon, title, sub, onClose }: { icon: ReactNode; title: string; sub?: string; onClose?: () => void }) {
  return (
    <div className="flex items-start gap-3 px-4 pb-3 pt-4">
      <span className="grid size-8 shrink-0 place-items-center rounded-10 bg-field-on-panel text-ink-2">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-14 font-medium text-ink">{title}</p>
        {sub && <p className="truncate text-12 text-ink-3">{sub}</p>}
      </div>
      {onClose && (
        <button type="button" aria-label="Закрыть настройки" onClick={onClose} className="grid size-7 place-items-center rounded-10 text-ink-3 hover:bg-hover hover:text-ink">
          <Icon name="x" size={15} />
        </button>
      )}
    </div>
  );
}

/**
 * One text in all three languages at once — TJ, RU, EN rows — so a field is translated in one go
 * instead of switching languages. The language shown on the form is marked; empty rows next to a
 * filled one say "нет перевода".
 */
function LangText({
  label, value, lang, onChange, readOnly, multiline, placeholder, hint, aside,
}: {
  label: string; value: LocalizedText; lang: Locale; onChange: (v: LocalizedText, edited: Locale) => void;
  readOnly?: boolean; multiline?: boolean; placeholder?: string; hint?: string; aside?: ReactNode;
}) {
  const any = !!fallback(value);
  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex items-center gap-2 text-12 text-ink-2">
        <span className="flex-1">{label}</span>
        {aside}
      </span>
      <div className="flex flex-col gap-1">
        {locales.map((l) => {
          const empty = !tx(value, l.id);
          const missing = empty && any;
          const props = {
            disabled: readOnly,
            value: value[l.id],
            'aria-label': `${label} · ${l.label}`,
            placeholder: missing ? 'нет перевода' : placeholder,
            onChange: (e: { target: { value: string } }) => onChange({ ...value, [l.id]: e.target.value }, l.id),
            className: cn(
              'min-w-0 flex-1 bg-transparent pr-3 text-13 text-ink outline-none disabled:text-ink-2',
              missing ? 'placeholder:text-amber' : 'placeholder:text-ink-faint',
              multiline ? 'resize-none py-2' : 'h-9',
            ),
          };
          return (
            <label
              key={l.id}
              className="flex items-start rounded-10 bg-field-on-panel transition-[background-color,box-shadow] focus-within:bg-panel focus-within:ring-2 focus-within:ring-focus"
            >
              <span
                title={l.id === lang ? 'Этот язык сейчас на форме' : l.name}
                className={cn('w-10 shrink-0 pl-3 text-11 leading-9', l.id === lang ? 'text-ink' : 'text-ink-3')}
              >
                {l.label}
              </span>
              {multiline ? <textarea rows={2} {...props} /> : <input {...props} />}
            </label>
          );
        })}
      </div>
      {hint && <span className="text-12 text-ink-3">{hint}</span>}
    </div>
  );
}

function Section({ title, children, aside }: { title?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-t border-line-in px-4 py-4">
      {title && (
        <div className="flex items-center justify-between">
          <p className="text-13 font-medium text-ink">{title}</p>
          {aside}
        </div>
      )}
      {children}
    </div>
  );
}

/* ───────────── Field ───────────── */

function FieldSettings({ field, ...p }: Props & { field: FbField }) {
  const { api, lang, readOnly, setSel, draft, onDelete, onToast } = p;
  const [tab, setTab] = useState<'props' | 'logic'>('props');
  const k = kindOf(field.type);
  const isStatic = staticTypes.includes(field.type);
  const set = (patch: Partial<FbField>, key?: string) => api.updateField(field.id, patch, key);
  const where = draft.steps.findIndex((s) => s.fields.some((f) => f.id === field.id));

  return (
    <>
      <Head
        icon={<Icon name={k.icon} size={16} />}
        title={k.label}
        sub={draft.steps.length > 1 ? `Шаг ${where + 1} · ${tx(draft.steps[where].title, lang) || fallback(draft.steps[where].title)}` : undefined}
        onClose={() => setSel(null)}
      />
      {!isStatic && <MachineKey field={field} {...p} />}
      {!isStatic && (
        <div className="px-4 pb-3">
          <SegmentedControl
            label="Раздел настроек"
            className="w-full [&>button]:flex-1"
            value={tab}
            onChange={setTab}
            options={[{ value: 'props', label: 'Свойства' }, { value: 'logic', label: field.showIf ? 'Логика · 1' : 'Логика' }]}
          />
        </div>
      )}

      {tab === 'props' || isStatic ? (
        <>
          <Section>
            {field.type !== 'divider' && (
              <LangText
                label={field.type === 'static-text' ? 'Текст' : field.type === 'consent' ? 'Текст согласия' : 'Вопрос'}
                multiline={field.type === 'static-text' || field.type === 'consent'}
                value={field.label}
                lang={lang}
                readOnly={readOnly}
                onChange={(label, l) => set(labelPatch(field, l, label[l]), `label:${field.id}:${l}`)}
              />
            )}
            {placeholderTypes.includes(field.type) && (
              <LangText label="Подсказка в поле" value={field.placeholder} lang={lang} readOnly={readOnly} placeholder="Например, Иванов" onChange={(placeholder, l) => set({ placeholder }, `ph:${field.id}:${l}`)} />
            )}
            {!isStatic && field.type !== 'consent' && (
              <LangText label="Пояснение под полем" value={field.help} lang={lang} readOnly={readOnly} placeholder="Необязательно" onChange={(help, l) => set({ help }, `help:${field.id}:${l}`)} />
            )}
            {field.type === 'divider' && <p className="text-13 text-ink-3">Разделитель добавляет отступ между блоками формы. Настроек нет.</p>}
          </Section>

          {!isStatic && (
            <Section>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-13 text-ink">Обязательное поле</p>
                  <p className="text-12 text-ink-3">Без него заявление не отправить</p>
                </div>
                <Switch checked={field.required} onChange={(required) => !readOnly && set({ required })} />
              </div>
              {!fullOnlyTypes.includes(field.type) && (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-13 text-ink">Ширина</p>
                  <SegmentedControl
                    label="Ширина поля"
                    value={field.width ?? 'full'}
                    onChange={(w) => !readOnly && set({ width: w === 'half' ? 'half' : undefined })}
                    options={[{ value: 'half', label: 'Половина' }, { value: 'full', label: 'Вся строка' }]}
                  />
                </div>
              )}
            </Section>
          )}

          {choiceTypes.includes(field.type) && <Options field={field} {...p} />}

          {!isStatic && (
            <Advanced field={field} {...p} />
          )}

          {!readOnly && (
            <div className="flex gap-2 border-t border-line-in px-4 py-4">
              <Button variant="secondary" size="sm" onClick={() => { const id = api.duplicateField(field.id); setSel({ kind: 'field', id }); }}>Дублировать</Button>
              {!isStatic && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const result = saveFieldAsReady(field);
                    const miss = locales.filter((l) => !tx(field.label, l.id)).map((l) => l.label);
                    onToast(`${result === 'created' ? 'Сохранено в готовые поля' : 'Готовое поле обновлено'}${miss.length ? ` · нет перевода: ${miss.join(', ')}` : ''}`);
                  }}
                >
                  В готовые поля
                </Button>
              )}
              <Button variant="danger-soft" size="sm" className="ml-auto" onClick={() => onDelete(field.id)}>Удалить</Button>
            </div>
          )}
        </>
      ) : (
        <Logic field={field} {...p} />
      )}
    </>
  );
}

function Options({ field, ...p }: Props & { field: FbField }) {
  const { api, lang, readOnly } = p;
  const fromDict = !!field.dictionary;
  const set = (patch: Partial<FbField>, key?: string) => api.updateField(field.id, patch, key);

  return (
    <Section title="Варианты ответа">
      <SegmentedControl
        label="Откуда варианты"
        className="w-full [&>button]:flex-1"
        value={fromDict ? 'dict' : 'manual'}
        onChange={(v) => !readOnly && set({ dictionary: v === 'dict' ? dictionaries[0].code : undefined })}
        options={[{ value: 'manual', label: 'Вручную' }, { value: 'dict', label: 'Из справочника' }]}
      />
      {fromDict ? (
        <>
          <Select value={field.dictionary} disabled={readOnly} onChange={(e) => set({ dictionary: e.target.value })} className="w-full">
            {dictionaries.map((d) => <option key={d.code} value={d.code}>{d.name}</option>)}
          </Select>
          <p className="text-12 text-ink-3">Варианты и их переводы берутся из НСИ и обновляются вместе со справочником.</p>
        </>
      ) : (
        <div className="flex flex-col gap-1.5">
          {/* One row per option, one column per language: everything typed in one place. */}
          <div className="grid grid-cols-[14px_repeat(3,minmax(0,1fr))_24px] items-center gap-x-1 gap-y-1">
            <span />
            {locales.map((l) => <span key={l.id} className={cn('px-2 text-11', l.id === lang ? 'text-ink' : 'text-ink-3')}>{l.label}</span>)}
            <span />
            {field.options.map((o, i) => (
              <div key={o.value} className="group/opt contents">
                <span className="text-center text-12 text-ink-3 tabular-nums">{i + 1}</span>
                {locales.map((l) => {
                  const missing = !tx(o.label, l.id) && !!fallback(o.label);
                  return (
                    <input
                      key={l.id}
                      aria-label={`Вариант ${i + 1} · ${l.label}`}
                      disabled={readOnly}
                      value={o.label[l.id]}
                      placeholder={missing ? '—' : 'Вариант'}
                      title={o.label[l.id] || undefined}
                      onChange={(e) => set({ options: field.options.map((x) => (x.value === o.value ? { ...x, label: { ...x.label, [l.id]: e.target.value } } : x)) }, `opt:${field.id}:${o.value}:${l.id}`)}
                      className={cn(
                        'h-8 min-w-0 rounded-10 bg-field-on-panel px-2 text-13 text-ink outline-none focus:bg-panel focus:ring-2 focus:ring-focus',
                        missing ? 'placeholder:text-amber shadow-[inset_0_0_0_1px_rgb(133_91_0/30%)]' : 'placeholder:text-ink-faint',
                      )}
                    />
                  );
                })}
                {!readOnly ? (
                  <button
                    type="button"
                    aria-label={`Удалить вариант ${i + 1}`}
                    onClick={() => set({ options: field.options.filter((x) => x.value !== o.value) })}
                    className="grid size-6 place-items-center rounded-7 text-ink-3 opacity-0 transition-opacity hover:bg-hover hover:text-ink focus:opacity-100 group-hover/opt:opacity-100"
                  >
                    <Icon name="x" size={13} />
                  </button>
                ) : <span />}
              </div>
            ))}
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={() => {
                let n = field.options.length + 1;
                while (field.options.some((o) => o.value === `option-${n}`)) n += 1;
                set({ options: [...field.options, { value: `option-${n}`, label: { tj: '', ru: '', en: '', [lang]: `Вариант ${field.options.length + 1}` } }] });
              }}
              className="flex h-8 items-center gap-1.5 self-start rounded-10 px-2 text-13 text-blue-ink hover:bg-blue-tint"
            >
              <Icon name="plus" size={14} />
              Добавить вариант
            </button>
          )}
        </div>
      )}
    </Section>
  );
}

/** The machine key: the one thing the process can't work without, so it sits first and is checked live. */
function MachineKey({ field, ...p }: Props & { field: FbField }) {
  const { api, draft, readOnly } = p;
  const problem = keyProblem(draft, field);
  return (
    <div className="px-4 pb-3">
      <label className="flex flex-col gap-1.5">
        <span className="flex items-center gap-1 text-12 text-ink-2">
          Машинный ключ<span className="text-red-ink">*</span>
        </span>
        <input
          disabled={readOnly}
          value={field.key}
          spellCheck={false}
          aria-invalid={!!problem}
          placeholder="Например, applicant_phone"
          onChange={(e) => api.updateField(field.id, { key: cleanKey(e.target.value) }, `key:${field.id}`)}
          className={cn(
            'h-9 rounded-10 px-3 font-mono text-13 text-ink outline-none placeholder:font-sans placeholder:text-ink-faint focus:ring-2 disabled:text-ink-2',
            problem ? 'bg-field-on-panel ring-1 ring-red-solid/60 focus:ring-red-solid' : 'bg-field-on-panel focus:bg-panel focus:ring-focus',
          )}
        />
        <span className={cn('text-12', problem ? 'text-red-ink' : 'text-ink-3')}>
          {problem ? problem.long : 'По нему процесс читает ответ. Меняйте только до публикации.'}
        </span>
      </label>
    </div>
  );
}

function Advanced({ field, ...p }: Props & { field: FbField }) {
  const { api, readOnly } = p;
  const [open, setOpen] = useState(false);
  const sameGroup = kindGroups.find((g) => g.kinds.some((x) => x.type === field.type));
  if (!sameGroup || sameGroup.kinds.length < 2) return null;
  return (
    <div className="border-t border-line-in">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex h-11 w-full items-center gap-2 px-4 text-13 text-ink-2 hover:text-ink">
        <Icon name="chev-r" size={14} className={cn('transition-transform duration-150', open && 'rotate-90')} />
        Дополнительно
      </button>
      {open && (
        <div className="flex flex-col gap-4 px-4 pb-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-12 text-ink-2">Тип поля</span>
            <Select value={field.type} disabled={readOnly} onChange={(e) => api.updateField(field.id, { type: e.target.value as FbField['type'] })} className="w-full">
              {sameGroup.kinds.map((x) => <option key={x.type} value={x.type}>{x.label}</option>)}
            </Select>
          </label>
        </div>
      )}
    </div>
  );
}

function Logic({ field, ...p }: Props & { field: FbField }) {
  const { api, draft, lang, readOnly } = p;
  // Conditions can point at choice fields that come before this one.
  const order = draft.steps.flatMap((s) => s.fields);
  const before = order.slice(0, order.findIndex((f) => f.id === field.id)).filter((f) => choiceTypes.includes(f.type) && f.options.length);
  const cond = field.showIf;
  const source = cond && before.find((f) => f.id === cond.fieldId);
  const label = (l: LocalizedText) => tx(l, lang) || fallback(l);

  return (
    <Section>
      <div className="flex flex-col gap-1.5">
        <span className="text-12 text-ink-2">Показывать поле</span>
        <SegmentedControl
          label="Когда показывать поле"
          className="w-full [&>button]:flex-1"
          value={cond ? 'if' : 'always'}
          onChange={(v) => {
            if (readOnly) return;
            if (v === 'always') api.updateField(field.id, { showIf: undefined });
            else if (before[0]) api.updateField(field.id, { showIf: { fieldId: before[0].id, value: before[0].options[0].value } });
          }}
          options={[{ value: 'always', label: 'Всегда' }, { value: 'if', label: 'По условию', disabled: !before.length && !cond }]}
        />
      </div>
      {!before.length && !cond && (
        <p className="text-12 text-ink-3">Условие можно задать по списку или переключателю выше этого поля. Сейчас таких полей нет.</p>
      )}
      {cond && (
        <div className="flex flex-col gap-3 rounded-14 bg-field-on-panel p-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-12 text-ink-2">Если в поле</span>
            <Select
              value={cond.fieldId}
              disabled={readOnly}
              onChange={(e) => { const f = before.find((x) => x.id === e.target.value)!; api.updateField(field.id, { showIf: { fieldId: f.id, value: f.options[0].value } }); }}
              className="w-full [&_select]:bg-panel"
            >
              {before.map((f) => <option key={f.id} value={f.id}>{label(f.label)}</option>)}
            </Select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-12 text-ink-2">выбран вариант</span>
            <Select
              value={cond.value}
              disabled={readOnly}
              onChange={(e) => api.updateField(field.id, { showIf: { ...cond, value: e.target.value } })}
              className="w-full [&_select]:bg-panel"
            >
              {source?.options.map((o) => <option key={o.value} value={o.value}>{label(o.label)}</option>)}
            </Select>
          </label>
          <p className="text-12 text-ink-3">В остальных случаях гражданин поле не увидит, и проверять его не будут.</p>
        </div>
      )}
    </Section>
  );
}

/* ───────────── Step, registry data, form ───────────── */

function StepSettings({ stepKey, ...p }: Props & { stepKey: string }) {
  const { draft, api, lang, readOnly, setSel } = p;
  const i = draft.steps.findIndex((s) => s.key === stepKey);
  const step = draft.steps[i];
  const type = stepTypeOf(step.type);
  const locked = step.type === 'form' && step.fields.length > 0;
  return (
    <>
      <Head
        icon={<Icon name={type.icon} size={16} />}
        title={`Шаг ${i + 1} · ${type.label}`}
        sub={step.type === 'form' ? `${step.fields.length} ${plural(step.fields.length, ['поле', 'поля', 'полей'])}` : type.hint}
        onClose={() => setSel(null)}
      />
      <Section>
        <label className="flex flex-col gap-1.5">
          <span className="text-12 text-ink-2">Тип шага</span>
          <Select value={step.type} disabled={readOnly || locked} onChange={(e) => api.setStepType(step.key, e.target.value as FbStep['type'])} className="w-full">
            {stepTypes.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
          </Select>
          {locked && !readOnly && <span className="text-12 text-ink-3">Чтобы сменить тип, сначала уберите поля с шага.</span>}
        </label>
        <LangText label="Название шага" value={step.title} lang={lang} readOnly={readOnly} onChange={(t) => api.renameStep(step.key, t)} />
      </Section>
      {step.type !== 'form' && <StepConfigSettings step={step} {...p} />}
      {!readOnly && (
        <Section>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={i === 0} onClick={() => api.moveStep(step.key, -1)}>Раньше</Button>
            <Button variant="secondary" size="sm" disabled={i === draft.steps.length - 1} onClick={() => api.moveStep(step.key, 1)}>Позже</Button>
            <Button variant="danger-soft" size="sm" className="ml-auto" disabled={draft.steps.length < 2} onClick={() => { api.deleteStep(step.key); setSel(null); }}>
              Удалить шаг
            </Button>
          </div>
          <p className="text-12 text-ink-3">
            Порядок можно менять перетаскиванием шагов сверху.
            {draft.steps.length > 1 && step.fields.length > 0 && ` При удалении поля перейдут в ${i === 0 ? 'следующий' : 'предыдущий'} шаг.`}
          </p>
        </Section>
      )}
    </>
  );
}

/** Settings of Статус / Оплата / Специализация / Требования / Подтверждение. */
function StepConfigSettings({ step, ...p }: Props & { step: FbStep }) {
  const { api, lang, readOnly } = p;
  const c = step.config;
  const set = (patch: Partial<StepConfig>, key?: string) => api.setStepConfig(step.key, patch, key && `${key}:${step.key}`);
  const control = 'h-9 w-full rounded-10 bg-field-on-panel px-3 text-13 text-ink outline-none focus:bg-panel focus:ring-2 focus:ring-focus disabled:text-ink-2';

  switch (step.type) {
    case 'payment':
      return (
        <Section title="Оплата">
          <label className="flex flex-col gap-1.5">
            <span className="text-12 text-ink-2">Сумма, TJS</span>
            <input type="number" min={0} disabled={readOnly} value={c.amount ?? 0} onChange={(e) => set({ amount: Math.max(0, Number(e.target.value)) }, 'amount')} className={cn(control, 'tabular-nums')} />
          </label>
          <LangText label="Назначение платежа" value={c.purpose ?? { tj: '', ru: '', en: '' }} lang={lang} readOnly={readOnly} onChange={(purpose, l) => set({ purpose }, `purpose:${l}`)} />
          <p className="text-12 text-ink-3">Гражданин получит счёт с QR-кодом и сможет оплатить в банке или терминале. Шаг завершится, когда оплата поступит.</p>
        </Section>
      );
    case 'specialization':
      return (
        <Section title="Специализация">
          <label className="flex flex-col gap-1.5">
            <span className="text-12 text-ink-2">Справочник</span>
            <Select value={c.dictionary} disabled={readOnly} onChange={(e) => set({ dictionary: e.target.value })} className="w-full">
              {dictionaries.map((d) => <option key={d.code} value={d.code}>{d.name}</option>)}
            </Select>
          </label>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-13 text-ink">Можно выбрать несколько</p>
              <p className="text-12 text-ink-3">Иначе — только один вид</p>
            </div>
            <Switch checked={!!c.multiple} onChange={(multiple) => !readOnly && set({ multiple })} />
          </div>
        </Section>
      );
    case 'requirements': {
      const items = c.items ?? [];
      return (
        <Section title="Требования">
          <div className="flex flex-col gap-4">
            {items.map((it, n) => (
              <LangText
                key={n}
                label={`Требование ${n + 1}`}
                multiline
                value={it}
                lang={lang}
                readOnly={readOnly}
                onChange={(next, l) => set({ items: items.map((x, j) => (j === n ? next : x)) }, `req:${n}:${l}`)}
                aside={!readOnly && (
                  <button type="button" onClick={() => set({ items: items.filter((_, j) => j !== n) })} className="text-12 text-ink-3 hover:text-red-ink">
                    Удалить
                  </button>
                )}
              />
            ))}
            {!readOnly && (
              <button type="button" onClick={() => set({ items: [...items, { tj: '', ru: '', en: '' }] })} className="flex h-8 items-center gap-1.5 self-start rounded-10 px-2 text-13 text-blue-ink hover:bg-blue-tint">
                <Icon name="plus" size={14} />
                Добавить требование
              </button>
            )}
          </div>
          <p className="text-12 text-ink-3">Гражданин отмечает каждое требование, прежде чем продолжить.</p>
        </Section>
      );
    }
    case 'confirmation':
      return (
        <Section title="Подтверждение">
          <LangText label="Текст согласия" multiline value={c.message ?? { tj: '', ru: '', en: '' }} lang={lang} readOnly={readOnly} onChange={(message, l) => set({ message }, `msg:${l}`)} />
          <p className="text-12 text-ink-3">Над согласием гражданин видит все свои ответы по шагам — их собирать не нужно.</p>
        </Section>
      );
    case 'status':
      return (
        <Section title="Статус">
          <LangText label="Сообщение гражданину" multiline value={c.message ?? { tj: '', ru: '', en: '' }} lang={lang} readOnly={readOnly} onChange={(message, l) => set({ message }, `msg:${l}`)} />
          <label className="flex flex-col gap-1.5">
            <span className="text-12 text-ink-2">Срок рассмотрения, рабочих дней</span>
            <input type="number" min={0} disabled={readOnly} value={c.days ?? 0} onChange={(e) => set({ days: Math.max(0, Number(e.target.value)) }, 'days')} className={cn(control, 'tabular-nums')} />
          </label>
        </Section>
      );
    default:
      return null;
  }
}

function PrefillSettings({ draft, api, readOnly, setSel }: Props) {
  return (
    <>
      <Head icon={<Icon name="shield-check" size={16} className="text-green" />} title="Данные из реестров" sub="Принцип «один раз»" onClose={() => setSel(null)} />
      <Section>
        <p className="text-13 text-ink-2">Эти данные государство уже знает. Гражданин увидит их заполненными и только подтвердит.</p>
        <div className="flex flex-col">
          {prefillBlocks.map((b) => (
            <div key={b.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="text-13 text-ink">{b.label}</p>
                <p className="text-12 text-ink-3">{b.detail}</p>
              </div>
              <Switch checked={draft.prefill.includes(b.id)} onChange={(on) => !readOnly && api.setPrefill(b.id, on)} />
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}

function FormSettings({ draft, lang, setLang, setSel }: Props) {
  const fields = draft.steps.flatMap((s) => s.fields).filter((f) => !staticTypes.includes(f.type));
  const required = fields.filter((f) => f.required).length;
  return (
    <>
      <Head icon={<Icon name="doc" size={16} />} title="Форма заявителя" sub={`${draft.steps.length} ${plural(draft.steps.length, ['шаг', 'шага', 'шагов'])} · ${fields.length} ${plural(fields.length, ['поле', 'поля', 'полей'])}, обязательных ${required}`} />
      <Section title="Переводы">
        <div className="flex flex-col">
          {locales.map((l) => {
            const miss = missingIn(draft, l.id);
            return (
              <div key={l.id} className="flex items-center gap-3 py-1.5">
                <span className="w-7 text-12 text-ink-3">{l.label}</span>
                {miss.length ? (
                  <>
                    <span className="flex-1 text-13 text-ink">{miss.length} {plural(miss.length, ['текст', 'текста', 'текстов'])} без перевода</span>
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => {
                        setLang(l.id);
                        const first = miss.find((m) => m.fieldId) ?? miss[0];
                        if (first.fieldId) setSel({ kind: 'field', id: first.fieldId });
                        else if (first.stepKey) setSel({ kind: 'step', key: first.stepKey });
                      }}
                    >
                      Перевести
                    </Button>
                  </>
                ) : (
                  <span className="flex flex-1 items-center gap-1.5 text-13 text-ink-2"><Icon name="check" size={14} className="text-green" />Всё переведено</span>
                )}
              </div>
            );
          })}
        </div>
        {lang !== 'ru' && <p className="text-12 text-ink-3">Сейчас вы редактируете {locales.find((l) => l.id === lang)!.name} текст. Поля без перевода отмечены.</p>}
      </Section>
    </>
  );
}

export function plural(n: number, forms: [string, string, string]) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return forms[0];
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1];
  return forms[2];
}

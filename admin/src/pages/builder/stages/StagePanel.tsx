import { useState } from 'react';
import { Button, Icon } from '@/components';
import { cn } from '@/lib/cn';
import type { BuilderRecord, ConfirmationFieldId, ServerRule, StageId } from '@/mocks/builder/types';
import { FieldList } from '../components/FieldList';
import { FormNameEditor } from '../components/FormNameEditor';
import { EditorHeading, InfoNote, Notice, SectionKicker, ToggleList, controlClass } from '../components/primitives';
import { MAX_COMPONENTS, type BuilderApi } from '../useBuilder';
import {
  ContentEditor, DocumentTemplateSection, MetadataEditor, NsiSyncCard, RegulationEditor, RolloutCard,
  ServiceConfigEditor, TariffSummary, TypicalityCard,
} from './ServiceCards';

const FOREIGN = 'Опубликованная услуга принадлежит другому ведомству. Показана публичная версия только для чтения.';
const UNSUPPORTED = 'Форма загружена, но её структура не поддерживается этой версией конструктора.';
const PROTOTYPE = 'Эти настройки показаны для ознакомления. Редактирование станет доступно после подключения контракта backend.';

const confirmItems: { id: ConfirmationFieldId; label: string }[] = [
  { id: 'applicant', label: 'Заявитель' },
  { id: 'registeredAddress', label: 'Адрес регистрации' },
  { id: 'family', label: 'Состав семьи' },
  { id: 'passport', label: 'Паспорт' },
  { id: 'income', label: 'Сведения о доходах' },
];

/**
 * Figma "ServiceBuilderStagePanel" (113:150 and siblings): the centre column. Shared chrome
 * (foreign-agency notice, НСИ card, unsupported-form notice) + the active stage's editor
 * (web-dev ServiceBuilderStagePanel + ServiceBuilderEditorContent).
 */
export function StagePanel({
  record, stage, stageNumber, api, onOpenPalette, onOpenImport,
}: {
  record: BuilderRecord;
  stage: StageId;
  stageNumber: number;
  api: BuilderApi;
  onOpenPalette: () => void;
  onOpenImport: () => void;
}) {
  const { draft, readOnly } = api;
  const service = record.service;
  const editable = !readOnly;
  const interactive = editable && !service;
  // JSON import replaces the draft schema; available for any own form (a published one gets a new draft).
  const canImport = !record.foreignAgency;

  const chrome = (
    <>
      {canImport && (
        <div className="flex justify-end">
          <Button size="sm" variant="secondary" onClick={onOpenImport}>Импортировать JSON формы</Button>
        </div>
      )}
      {record.foreignAgency && <Notice role="status">{FOREIGN}</Notice>}
      {service && <div className="pt-3"><NsiSyncCard checkedAt={service.nsiCheckedAt} /></div>}
      {record.unsupportedForm && <Notice role="status" className="mt-3">{UNSUPPORTED}</Notice>}
    </>
  );

  const historyControls = (
    <div className="flex items-center gap-2">
      <button type="button" disabled={!api.canUndo || readOnly} onClick={api.undo} className="h-8 rounded-pill bg-field px-4 text-13 font-medium text-ink hover:bg-press disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-field">
        Отменить правку
      </button>
      <button type="button" disabled={!api.canRedo || readOnly} onClick={api.redo} className="h-8 rounded-pill bg-field px-4 text-13 font-medium text-ink hover:bg-press disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-field">
        Повторить правку
      </button>
    </div>
  );

  if (stage === 'fields') {
    return (
      <div className="flex flex-col">
        {chrome}
        <p role="status" className={cn('text-13 text-ink', canImport ? 'pt-4' : 'pt-3')}>
          Компоненты: {draft.fields.length} из {MAX_COMPONENTS}.
        </p>
        <div className="pt-1">{historyControls}</div>
        <section aria-labelledby="builder-fields-title" className="flex flex-col">
          <div className="flex items-end justify-between gap-6">
            <div className="flex max-w-[454px] flex-col gap-1.5">
              <h1 id="builder-fields-title" className="text-16 font-medium text-ink">Новые поля</h1>
              <p className="text-12 text-ink-3">
                Запрашивайте только то, чего государство ещё не знает. Добавленное поле сразу появится в предпросмотре справа.
              </p>
            </div>
            {editable && (
              <Button size="sm" variant="secondary" icon={<Icon name="plus" size={18} />} disabled={draft.fields.length >= MAX_COMPONENTS} onClick={onOpenPalette}>
                Добавить поле
              </Button>
            )}
          </div>
          {editable && (
            <label className="flex flex-col pt-3">
              <span className="pb-1.5 text-13 font-medium text-ink">Вид формы</span>
              <span className="relative">
                <select
                  value={draft.layout.display}
                  onChange={(e) => {
                    const display = e.target.value as 'single' | 'wizard';
                    api.edit((d) => ({ ...d, layout: { ...d.layout, display } }));
                  }}
                  className={cn(controlClass, 'h-9 appearance-none pr-10')}
                >
                  <option value="single">Одна страница</option>
                  <option value="wizard">Пошаговая форма</option>
                </select>
                <Icon name="chev-d" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-2" />
              </span>
            </label>
          )}
          <div className={editable ? 'pt-5' : 'pt-3'}>
            <FieldList
              fields={draft.fields}
              openIds={api.openFieldIds}
              readOnly={readOnly}
              steps={draft.layout.display === 'wizard' ? draft.layout.steps : undefined}
              onToggle={api.toggleField}
              onUpdate={api.updateField}
              onDelete={api.deleteField}
              onMove={api.moveField}
              onReorder={api.reorderField}
            />
          </div>
          <InfoNote className="mt-5">
            Чем меньше, тем лучше: каждое новое поле отнимает время гражданина. Запрашивайте только данные, которых нет в реестрах.
          </InfoNote>
        </section>
        {editable && <SourcesEditor api={api} />}
        {editable && <RulesEditor api={api} />}
      </div>
    );
  }

  if (stage === 'confirm') {
    const confirmAvailable = !record.foreignAgency;
    return (
      <div className="flex flex-col">
        {record.foreignAgency && <Notice role="status">{FOREIGN}</Notice>}
        {service && (
          <div className="flex flex-col gap-3 pt-3">
            <TypicalityCard value={service.typicality} readOnly={readOnly} />
            <RolloutCard value={service.rollout} readOnly={readOnly} />
            <NsiSyncCard checkedAt={service.nsiCheckedAt} />
          </div>
        )}
        {!service && canImport && (
          <div className="flex justify-end">
            <Button size="sm" variant="secondary" onClick={onOpenImport}>Импортировать JSON формы</Button>
          </div>
        )}
        {record.unsupportedForm && <Notice role="status" className="mt-3">{UNSUPPORTED}</Notice>}
        <FormNameEditor className="mt-3" names={draft.names} readOnly={readOnly} onChange={api.setNames} />
        <div className="pt-5">{historyControls}</div>
        <EditorHeading className="pt-0" icon="shield" kick={`Шаг ${stageNumber} · путь гражданина`} title="Подтверждение имеющихся данных">
          Выберите данные, которые государство уже знает и покажет заранее. Гражданин только подтверждает их, не вводя повторно.
        </EditorHeading>
        {service && <MetadataEditor names={draft.names} details={service} readOnly={readOnly} />}
        {service && <ContentEditor details={service} readOnly={readOnly} />}
        {confirmAvailable ? (
          <>
            <SectionKicker className="pt-6">Предзаполненные данные из реестров</SectionKicker>
            <ToggleList
              className="mt-3"
              items={confirmItems.map((c) => c.label)}
              checked={confirmItems.map((c) => draft.confirmationFields.includes(c.id))}
              disabled={readOnly}
              onChange={(i, on) => api.setConfirmation(confirmItems[i].id, on)}
            />
          </>
        ) : (
          <Notice role="alert" className="mt-1">Данные для подтверждения недоступны.</Notice>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {chrome}
      {stage === 'delivery' && (
        <>
          <EditorHeading className="pt-3" icon="wallet" kick={`Шаг ${stageNumber} · путь гражданина`} title="Доставка и оплата">
            Настройте, как гражданин получит документ и предусмотрена ли государственная пошлина.
          </EditorHeading>
          <PrototypeToggles
            interactive={interactive}
            title="Способы доставки"
            items={['Цифровой документ — в кошелёк', 'Бумажный документ — получить в центре']}
            initial={[true, true]}
          />
          {service && <TariffSummary tariff={service.tariff} readOnly={readOnly} />}
          {service && <RegulationEditor regulation={service.regulation} readOnly={readOnly} />}
        </>
      )}
      {stage === 'review' && (
        <>
          <EditorHeading className="pt-3" icon="sign" kick={`Шаг ${stageNumber} · путь гражданина`} title="Проверка и электронная подпись">
            Этот шаг автоматически добавляется ко всем услугам. Настройте только текст подтверждения.
          </EditorHeading>
          {!interactive && <Notice className="mt-5">{PROTOTYPE}</Notice>}
          <SectionKicker className="pt-6">
            <label htmlFor="builder-consent-text">Текст согласия</label>
          </SectionKicker>
          <textarea
            id="builder-consent-text"
            rows={2}
            readOnly={!interactive}
            defaultValue="Подтверждаю, что данные верны. Ошибку можно исправить в любой момент без штрафа."
            className="mt-3 h-[104px] w-full resize-y rounded-10 bg-field px-3 py-2.5 text-13 text-ink outline-none focus:ring-2 focus:ring-focus"
          />
          <ToggleWithState className="mt-5" interactive={interactive} items={['Электронная подпись', 'Подтверждение по SMS']} initial={[true, true]} disabledItems={[0]} />
        </>
      )}
      {stage === 'checks' && (
        <>
          <EditorHeading className="pt-3" icon="check" kick="Внутри ведомства · автоматически" title="Автоматические проверки">
            Система проверяет данные до передачи сотруднику и сокращает время рассмотрения.
          </EditorHeading>
          {!interactive && <Notice className="mt-5">{PROTOTYPE}</Notice>}
          <ToggleWithState
            className="mt-3"
            interactive={interactive}
            items={['Сверка с реестром населения', 'Отсутствие задолженности', 'Проверка дубликатов', 'Действительность приложенного документа']}
            initial={[true, true, true, false]}
          />
        </>
      )}
      {stage === 'route' && (
        <>
          <EditorHeading className="pt-3" icon="users" kick="Внутри ведомства" title="Рассмотрение и ответственный">
            Укажите, кто и в какой срок рассмотрит заявление. Эти сведения также будут видны гражданину.
          </EditorHeading>
          {service ? <ServiceConfigEditor route={service.route} readOnly={readOnly} /> : <RouteFallback readOnly={readOnly} />}
        </>
      )}
      {stage === 'issue' && (
        <>
          <EditorHeading className="pt-3" icon="doc" kick="Внутри ведомства" title="Выдача документа">
            Настройте создание готового документа и способ его доставки гражданину.
          </EditorHeading>
          {service ? (
            <DocumentTemplateSection readOnly={readOnly} />
          ) : (
            <Notice className="mt-5">Шаблон результата принадлежит услуге и не настраивается в независимом конструкторе формы.</Notice>
          )}
        </>
      )}
    </div>
  );
}

function PrototypeToggles({ interactive, title, items, initial }: { interactive: boolean; title: string; items: string[]; initial: boolean[] }) {
  return (
    <>
      {!interactive && <Notice className="mt-5">{PROTOTYPE}</Notice>}
      <SectionKicker className="pt-6">{title}</SectionKicker>
      <ToggleWithState className="mt-3" interactive={interactive} items={items} initial={initial} />
    </>
  );
}

function ToggleWithState({ interactive, items, initial, disabledItems, className }: { interactive: boolean; items: string[]; initial: boolean[]; disabledItems?: number[]; className?: string }) {
  const [state, setState] = useState(initial);
  return (
    <ToggleList
      className={className}
      items={items}
      checked={state}
      disabled={!interactive}
      disabledItems={disabledItems}
      onChange={(i, v) => setState((s) => s.map((x, j) => (j === i ? v : x)))}
    />
  );
}

/** Route stage without a bound service (web-dev ServiceBuilderEditorContent fallback). */
function RouteFallback({ readOnly }: { readOnly: boolean }) {
  const [toggles, setToggles] = useState([true, true]);
  const select = cn(controlClass, 'h-9 appearance-none pr-10');
  return (
    <>
      <div className="grid grid-cols-2 gap-4 pt-6">
        {[
          { id: 'route-org', label: 'Ответственное подразделение', options: ['ЗАГС — район Сино', 'ЗАГС — район Фирдавси', 'Налоговый комитет'] },
          { id: 'route-role', label: 'Роль проверяющего', options: ['Специалист ЗАГС', 'Руководитель отдела', 'Автоматически, без оператора'] },
        ].map((s) => (
          <label key={s.id} htmlFor={s.id} className="flex flex-col">
            <span className="pb-1.5 text-13 font-medium text-ink">{s.label}</span>
            <span className="relative">
              <select id={s.id} disabled={readOnly} className={select}>
                {s.options.map((o) => <option key={o}>{o}</option>)}
              </select>
              <Icon name="chev-d" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
            </span>
          </label>
        ))}
      </div>
      <ToggleList
        className="mt-4"
        items={['Эскалация при нарушении SLA', 'Показывать очередь гражданину']}
        checked={toggles}
        disabled={readOnly}
        onChange={(i, v) => setToggles((s) => s.map((x, j) => (j === i ? v : x)))}
      />
    </>
  );
}

/* ───────────── Справочники и зависимости (Figma 112:268) ───────────── */

function SourcesEditor({ api }: { api: BuilderApi }) {
  const selects = api.draft.fields.filter((f) => ['select', 'multi-select', 'conditional-select'].includes(f.type));
  return (
    <section className="flex flex-col pt-6">
      <h3 className="text-16 font-medium text-ink">Справочники и зависимости</h3>
      <p className="pt-1 text-13 text-ink">
        Выберите справочник для списка. Для зависимого списка укажите родительское поле. При смене родителя выбранное значение очищается.
      </p>
      {selects.length === 0 ? (
        <p className="pt-3 text-13 text-ink-3">Добавьте поле «Список выбора», чтобы подключить справочник.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {selects.map((f) => (
            <fieldset key={f.id} className="rounded-18 border border-line p-4">
              <legend className="sr-only">{f.label.ru}</legend>
              <p aria-hidden className="text-14 font-medium text-ink">{f.label.ru} ({f.key})</p>
              <label className="flex flex-col pb-4 pt-3">
                <span className="pb-1.5 text-13 font-medium text-ink">Источник вариантов</span>
                <span className="relative">
                  <select
                    value={api.draft.sources[f.id] ?? ''}
                    onChange={(e) => api.edit((d) => ({ ...d, sources: { ...d.sources, [f.id]: e.target.value } }))}
                    className={cn(controlClass, 'h-9 appearance-none pr-10')}
                  >
                    <option value="">Варианты, заданные вручную</option>
                    <option value="regions">Справочник: regions — Регионы</option>
                    <option value="districts">Справочник: districts — Районы и города</option>
                    <option value="certificate-purposes">Справочник: certificate-purposes — Цели справок</option>
                  </select>
                  <Icon name="chev-d" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-2" />
                </span>
              </label>
            </fieldset>
          ))}
        </div>
      )}
    </section>
  );
}

/* ───────────── Серверные правила (Figma 112:287) ───────────── */

function RulesEditor({ api }: { api: BuilderApi }) {
  const { rules, fields } = api.draft;
  const add = () => api.edit((d) => ({ ...d, rules: [...d.rules, { id: `rule-${Date.now()}`, kind: 'requiredWhen', field: fields[0]?.key ?? '' }] }));
  const update = (id: string, patch: Partial<ServerRule>) => api.edit((d) => ({ ...d, rules: d.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  const select = cn(controlClass, 'h-9 appearance-none pr-10');
  return (
    <section className="flex flex-col pt-6">
      <h3 className="text-16 font-medium text-ink">Серверные правила</h3>
      <p className="pt-1 text-13 text-ink">
        Условия обязательности и сравнения полей проверяются сервером при подаче заявления. Изменения сохраняются вместе с формой.
      </p>
      <div className="pt-[15px]">
        <Button variant="secondary" icon={<Icon name="plus" size={18} />} onClick={add} disabled={!fields.length}>Добавить правило</Button>
      </div>
      {rules.length === 0 ? (
        <p className="pt-4 text-13 text-ink">Дополнительные правила не заданы.</p>
      ) : (
        <ol className="flex flex-col gap-3 pt-5">
          {rules.map((r, i) => (
            <li key={r.id} className="rounded-18 border border-line bg-panel p-4">
              <div className="flex items-center justify-between">
                <span className="text-14 font-medium text-ink">Правило {i + 1}</span>
                <button
                  type="button"
                  aria-label={`Удалить правило ${i + 1}`}
                  onClick={() => api.edit((d) => ({ ...d, rules: d.rules.filter((x) => x.id !== r.id) }))}
                  className="grid size-8 place-items-center rounded-10 text-ink-2 hover:bg-hover hover:text-red-ink"
                >
                  <Icon name="trash" size={17} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-3">
                <label className="flex flex-col">
                  <span className="pb-1.5 text-13 font-medium text-ink">Тип правила</span>
                  <span className="relative">
                    <select value={r.kind} onChange={(e) => update(r.id, { kind: e.target.value as ServerRule['kind'] })} className={select}>
                      <option value="requiredWhen">Обязательное при условии</option>
                      <option value="compareFields">Сравнение полей</option>
                    </select>
                    <Icon name="chev-d" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
                  </span>
                </label>
                <label className="flex flex-col">
                  <span className="pb-1.5 text-13 font-medium text-ink">Проверяемое поле</span>
                  <span className="relative">
                    <select value={r.field} onChange={(e) => update(r.id, { field: e.target.value })} className={select}>
                      {fields.map((f) => <option key={f.id} value={f.key}>{f.label.ru} ({f.key})</option>)}
                    </select>
                    <Icon name="chev-d" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
                  </span>
                </label>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

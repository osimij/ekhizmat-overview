/**
 * Service builder — redesign (replaces the stage-based «Конструктор услуги», Figma 113:2–121:2, 170:2).
 * One header with the service's sections as tabs: «Заявление» is the form builder itself
 * (registry data, steps, payment, confirmation — edited on the form), the other tabs are settings
 * rows. A foreign agency's service is pure viewing: values instead of controls, no editing actions.
 *
 * Routes: /services/builder?serviceId=… [&tab=form|about|payment|process|result] · ?new=1
 * (the original ?stage=… links still open the matching tab).
 */
import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Redo02Icon, Undo02Icon } from '@hugeicons/core-free-icons';
import { Button, Icon, Menu, MenuItem, MenuSeparator, SegmentedControl, StatusPill, type Tone } from '@/components';
import { cn } from '@/lib/cn';
import { getBuilderRecord } from '@/mocks/builder/records';
import type { BuilderRecord, FormLifecycle, FormVersion, Locale } from '@/mocks/builder/types';
import {
  FormHistoryDialog, LifecycleDialog, ReasonDialog, SchemaImportDialog, lifecycleCopy, type LifecycleAction,
} from '../builder/components/BuilderDialogs';
import { fallback, flatFields, keyProblems, locales, missingIn, toDraft, tx } from '../formbuilder/model';
import { LangSwitch, Toast, type ToastState } from '../formbuilder/parts';
import { useFormDraft } from '../formbuilder/useFormDraft';
import { Workspace, useSelection } from '../formbuilder/Workspace';
import { type ServiceSettings, type TabId, settingsOf, tabFromParams, tabs } from './model';
import { AboutTab, PaymentTab, ProcessTab, ResultTab } from './Tabs';

export function ServiceBuilderPage() {
  const [params] = useSearchParams();
  const id = params.get('serviceId');
  const isNew = params.get('new') === '1';
  const record = useMemo(() => getBuilderRecord('service', id, isNew), [id, isNew]);
  // Remount on record change so the editor state starts fresh.
  return <Editor key={record.id} record={record} />;
}

const lifecycleLabel: Record<FormLifecycle, { label: string; tone: Tone }> = {
  draft: { label: 'Черновик', tone: 'gray' },
  review: { label: 'На согласовании', tone: 'amber' },
  approved: { label: 'Согласована', tone: 'blue' },
  published: { label: 'Опубликована', tone: 'green' },
};

function Editor({ record }: { record: BuilderRecord }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const initial = useMemo(() => toDraft(record), [record]);
  const api = useFormDraft(initial);
  const { draft } = api;
  const selection = useSelection(initial);
  const [settings, setSettings] = useState<ServiceSettings>(() => settingsOf(record));
  const [lifecycle, setLifecycle] = useState<FormLifecycle>(record.lifecycle);
  const [versions, setVersions] = useState<FormVersion[]>(record.versions);
  const [lang, setLang] = useState<Locale>('ru');
  const [preview, setPreview] = useState(false);
  // Keys are for editors: a foreign service opens without them.
  const [toast, setToast] = useState<ToastState>(null);
  const [dialog, setDialog] = useState<'history' | 'import' | null>(null);
  const [lifecycleAction, setLifecycleAction] = useState<LifecycleAction | null>(null);
  const [reason, setReason] = useState<'return' | 'reject' | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  const tab = tabFromParams(params);
  const setTab = (next: TabId) => {
    const p = new URLSearchParams(params);
    p.delete('stage');
    if (next === 'form') p.delete('tab'); else p.set('tab', next);
    setParams(p, { replace: true });
  };

  const foreign = record.foreignAgency;
  const readOnly = foreign || lifecycle !== 'draft';
  const name = tx(draft.names, lang) || fallback(draft.names) || 'Новая услуга';
  const fieldCount = draft.steps.reduce((n, s) => n + s.fields.length, 0);
  const status = lifecycleLabel[lifecycle];
  const onForm = tab === 'form';
  const missing = useMemo(() => Object.fromEntries(locales.map((l) => [l.id, missingIn(draft, l.id).length])) as Record<Locale, number>, [draft]);

  const nextAction: LifecycleAction | null = lifecycle === 'draft' ? 'submit' : lifecycle === 'review' ? 'approve' : lifecycle === 'approved' ? 'publish' : null;
  const advance = (action: LifecycleAction | 'return' | 'reject' | 'new-version') => {
    const next: FormLifecycle = action === 'submit' ? 'review' : action === 'approve' ? 'approved' : action === 'publish' ? 'published' : 'draft';
    setLifecycle(next);
    setVersions((v) => {
      if (action === 'new-version') return [{ version: (v[0]?.version ?? 0) + 1, status: 'draft', changedAt: now(), actor: 'Редактор Демо' }, ...v];
      const st: FormVersion['status'] = next === 'review' ? 'inReview' : next;
      const [head, ...rest] = v.length ? v : [{ version: 1, status: 'draft' as const, changedAt: now(), actor: 'Редактор Демо' }];
      return [{ ...head, status: st, changedAt: now() }, ...rest];
    });
  };

  // Why the service can't be edited right now (shown over the form; foreign = the header pill says it).
  const lockNote = foreign ? undefined
    : lifecycle === 'published' ? 'Опубликованную версию менять нельзя. Создайте новую версию, чтобы внести правки.'
      : lifecycle !== 'draft' ? 'Услуга на согласовании — правки закрыты до решения.' : undefined;

  const tabProps = { s: settings, set: setSettings, readOnly, lang, names: draft.names, onToast: (message: string) => setToast({ message }) };

  return (
    <div className="admin-builder flex h-screen flex-col bg-canvas">
      {/* ───────── Header: service · sections · actions ───────── */}
      <header className="flex h-14 shrink-0 items-center gap-4 px-4">
        <div className="flex min-w-0 items-center gap-3">
          <button type="button" aria-label="Назад к услугам" onClick={() => navigate('/services')} className="grid size-8 shrink-0 place-items-center rounded-10 text-ink-2 hover:bg-hover hover:text-ink">
            <Icon name="chev-l" size={18} />
          </button>
          <nav aria-label="Путь" className="flex min-w-0 items-center gap-1.5 text-13">
            <Link to="/services" className="shrink-0 text-ink-3 hover:text-ink">Услуги</Link>
            <span className="text-ink-faint">/</span>
            <span title={name} className="min-w-0 truncate font-medium text-ink">{name}</span>
          </nav>
          <StatusPill tone={status.tone} className="shrink-0">{status.label}</StatusPill>
          {foreign ? (
            <span title="Услуга принадлежит другому ведомству. Показана опубликованная версия." className="flex shrink-0 items-center gap-1 text-12 text-ink-3">
              <Icon name="lock" size={13} />Только просмотр
            </span>
          ) : !readOnly && (
            <span className="flex shrink-0 items-center gap-1.5 text-12 text-ink-3" aria-live="polite">
              {api.saveState === 'saving' ? 'Сохранение…' : <><Icon name="check" size={13} />Сохранено</>}
            </span>
          )}
        </div>

        <div data-platform-switcher-host="" className="ml-auto flex" />
        <div className="flex shrink-0 items-center gap-2">
          {record.service && <NsiStatus checkedAt={record.service.nsiCheckedAt} />}
          <LangSwitch lang={lang} setLang={setLang} missing={missing} />

          {onForm && !readOnly && !preview && (
            <div className="flex items-center">
              <button type="button" aria-label="Отменить" title="Отменить · ⌘Z" disabled={!api.canUndo} onClick={api.undo} className="grid size-8 place-items-center rounded-10 text-ink-2 hover:bg-hover hover:text-ink disabled:pointer-events-none disabled:opacity-35">
                <Icon icon={Undo02Icon} size={17} />
              </button>
              <button type="button" aria-label="Повторить" title="Повторить · ⇧⌘Z" disabled={!api.canRedo} onClick={api.redo} className="grid size-8 place-items-center rounded-10 text-ink-2 hover:bg-hover hover:text-ink disabled:pointer-events-none disabled:opacity-35">
                <Icon icon={Redo02Icon} size={17} />
              </button>
            </div>
          )}

          {onForm && (
            <button
              type="button"
              aria-label="Предпросмотр"
              aria-pressed={preview}
              title={preview ? 'Вернуться к форме' : 'Предпросмотр — как увидит гражданин'}
              onClick={() => setPreview(!preview)}
              className={cn('grid size-8 place-items-center rounded-10 transition-colors', preview ? 'bg-blue-tint text-blue-ink' : 'text-ink-2 hover:bg-hover hover:text-ink')}
            >
              <Icon name="eye" size={18} />
            </button>
          )}

          {!foreign && !preview && (lifecycle === 'published' ? (
            <Button onClick={() => { advance('new-version'); setToast({ message: 'Создана новая версия — черновик' }); }}>Создать новую версию</Button>
          ) : nextAction ? (
            <Button
              onClick={() => {
                // Every answer is read by its machine key: don't send a form with a broken one.
                const bad = keyProblems(draft);
                if (nextAction === 'submit' && bad.length) {
                  setTab('form');
                  selection.select({ kind: 'field', id: bad[0].id });
                  setToast({ message: `${bad.length === 1 ? 'У 1 поля' : `У ${bad.length} полей`} нет рабочего машинного ключа — исправьте перед отправкой` });
                  return;
                }
                setLifecycleAction(nextAction);
              }}
            >{lifecycleCopy[nextAction].title.replace(' форму', '')}</Button>
          ) : null)}

          <Menu trigger={({ toggle }) => (
            <button type="button" aria-label="Ещё действия" onClick={toggle} className="grid size-8 place-items-center rounded-10 text-ink-2 hover:bg-hover hover:text-ink">
              <Icon name="dots" size={18} />
            </button>
          )}>
            {(close) => (
              <>
                <MenuItem icon={<Icon name="history" size={16} />} onSelect={() => { setDialog('history'); close(); }}>История версий</MenuItem>
                {!readOnly && <MenuItem icon={<Icon name="upload" size={16} />} onSelect={() => { setDialog('import'); close(); }}>Импорт формы из JSON</MenuItem>}
                {!foreign && lifecycle === 'review' && (
                  <>
                    <MenuSeparator />
                    <MenuItem icon={<Icon name="chev-l" size={16} />} onSelect={() => { setReason('return'); close(); }}>Вернуть в черновик</MenuItem>
                  </>
                )}
                {!foreign && lifecycle === 'approved' && (
                  <>
                    <MenuSeparator />
                    <MenuItem danger icon={<Icon name="x" size={16} />} onSelect={() => { setReason('reject'); close(); }}>Отклонить</MenuItem>
                  </>
                )}
              </>
            )}
          </Menu>
        </div>
      </header>

      {/* ───────── Body ───────── */}
      <div className="relative flex min-h-0 flex-1 flex-col">
      {/* Sections of the service: separate tiles stacked on the left edge. They sit at one fixed
          height on every tab (80px — the line where the form card starts under the steps bar; the
          settings tabs' Sheet starts its content on the same line), so switching tabs moves nothing.
          They float over the empty margin; in edit mode the palette steps aside for them. */}
      <div
        className="absolute left-4 top-20 z-20 w-[120px]"
      >
        <SegmentedControl vertical label="Разделы услуги" value={tab} onChange={setTab} options={tabs} className="[&>button]:px-3.5" />
      </div>
      {onForm ? (
        <Workspace
          leftInset
          api={api}
          lang={lang}
          setLang={setLang}
          selection={selection}
          readOnly={readOnly}
          readOnlyNote={lockNote}
          preview={preview}
          onToast={setToast}
        />
      ) : tab === 'about' ? <AboutTab {...tabProps} />
        : tab === 'payment' ? <PaymentTab {...tabProps} />
          : tab === 'process' ? <ProcessTab {...tabProps} />
            : <ResultTab {...tabProps} />}
      </div>

      {/* ───────── Dialogs (from the original builder) ───────── */}
      <FormHistoryDialog open={dialog === 'history'} onClose={() => setDialog(null)} versions={versions} fields={flatFields(draft)} />
      <SchemaImportDialog
        open={dialog === 'import'}
        onClose={() => setDialog(null)}
        names={draft.names}
        onImport={(names, fields) => {
          api.replace({ ...draft, names, steps: [{ ...draft.steps[0], fields }, ...draft.steps.slice(1).map((s) => ({ ...s, fields: [] }))] });
          setDialog(null);
          setTab('form');
          setToast({ message: 'Схема импортирована в первый шаг', action: { label: 'Отменить', run: api.undo } });
        }}
      />
      <LifecycleDialog
        action={lifecycleAction}
        owner={name}
        fieldCount={fieldCount}
        onClose={() => setLifecycleAction(null)}
        onConfirm={() => {
          if (!lifecycleAction) return;
          advance(lifecycleAction);
          setToast({ message: lifecycleCopy[lifecycleAction].success });
          setLifecycleAction(null);
          selection.setSel(null);
        }}
      />
      <ReasonDialog
        kind={reason}
        onClose={() => setReason(null)}
        onConfirm={() => {
          if (!reason) return;
          advance(reason);
          setToast({ message: reason === 'return' ? 'Услуга возвращена в черновик' : 'Услуга отклонена и возвращена в черновик' });
          setReason(null);
        }}
      />
      <Toast toast={toast} onDone={clearToast} />
    </div>
  );
}

/** НСИ link status: a quiet dot in the header; the versions are one click away. */
function NsiStatus({ checkedAt }: { checkedAt: string }) {
  const rows: [string, string, boolean?][] = [
    ['Справочник', 'service-names', true],
    ['Версия справочника', '1'],
    ['В рабочей версии услуги', '1'],
    ['В опубликованной версии', '1'],
    ['Ожидает обновления', 'Нет'],
    ['Последняя проверка', checkedAt],
  ];
  return (
    <Menu
      className="w-[300px] p-0"
      trigger={({ toggle, open }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          title="Связь с НСИ"
          className={cn('flex h-7 items-center gap-1.5 rounded-10 bg-panel px-2.5 text-12 text-ink-2 shadow-raised hover:bg-field-on-panel hover:text-ink', open && 'bg-field-on-panel text-ink')}
        >
          <span className="size-1.5 rounded-full bg-green-solid" />
          НСИ
        </button>
      )}
    >
      {() => (
        <div className="flex flex-col">
          <div className="flex flex-col gap-0.5 px-4 pb-3 pt-3.5">
            <p className="flex items-center gap-2 text-13 font-medium text-ink"><span className="size-1.5 rounded-full bg-green-solid" />Синхронизировано с НСИ</p>
            <p className="text-12 text-ink-3">Название и ведомство услуги берутся из справочника и меняются там.</p>
          </div>
          <dl className="flex flex-col border-t border-line-in px-4 py-2.5">
            {rows.map(([k, v, mono]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 py-1">
                <dt className="text-12 text-ink-3">{k}</dt>
                <dd className={cn('shrink-0 whitespace-nowrap', mono ? 'font-mono text-11 text-ink' : 'text-12 text-ink')}>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </Menu>
  );
}

function now() {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date());
}

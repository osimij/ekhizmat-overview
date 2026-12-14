/**
 * Form builder — redesign (replaces the Low-Code form editor, Figma 124:2 / 125:2).
 * Steps across the top (typed, draggable), fields to drag on the left, the citizen's step as
 * the editing surface in the middle, settings of the selection on the right. Logic and dialogs come from the original builder
 * (src/pages/builder), the layout is new.
 *
 * Routes: /forms/builder (demo draft) · ?formId=… · ?new=1
 */
import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Redo02Icon, Undo02Icon } from '@hugeicons/core-free-icons';
import { Button, Icon, Menu, MenuItem, MenuSeparator, StatusPill, type Tone } from '@/components';
import { cn } from '@/lib/cn';
import { L } from '@/mocks/builder/fieldTypes';
import { getBuilderRecord } from '@/mocks/builder/records';
import type { BuilderRecord, FormLifecycle, FormVersion, Locale } from '@/mocks/builder/types';
import {
  FormHistoryDialog, LifecycleDialog, ReasonDialog, SchemaImportDialog, lifecycleCopy, type LifecycleAction,
} from '../builder/components/BuilderDialogs';
import { type FbDraft, demoDraft, fallback, flatFields, keyProblems, locales, missingIn, toDraft, tx } from './model';
import { LangSwitch, Toast, type ToastState } from './parts';
import { useFormDraft } from './useFormDraft';
import { Workspace, useSelection } from './Workspace';

const DEMO_ID = 'demo-draft';

export function FormBuilderPage() {
  const [params] = useSearchParams();
  const formId = params.get('formId') ?? params.get('form');
  const isNew = params.get('new') === '1';
  const key = isNew ? 'new' : formId ?? DEMO_ID;
  const { record, draft } = useMemo(() => load(formId, isNew), [formId, isNew]);
  return <Editor key={key} record={record} initial={draft} />;
}

function load(formId: string | null, isNew: boolean): { record: BuilderRecord; draft: FbDraft } {
  if (isNew) {
    const record = getBuilderRecord('form', null, true);
    return { record, draft: { names: L('', '', ''), prefill: ['applicant'], steps: [{ key: 'step-1', type: 'form', title: L('Маълумот', 'Сведения', 'Details'), fields: [], config: {} }] } };
  }
  if (!formId) {
    // Default: an editable draft so the builder can be tried right away.
    const record = { ...getBuilderRecord('form', null, false), id: DEMO_ID, lifecycle: 'draft' as const, status: 'draft' as const, foreignAgency: false };
    record.versions = [{ version: 4, status: 'draft', changedAt: '16 нояб. 2026 г., 11:20', actor: 'Редактор Демо' }, ...record.versions];
    return { record, draft: demoDraft() };
  }
  const record = getBuilderRecord('form', formId, false);
  return { record, draft: toDraft(record) };
}

const lifecycleLabel: Record<FormLifecycle, { label: string; tone: Tone }> = {
  draft: { label: 'Черновик', tone: 'gray' },
  review: { label: 'На согласовании', tone: 'amber' },
  approved: { label: 'Согласована', tone: 'blue' },
  published: { label: 'Опубликована', tone: 'green' },
};

function Editor({ record, initial }: { record: BuilderRecord; initial: FbDraft }) {
  const navigate = useNavigate();
  const api = useFormDraft(initial);
  const { draft } = api;
  const [lifecycle, setLifecycle] = useState<FormLifecycle>(record.lifecycle);
  const [versions, setVersions] = useState<FormVersion[]>(record.versions);
  const [lang, setLang] = useState<Locale>('ru');
  const [preview, setPreview] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const [dialog, setDialog] = useState<'history' | 'import' | null>(null);
  const [lifecycleAction, setLifecycleAction] = useState<LifecycleAction | null>(null);
  const [reason, setReason] = useState<'return' | 'reject' | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const selection = useSelection(initial);
  const { select, setSel } = selection;

  const readOnly = record.foreignAgency || lifecycle !== 'draft';
  const name = tx(draft.names, lang) || fallback(draft.names) || 'Новая форма';
  const fieldCount = draft.steps.reduce((n, s) => n + s.fields.length, 0);

  const nextAction: LifecycleAction | null = lifecycle === 'draft' ? 'submit' : lifecycle === 'review' ? 'approve' : lifecycle === 'approved' ? 'publish' : null;
  const advance = (action: LifecycleAction | 'return' | 'reject' | 'new-version') => {
    const next: FormLifecycle = action === 'submit' ? 'review' : action === 'approve' ? 'approved' : action === 'publish' ? 'published' : 'draft';
    setLifecycle(next);
    setVersions((v) => {
      if (action === 'new-version') return [{ version: (v[0]?.version ?? 0) + 1, status: 'draft', changedAt: now(), actor: 'Редактор Демо' }, ...v];
      const status: FormVersion['status'] = next === 'review' ? 'inReview' : next;
      const [head, ...rest] = v.length ? v : [{ version: 1, status: 'draft' as const, changedAt: now(), actor: 'Редактор Демо' }];
      return [{ ...head, status, changedAt: now() }, ...rest];
    });
  };

  const missing = useMemo(() => Object.fromEntries(locales.map((l) => [l.id, missingIn(draft, l.id).length])) as Record<Locale, number>, [draft]);
  const status = lifecycleLabel[lifecycle];

  return (
    <div className="admin-builder flex h-screen flex-col bg-canvas">
      {/* ───────── Header ───────── */}
      <header className="flex h-14 shrink-0 items-center gap-3 px-4">
        <button type="button" aria-label="Назад к формам" onClick={() => navigate('/forms')} className="grid size-8 place-items-center rounded-10 text-ink-2 hover:bg-hover hover:text-ink">
          <Icon name="chev-l" size={18} />
        </button>
        <nav aria-label="Путь" className="flex min-w-0 items-center gap-1.5 text-13">
          <Link to="/forms" className="text-ink-3 hover:text-ink">Формы</Link>
          <span className="text-ink-faint">/</span>
          <span className="min-w-0 max-w-[360px] truncate font-medium text-ink">{name}</span>
        </nav>
        <StatusPill tone={status.tone}>{status.label}</StatusPill>
        {record.foreignAgency && <StatusPill>Только просмотр</StatusPill>}
        {!readOnly && (
          <span className="flex items-center gap-1.5 text-12 text-ink-3" aria-live="polite">
            {api.saveState === 'saving' ? 'Сохранение…' : <><Icon name="check" size={13} />Сохранено</>}
          </span>
        )}

        <div data-platform-switcher-host="" className="ml-auto flex" />
        <div className="flex items-center gap-2">
          <LangSwitch lang={lang} setLang={setLang} missing={missing} />

          {!readOnly && !preview && (
            <div className="flex items-center">
              <button type="button" aria-label="Отменить" title="Отменить · ⌘Z" disabled={!api.canUndo} onClick={api.undo} className="grid size-8 place-items-center rounded-10 text-ink-2 hover:bg-hover hover:text-ink disabled:pointer-events-none disabled:opacity-35">
                <Icon icon={Undo02Icon} size={17} />
              </button>
              <button type="button" aria-label="Повторить" title="Повторить · ⇧⌘Z" disabled={!api.canRedo} onClick={api.redo} className="grid size-8 place-items-center rounded-10 text-ink-2 hover:bg-hover hover:text-ink disabled:pointer-events-none disabled:opacity-35">
                <Icon icon={Redo02Icon} size={17} />
              </button>
            </div>
          )}

          <button
            type="button"
            aria-label="Предпросмотр"
            aria-pressed={preview}
            title={preview ? 'Вернуться к редактированию' : 'Предпросмотр — как увидит гражданин'}
            onClick={() => setPreview(!preview)}
            className={cn(
              'grid size-8 place-items-center rounded-10 transition-colors',
              preview ? 'bg-blue-tint text-blue-ink' : 'text-ink-2 hover:bg-hover hover:text-ink',
            )}
          >
            <Icon name="eye" size={18} />
          </button>

          {!preview && (lifecycle === 'published' && !record.foreignAgency ? (
            <Button onClick={() => { advance('new-version'); setToast({ message: 'Создана новая версия — черновик' }); }}>Создать новую версию</Button>
          ) : nextAction && !record.foreignAgency ? (
            <Button
              onClick={() => {
                // Every answer is read by its machine key: don't send a form with a broken one.
                const bad = keyProblems(draft);
                if (nextAction === 'submit' && bad.length) {
                  select({ kind: 'field', id: bad[0].id });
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
                {!readOnly && <MenuItem icon={<Icon name="upload" size={16} />} onSelect={() => { setDialog('import'); close(); }}>Импорт из JSON</MenuItem>}
                {lifecycle === 'review' && (
                  <>
                    <MenuSeparator />
                    <MenuItem icon={<Icon name="chev-l" size={16} />} onSelect={() => { setReason('return'); close(); }}>Вернуть в черновик</MenuItem>
                  </>
                )}
                {lifecycle === 'approved' && (
                  <>
                    <MenuSeparator />
                    <MenuItem danger icon={<Icon name="x" size={16} />} onSelect={() => { setReason('reject'); close(); }}>Отклонить форму</MenuItem>
                  </>
                )}
              </>
            )}
          </Menu>
        </div>
      </header>

      {/* ───────── Body ───────── */}
      <Workspace
        api={api}
        lang={lang}
        setLang={setLang}
        selection={selection}
        readOnly={readOnly}
        readOnlyNote={!readOnly ? undefined
          : record.foreignAgency ? 'Форма другого ведомства — только просмотр.'
            : lifecycle === 'published' ? 'Опубликованную версию менять нельзя. Создайте новую версию, чтобы внести правки.'
              : 'Форма на согласовании — правки закрыты до решения.'}
        preview={preview}
        onToast={setToast}
      />

      {/* ───────── Dialogs (from the original builder) ───────── */}
      <FormHistoryDialog open={dialog === 'history'} onClose={() => setDialog(null)} versions={versions} fields={flatFields(draft)} />
      <SchemaImportDialog
        open={dialog === 'import'}
        onClose={() => setDialog(null)}
        names={draft.names}
        onImport={(names, fields) => {
          api.replace({ ...draft, names, steps: [{ ...draft.steps[0], fields }, ...draft.steps.slice(1).map((s) => ({ ...s, fields: [] }))] });
          setDialog(null);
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
          setSel(null);
        }}
      />
      <ReasonDialog
        kind={reason}
        onClose={() => setReason(null)}
        onConfirm={() => {
          if (!reason) return;
          advance(reason);
          setToast({ message: reason === 'return' ? 'Форма возвращена в черновик' : 'Форма отклонена и возвращена в черновик' });
          setReason(null);
        }}
      />
      <Toast toast={toast} onDone={clearToast} />
    </div>
  );
}

function now() {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date());
}

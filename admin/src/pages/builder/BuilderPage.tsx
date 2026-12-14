/**
 * Figma page "Конструктор услуги" (78:3): 112:2 Новая услуга, 113:2 Открытие услуги (по умолчанию),
 * 114:2 Подтверждение данных, 115:2 Новые поля, 116:2 Доставка и оплата, 118:2 Проверка и подпись,
 * 119:2 Автоматические проверки, 120:2 Рассмотрение и ответственность, 121:2 Другая услуга — маршрут,
 * 170:2 Выдача документа.
 * Figma page "Low-Code" (78:4): 124:2 Новая форма — пустой конструктор, 125:2 Редактор формы (опубликованная).
 * Figma page "Модалки и меню" (78:7): 187:38 Ещё действия, 188:310 История версий, 189:310 Импорт JSON,
 * 190:310 Отправить форму на согласование.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useBlocker, useNavigate, useSearchParams } from 'react-router-dom';
import { ConfirmDialog, Icon } from '@/components';
import { fieldTypeDef } from '@/mocks/builder/fieldTypes';
import { getBuilderRecord } from '@/mocks/builder/records';
import type { BuilderKind, BuilderRecord, StageId } from '@/mocks/builder/types';
import { BuilderHeader, type HeaderAction } from './components/BuilderHeader';
import {
  FormHistoryDialog, LifecycleDialog, PaletteModal, ReasonDialog, SchemaImportDialog, Toast, lifecycleCopy, type LifecycleAction,
} from './components/BuilderDialogs';
import { LivePreview } from './components/LivePreview';
import { StagePipeline } from './components/StagePipeline';
import { StagePanel } from './stages/StagePanel';
import { useBuilder } from './useBuilder';

const serviceCitizen: StageId[] = ['confirm', 'fields', 'delivery', 'review'];
const serviceOffice: StageId[] = ['checks', 'route', 'issue'];
const formCitizen: StageId[] = ['confirm', 'fields', 'review'];

/** `/services/builder?serviceId=…&stage=…` (default: marriage registration), `?new=1` = empty builder. */
export function ServiceBuilderPage() {
  return <BuilderRoute kind="service" />;
}

/** `/forms/builder?formId=…&stage=…` (default: published criminal-record form), `?new=1` = empty form. */
export function FormBuilderPage() {
  return <BuilderRoute kind="form" />;
}

function BuilderRoute({ kind }: { kind: BuilderKind }) {
  const [params] = useSearchParams();
  const id = params.get(kind === 'service' ? 'serviceId' : 'formId');
  const isNew = params.get('new') === '1';
  const record = useMemo(() => getBuilderRecord(kind, id, isNew), [kind, id, isNew]);
  // Remount on record change so the editor state starts fresh.
  return <BuilderEditor key={`${kind}:${record.id}`} record={record} />;
}

function BuilderEditor({ record }: { record: BuilderRecord }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const api = useBuilder(record);
  const { draft, dirty, readOnly, lifecycle } = api;

  const citizen = record.kind === 'service' ? serviceCitizen : formCitizen;
  const office = record.kind === 'service' ? serviceOffice : [];
  const allStages = [...citizen, ...office];
  const requested = params.get('stage') as StageId | null;
  const stage: StageId = requested && allStages.includes(requested) ? requested : record.kind === 'form' ? 'confirm' : 'fields';

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [lifecycleAction, setLifecycleAction] = useState<LifecycleAction | null>(null);
  const [reason, setReason] = useState<'return' | 'reject' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  const setStage = (next: StageId) => {
    const p = new URLSearchParams(params);
    p.set('stage', next);
    setParams(p, { replace: true });
    document.getElementById('builder-scroll')?.scrollTo({ top: 0 });
  };

  // Unsaved-changes awareness (web-dev useServiceBuilderNavigation): block leaving the route, warn on unload.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [dirty]);

  // Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z outside text inputs.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || target.closest('input, textarea, select')) return;
      e.preventDefault();
      if (e.shiftKey) api.redo();
      else api.undo();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [api.undo, api.redo]);

  const isService = record.kind === 'service';
  const backToRegistry = isService && !record.isNew;
  const formName = draft.names.ru || draft.names.tj;
  const owner = formName || 'Форма заявления без названия';

  const save = () => {
    if (!draft.names.tj.trim() || !draft.names.ru.trim()) {
      if (!isService || record.isNew) {
        setToast('Введите название формы на таджикском и русском языках.');
        setStage('confirm');
        return;
      }
    }
    if (draft.fields.some((f) => f.type !== 'divider' && !f.label.ru.trim() && !f.label.tj.trim())) {
      setToast('Проверьте названия полей и текстовые блоки. Исправьте выделенные ошибки.');
      setStage('fields');
      return;
    }
    api.save();
    setToast('Черновик формы сохранён');
  };

  const nextAction: LifecycleAction | null =
    lifecycle === 'draft' ? 'submit' : lifecycle === 'review' ? 'approve' : lifecycle === 'approved' ? 'publish' : null;
  const showPrimary = isService || nextAction !== null;
  const primary = showPrimary
    ? {
        label: lifecycleCopy[nextAction ?? 'submit'].title,
        icon: 'arrow-ur' as const,
        disabled: record.foreignAgency || nextAction === null,
        onClick: () => nextAction && setLifecycleAction(nextAction),
      }
    : null;

  const actions: HeaderAction[] = [];
  if (api.savedForm) {
    actions.push({ id: 'history', icon: 'history', label: 'История версий', onSelect: () => setHistoryOpen(true) });
    actions.push({ id: 'server-preview', icon: 'arrow-ur', label: 'Серверный просмотр', onSelect: () => setToast('Открываем просмотр...') });
  }
  if (lifecycle === 'review') actions.push({ id: 'return', icon: 'chev-l', label: 'Вернуть форму в черновик', onSelect: () => setReason('return') });
  if (lifecycle === 'approved') actions.push({ id: 'reject', icon: 'x', label: 'Отклонить форму', danger: true, onSelect: () => setReason('reject') });

  const citizenIndex = citizen.indexOf(stage);
  const tariff = record.service ? { amount: record.service.tariff.amount, currency: record.service.tariff.currency } : null;

  return (
    // Interim full-screen layer: the builder replaces the app shell in Figma (no sidebar / top bar).
    // Mounted outside <AppShell> (see src/routes.tsx): the builder owns the whole viewport.
    <div id="builder-scroll" className="flex h-screen flex-col overflow-y-auto bg-bg">
      <BuilderHeader
        backLabel={backToRegistry ? 'Реестр' : 'Конструктор'}
        onBack={() => navigate(isService ? '/services' : '/forms')}
        nameLabel={isService && !record.isNew ? 'Название услуги' : 'Название формы'}
        nameValue={formName}
        namePlaceholder="Форма заявления без названия"
        nameReadOnly={readOnly || (isService && !record.isNew)}
        onNameChange={(v) => api.setNames({ ...draft.names, ru: v })}
        status={lifecycle === 'published' ? 'active' : record.status}
        showSave={isService || (lifecycle === 'draft' && (!api.savedForm || dirty))}
        saveDisabled={readOnly}
        onSave={save}
        primary={primary}
        actions={actions}
      />

      <div className="grid flex-1 grid-cols-[280px_minmax(0,1fr)_390px]">
        <div className="border-r border-line">
          <div className="sticky top-14">
            <StagePipeline citizen={citizen} office={office} active={stage} fieldCount={draft.fields.length} onChange={setStage} />
          </div>
        </div>

        <main
          id="builder-stage-panel"
          role="tabpanel"
          aria-labelledby={`builder-stage-tab-${stage}`}
          className="min-w-0 px-8 pb-[69px] pt-6"
        >
          <div className="mx-auto w-full max-w-[680px]">
            <StagePanel
              record={record}
              stage={stage}
              stageNumber={citizenIndex + 1}
              api={api}
              onOpenPalette={() => setPaletteOpen(true)}
              onOpenImport={() => setImportOpen(true)}
            />
          </div>
        </main>

        <div className="border-l border-line">
          <div className="sticky top-14 h-[calc(100vh-56px)]">
            <LivePreview
              stage={stage}
              citizenStages={citizen}
              names={draft.names}
              fields={draft.fields}
              layout={draft.layout}
              confirmationFields={draft.confirmationFields}
              tariff={tariff}
              isService={isService}
              onBack={() => citizenIndex > 0 && setStage(citizen[citizenIndex - 1])}
              onNext={() => citizenIndex < citizen.length - 1 && setStage(citizen[citizenIndex + 1])}
              onSubmit={() => setToast('Предпросмотр: заявление отправлено')}
            />
          </div>
        </div>
      </div>

      <PaletteModal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onAdd={(type) => {
          const field = api.addField(type);
          setPaletteOpen(false);
          if (field) setToast(`Поле добавлено: ${fieldTypeDef(type).label}`);
        }}
      />
      <SchemaImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        names={draft.names}
        onImport={(names, fields) => {
          api.replaceDraft({ ...draft, names, fields, layout: { ...draft.layout, display: 'single' }, sources: {}, rules: [] });
          if (lifecycle !== 'draft') api.advanceLifecycle('return');
          setImportOpen(false);
          setToast('Импортированная схема сохранена как черновик. Согласуйте и опубликуйте её перед привязкой.');
        }}
      />
      <FormHistoryDialog open={historyOpen} onClose={() => setHistoryOpen(false)} versions={api.versions} fields={draft.fields} />
      <LifecycleDialog
        action={lifecycleAction}
        owner={owner}
        fieldCount={draft.fields.length}
        onClose={() => setLifecycleAction(null)}
        onConfirm={() => {
          if (!lifecycleAction) return;
          if (dirty || !api.savedForm) api.save();
          api.advanceLifecycle(lifecycleAction);
          setToast(lifecycleCopy[lifecycleAction].success);
          setLifecycleAction(null);
        }}
      />
      <ReasonDialog
        kind={reason}
        onClose={() => setReason(null)}
        onConfirm={() => {
          if (!reason) return;
          api.advanceLifecycle(reason);
          setToast(reason === 'return' ? 'Форма возвращена в черновик' : 'Форма отклонена и возвращена в черновик');
          setReason(null);
        }}
      />
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        onConfirm={() => { api.discard(); blocker.proceed?.(); }}
        icon={<Icon name="info" size={24} />}
        title="Отменить несохранённые изменения?"
        description="Если продолжить, несохранённые изменения будут потеряны."
        confirmLabel="Отменить изменения"
      />
      <Toast message={toast} onDone={clearToast} />
    </div>
  );
}

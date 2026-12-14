import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button, Icon, Modal, StatusPill, Textarea, Tile } from '@/components';
import { cn } from '@/lib/cn';
import { fieldTypeDef, fieldTypes, L, empty } from '@/mocks/builder/fieldTypes';
import type { BuilderField, FieldType, FormVersion, LocalizedText } from '@/mocks/builder/types';
import { FormNameEditor } from './FormNameEditor';

/* ───────────── Palette: "Выберите тип поля" (web-dev PaletteModal; no Figma frame) ───────────── */

export function PaletteModal({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (type: FieldType) => void }) {
  const group = (g: 'citizen' | 'ekhizmat') => fieldTypes.filter((t) => t.group === g && t.type !== 'fragment');
  return (
    <Modal open={open} onClose={onClose} width={760} title="Выберите тип поля" description="Поле будет добавлено на шаг «Новые поля».">
      {(['citizen', 'ekhizmat'] as const).map((g) => (
        <section key={g} className={g === 'ekhizmat' ? 'pt-6' : undefined}>
          <h3 className="pb-3 text-12 text-ink-3">{g === 'citizen' ? 'Ввод гражданина' : 'Возможности eKhizmat'}</h3>
          <div className="grid grid-cols-4 gap-2">
            {group(g).map((t) => (
              <button
                key={t.type}
                type="button"
                onClick={() => onAdd(t.type)}
                className="flex flex-col items-start gap-2 rounded-14 border border-line-in bg-panel p-3 text-left transition-colors hover:border-line hover:bg-hover"
              >
                <Tile tone={t.type === 'source' ? 'green' : 'slate'} shape={t.type === 'source' ? 'circle' : 'soft'} size={34}>
                  <Icon name={t.icon} size={17} />
                </Tile>
                <b className="text-14 font-medium text-ink">{t.label}</b>
                <span className="text-12 text-ink-3">{t.description}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      <section className="pt-6">
        <h3 className="pb-2 text-12 text-ink-3">Готовые фрагменты</h3>
        <p className="text-13 text-ink-3">Опубликованных фрагментов пока нет.</p>
      </section>
    </Modal>
  );
}

/* ───────────── Figma 188:310 "История версий формы" ───────────── */

const versionStatus: Record<FormVersion['status'], string> = {
  draft: 'Черновик', inReview: 'На согласовании', approved: 'Согласовано', published: 'Опубликовано', archived: 'В архиве',
};

export function FormHistoryDialog({
  open, onClose, versions, fields,
}: { open: boolean; onClose: () => void; versions: FormVersion[]; fields: BuilderField[] }) {
  const [contract, setContract] = useState<number | null>(null);
  const current = versions[0]?.version ?? 1;
  return (
    <>
      <Modal open={open && contract === null} onClose={onClose} width={680} title="История версий формы" description="Просмотр версий, возвращённых эндпоинтом истории формы.">
        <div className="flex justify-end">
          <Button size="sm" variant="secondary" onClick={() => setContract(current)}>Контракт данных версии {current}</Button>
        </div>
        {versions.length === 0 ? (
          <div className="flex flex-col items-center gap-1 py-10 text-center">
            <p className="text-14 font-medium text-ink">История версий пуста</p>
            <p className="text-13 text-ink-3">Сервер не вернул историю версий для этой формы.</p>
          </div>
        ) : (
          <>
            <p role="status" className="pt-3 text-13 text-ink-3">Версий: {versions.length}</p>
            <ol className="flex max-h-[468px] flex-col gap-3 overflow-y-auto pt-3">
              {versions.map((v) => (
                <li key={v.version} className="rounded-14 border border-line bg-field p-4">
                  <div className="flex items-center justify-between">
                    <strong className="text-14 font-medium text-ink">Версия {v.version}</strong>
                    <StatusPill tone={v.status === 'published' ? 'green' : v.status === 'inReview' || v.status === 'approved' ? 'blue' : 'gray'}>
                      {versionStatus[v.status]}
                    </StatusPill>
                  </div>
                  <dl className="grid grid-cols-[131px_minmax(0,1fr)] gap-x-3 gap-y-2 pt-3 text-13">
                    <dt className="text-ink-3">Изменено</dt>
                    <dd className="text-ink">{v.changedAt}</dd>
                    <dt className="text-ink-3">Автор</dt>
                    <dd className="text-ink">{v.actor}</dd>
                  </dl>
                  {v.note && <p className="pt-2 text-13 text-ink-2">{v.note}</p>}
                  <div className="flex justify-end pt-3">
                    <Button size="sm" variant="secondary" onClick={() => setContract(v.version)}>Контракт данных</Button>
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </Modal>
      <DataContractDialog open={open && contract !== null} version={contract ?? current} fields={fields} onClose={() => setContract(null)} />
    </>
  );
}

/** "Контракт данных · версия N" (web-dev FormDataContractDialog) — read-only field contract. */
function DataContractDialog({ open, version, fields, onClose }: { open: boolean; version: number; fields: BuilderField[]; onClose: () => void }) {
  const data = fields.filter((f) => !['static-text', 'divider'].includes(f.type));
  return (
    <Modal
      open={open}
      onClose={onClose}
      width={680}
      title={`Контракт данных · версия ${version}`}
      description="Схема данных, которые форма этой версии принимает и передаёт. Только для чтения."
    >
      <dl className="grid grid-cols-[160px_minmax(0,1fr)] gap-x-3 pb-3 text-13">
        <dt className="text-ink-3">Стандарт схемы</dt>
        <dd className="text-ink">JSON Schema 2020-12</dd>
      </dl>
      <p className="pb-1.5 text-13 font-medium text-ink">Поля контракта данных</p>
      <ul className="max-h-[420px] overflow-y-auto rounded-14 border border-line">
        {data.map((f, i) => (
          <li key={f.id} className={cn('flex items-center gap-3 px-4 py-2.5', i > 0 && 'border-t border-line-in')}>
            <code className="w-[110px] shrink-0 truncate text-12 text-ink-2">{f.key}</code>
            <span className="min-w-0 flex-1 truncate text-13 text-ink">{f.label.ru}</span>
            <span className="shrink-0 text-12 text-ink-3">{fieldTypeDef(f.type).label}</span>
            <span className={cn('shrink-0 text-12', f.required ? 'text-ink-2' : 'text-ink-3')}>{f.required ? 'обязательно' : 'необязательно'}</span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

/* ───────────── Figma 189:310 "Импорт схемы формы" ───────────── */

type FormioComponent = { type?: string; key?: string; label?: string; validate?: { required?: boolean }; components?: FormioComponent[]; columns?: { components?: FormioComponent[] }[]; data?: { values?: { label?: string; value?: string }[] } };

const formioTypeMap: Record<string, FieldType> = {
  textfield: 'text', textarea: 'textarea', number: 'number', email: 'email', phoneNumber: 'phone', time: 'time',
  select: 'select', selectboxes: 'checkboxes', radio: 'segment', datetime: 'date', day: 'date', file: 'file',
  address: 'address', checkbox: 'consent', content: 'static-text', htmlelement: 'static-text',
};

/** Flatten a Form.io schema into builder fields; throws when it is not a schema object. */
export function parseFormio(json: unknown): BuilderField[] {
  if (!json || typeof json !== 'object' || !Array.isArray((json as { components?: unknown }).components)) {
    throw new Error('invalid');
  }
  const out: BuilderField[] = [];
  const walk = (list: FormioComponent[]) => {
    for (const c of list) {
      if (c.type === 'button') continue;
      const nested = [...(c.components ?? []), ...(c.columns ?? []).flatMap((col) => col.components ?? [])];
      if (nested.length && !formioTypeMap[c.type ?? '']) { walk(nested); continue; }
      const type = formioTypeMap[c.type ?? ''] ?? 'text';
      const key = c.key || `field-${out.length + 1}`;
      const label = c.label || key;
      out.push({
        id: `field-${out.length + 1}`,
        key,
        type,
        label: L(label, label, label),
        placeholder: empty(),
        help: empty(),
        required: Boolean(c.validate?.required),
        options: (c.data?.values ?? []).map((v, i) => ({ value: v.value || `option-${i + 1}`, label: L(v.label ?? '', v.label ?? '', v.label ?? '') })),
      });
    }
  };
  walk((json as { components: FormioComponent[] }).components);
  return out;
}

export function SchemaImportDialog({
  open, onClose, names, onImport,
}: { open: boolean; onClose: () => void; names: LocalizedText; onImport: (names: LocalizedText, fields: BuilderField[]) => void }) {
  const [draftNames, setDraftNames] = useState(names);
  const [file, setFile] = useState<{ name: string; fields: BuilderField[] } | null>(null);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) { setDraftNames(names); setFile(null); setError(''); }
  }, [open, names]);

  async function pick(f: File | undefined) {
    if (!f) return;
    setError('');
    try {
      setFile({ name: f.name, fields: parseFormio(JSON.parse(await f.text())) });
    } catch {
      setFile(null);
      setError('Не удалось прочитать JSON-объект. Выберите корректный файл JSON Form.io.');
    }
  }

  const namesOk = draftNames.tj.trim() && draftNames.ru.trim();

  return (
    <Modal
      open={open}
      onClose={onClose}
      width={800}
      title="Импорт схемы формы"
      description="Укажите названия формы, выберите исходный JSON Form.io, затем проверьте и сохраните черновик. Схема сохраняется целиком. Согласование, публикация и привязка выполняются отдельно. Локальные изменения полей будут заменены."
    >
      <div className="flex flex-col gap-4">
        <FormNameEditor names={draftNames} onChange={setDraftNames} />
        <div className="flex flex-col gap-2">
          <p className="text-13 font-medium text-ink">Файл JSON Form.io</p>
          <div className="flex items-center gap-3 rounded-18 border border-line p-4">
            <Button size="sm" variant="secondary" icon={<Icon name="upload" size={18} />} onClick={() => input.current?.click()}>
              {file ? 'Заменить файл' : 'Выбрать JSON-файл'}
            </Button>
            <span role="status" className="truncate text-13 text-ink-2">{file ? file.name : 'Файл не выбран'}</span>
            <input ref={input} type="file" accept=".json,application/json" className="sr-only" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
          {error ? (
            <p role="alert" className="text-13 text-red-ink">{error}</p>
          ) : (
            <p className="text-13 text-ink-3">Схема Form.io в формате .json.</p>
          )}
        </div>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>Закрыть</Button>
          <Button
            variant={file && namesOk ? 'primary' : 'secondary'}
            disabled={!file || !namesOk}
            className="disabled:text-ink-3 disabled:opacity-100"
            onClick={() => file && onImport(draftNames, file.fields)}
          >
            Проверить и сохранить черновик
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/* ───────────── Figma 190:310 "Отправить форму на согласование" (+ approve / publish) ───────────── */

export type LifecycleAction = 'submit' | 'approve' | 'publish';

export const lifecycleCopy: Record<LifecycleAction, { title: string; description: string; result: string; success: string }> = {
  submit: {
    title: 'Отправить форму на согласование',
    description: 'Черновик будет заблокирован на время проверки полей и контракта данных.',
    result: 'Версия формы на согласовании',
    success: 'Форма отправлена на согласование',
  },
  approve: {
    title: 'Согласовать форму',
    description: 'Подтвердите готовность проверенной версии к публикации.',
    result: 'Согласованная версия формы',
    success: 'Форма согласована',
  },
  publish: {
    title: 'Опубликовать форму',
    description: 'Опубликовать согласованную неизменяемую версию и затем обновить привязку услуги.',
    result: 'Неизменяемая опубликованная версия',
    success: 'Форма опубликована',
  },
};

export function LifecycleDialog({
  action, owner, fieldCount, onClose, onConfirm,
}: { action: LifecycleAction | null; owner: string; fieldCount: number; onClose: () => void; onConfirm: () => void }) {
  const titleId = useId();
  useEffect(() => {
    if (!action) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [action, onClose]);
  if (!action) return null;
  const copy = lifecycleCopy[action];

  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center p-6">
      <div className="fixed inset-0 bg-scrim backdrop-blur-[8px] animate-[fade_.2s_var(--ease)]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex w-full max-w-[380px] flex-col rounded-18 bg-panel px-6 pb-6 pt-6 shadow-[0_12px_18px_rgb(0_0_0/10%),0_2px_4px_rgb(0_0_0/5%)] animate-[pop_.2s_var(--ease)]"
      >
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center text-green-solid">
            <Icon name="arrow-ur" size={18} />
          </span>
          <div className="min-w-0">
            <h2 id={titleId} className="pr-6 text-16 font-medium text-ink">{copy.title}</h2>
            <p className="pt-0.5 text-13 text-ink-3">{copy.description}</p>
          </div>
        </div>
        <div className="py-4">
          <div className="overflow-hidden rounded-18 bg-panel">
            <SummaryRow k="Владелец" v={owner} />
            <SummaryRow k="Поля" v={String(fieldCount)} border />
            <SummaryRow k="Результат" v={copy.result} border />
          </div>
        </div>
        <button type="button" autoFocus onClick={onConfirm} className="h-8 rounded-pill bg-blue px-4 text-13 font-medium text-white hover:bg-blue-hover">
          {copy.title}
        </button>
        <button type="button" onClick={onClose} className="mt-2 h-8 rounded-pill px-4 text-13 font-medium text-blue-ink hover:bg-hover">
          Отмена
        </button>
        <button type="button" onClick={onClose} aria-label="Закрыть" className="absolute right-3.5 top-3.5 grid size-8 place-items-center rounded-10 text-ink-2 hover:bg-hover">
          <Icon name="x" size={18} />
        </button>
      </div>
    </div>,
    document.body,
  );
}

function SummaryRow({ k, v, border }: { k: string; v: string; border?: boolean }) {
  return (
    <div className={cn('flex items-start justify-between gap-4 px-4 py-3', border && 'border-t border-line-in')}>
      <span className="text-13 text-ink-3">{k}</span>
      <span className="max-w-[210px] text-right text-13 text-ink">{v}</span>
    </div>
  );
}

/* ───────────── Return / reject with a reason (formLifecycle.reasonDialog) ───────────── */

export function ReasonDialog({
  kind, onClose, onConfirm,
}: { kind: 'return' | 'reject' | null; onClose: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  useEffect(() => { if (kind) { setReason(''); setTouched(false); } }, [kind]);
  const invalid = touched && !reason.trim();
  return (
    <Modal
      open={kind !== null}
      onClose={onClose}
      width={560}
      title={kind === 'reject' ? 'Отклонить согласованную форму' : 'Вернуть форму в черновик'}
      description={kind === 'reject' ? 'Укажите, почему форму нельзя публиковать.' : 'Укажите, что редактор формы должен исправить.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Отмена</Button>
          <Button
            variant={kind === 'reject' ? 'danger' : 'primary'}
            onClick={() => { setTouched(true); if (reason.trim()) onConfirm(reason.trim()); }}
          >
            Подтвердить
          </Button>
        </>
      }
    >
      <label className="flex flex-col">
        <span className="pb-1.5 text-13 font-medium text-ink">Причина</span>
        <Textarea value={reason} maxLength={2000} aria-invalid={invalid} onChange={(e) => setReason(e.target.value)} className={cn(invalid && 'ring-2 ring-red')} />
        <span className={cn('pt-2 text-13', invalid ? 'text-red-ink' : 'text-ink-3')}>
          {invalid ? 'Укажите причину.' : 'Обязательно. Не более 2 000 символов.'}
        </span>
      </label>
    </Modal>
  );
}

/* ───────────── Toast ───────────── */

export function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return;
    const t = window.setTimeout(onDone, 3200);
    return () => window.clearTimeout(t);
  }, [message, onDone]);
  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'pointer-events-none fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 max-w-[560px] rounded-18 bg-ink px-4 py-2.5 text-center text-13 text-white shadow-veil transition-[opacity,transform] duration-200 ease-ui',
        message ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0',
      )}
    >
      {message}
    </div>,
    document.body,
  );
}

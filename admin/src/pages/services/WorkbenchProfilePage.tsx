/** Figma 107:2 — Услуги / Рабочий профиль услуги (Кабинет ведомства) */
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button, Field, Icon, Input, Page, Select, StatusPill, Textarea } from '@/components';
import { cn } from '@/lib/cn';
import { blockDefaults, decisionForms, workbenchCapabilities as caps, type BlockId, type Localized } from '@/mocks/services/workbench';
import { ArrowDown02Icon, ArrowUp02Icon } from '@hugeicons/core-free-icons';
import { Note } from './components/WizardParts';

type Block = { blockId: BlockId; title: Localized; visibleToRoles: string };
type Clarification = { enabled: boolean; mode: 'SELECTED_FIELDS' | 'ALLOW_GENERAL_REQUEST'; allowedFields: string; reasons: Localized[] };
type Profile = {
  blocks: Block[];
  disabledActions: string[];
  decisionFormId: string | null;
  clarification: Clarification;
};
type Status = 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'PUBLISHED';

const statusLabels: Record<Status, string> = {
  DRAFT: 'Черновая редакция', IN_REVIEW: 'На согласовании', APPROVED: 'Согласован', PUBLISHED: 'Опубликованная редакция',
};

const newBlock = (id: BlockId): Block => {
  const { label: _label, ...title } = blockDefaults[id];
  return { blockId: id, title, visibleToRoles: '' };
};

const initialProfile: Profile = {
  blocks: caps.mandatoryBlocks.map(newBlock),
  disabledActions: [],
  decisionFormId: null,
  clarification: { enabled: false, mode: 'SELECTED_FIELDS', allowedFields: '', reasons: [] },
};

/** Local undo/redo stack (EditorHistoryControls). */
function useHistory<T>(initial: T) {
  const [state, setState] = useState({ past: [] as T[], present: initial, future: [] as T[] });
  return {
    value: state.present,
    set: (next: T) => setState((s) => ({ past: [...s.past, s.present], present: next, future: [] })),
    reset: (next: T) => setState({ past: [], present: next, future: [] }),
    undo: () => setState((s) => (s.past.length ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1]!, future: [s.present, ...s.future] } : s)),
    redo: () => setState((s) => (s.future.length ? { past: [...s.past, s.present], present: s.future[0]!, future: s.future.slice(1) } : s)),
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  };
}

export function WorkbenchProfilePage() {
  const { serviceId = '' } = useParams();
  const editor = useHistory<Profile>(initialProfile);
  const [saved, setSaved] = useState<{ profile: Profile; version: number; status: Status } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [issues, setIssues] = useState<string[]>([]);
  const value = editor.value;

  const dirty = JSON.stringify(value) !== JSON.stringify(saved?.profile ?? initialProfile);
  const editable = !saved || saved.status === 'DRAFT' || saved.status === 'PUBLISHED';

  const update = (next: Profile) => {
    editor.set(next);
    setNotice(null);
    setIssues([]);
  };

  function validate(): string[] {
    const found: string[] = [];
    value.blocks.forEach((b) => {
      if (!b.title.tg.trim() || !b.title.ru.trim()) found.push(`Блок «${blockDefaults[b.blockId].label}»: заполните название на таджикском и русском языках.`);
    });
    if (value.decisionFormId === '') found.push('Выберите опубликованную форму решения или отключите привязку.');
    setIssues(found);
    if (!found.length) setNotice('Проверка пройдена. Предупреждения не блокируют сохранение.');
    return found;
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (validate().length) return;
    const version = saved ? (saved.status === 'PUBLISHED' ? saved.version + 1 : saved.version) : 1;
    setSaved({ profile: value, version, status: 'DRAFT' });
    editor.reset(value);
    setNotice('Черновик сохранён.');
  }

  const transition = (status: Status) => saved && setSaved({ ...saved, status });

  return (
    <Page className="pt-6">
      <Link
        to={`/review/${encodeURIComponent(serviceId)}`}
        className="mt-5 inline-flex items-center gap-1.5 rounded-10 py-2 pl-1 pr-2.5 text-13 text-ink-2 transition-colors hover:bg-hover hover:text-ink"
      >
        <Icon name="chev-l" size={16} />
        К услуге
      </Link>

      <header className="pt-4">
        <h1 className="h1 text-ink">Кабинет ведомства</h1>
        <p className="pt-1 text-13 text-ink">Настройте карточку заявления и действия сотрудников для этой услуги.</p>
      </header>

      <div className="flex items-center gap-3 pt-4 text-13 text-ink">
        {saved ? (
          <>
            <StatusPill tone={saved.status === 'PUBLISHED' ? 'green' : saved.status === 'DRAFT' ? 'gray' : 'blue'}>{statusLabels[saved.status]}</StatusPill>
            <span className="text-13 text-ink-2">Версия {saved.version}</span>
          </>
        ) : (
          <p>У услуги ещё нет профиля кабинета. Создайте черновик.</p>
        )}
      </div>
      <p className="pt-4 text-13 text-ink">Опубликованный профиль включается в новую ревизию услуги. Для применения нужны новый релиз и его развёртывание.</p>
      {!editable && <p className="pt-2 text-13 text-ink-3">Режим просмотра. Изменение недоступно для текущего статуса или ваших прав.</p>}

      <form onSubmit={submit} className="mt-5 flex flex-col gap-4 rounded-18 border border-line-in bg-panel p-4">
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" disabled={!editor.canUndo || !editable} onClick={editor.undo}>Отменить правку</Button>
          <Button size="sm" variant="secondary" disabled={!editor.canRedo || !editable} onClick={editor.redo}>Повторить правку</Button>
        </div>

        <fieldset disabled={!editable} className="flex flex-col gap-5">
          <BlocksEditor value={value} onChange={update} />
          <ActionsEditor value={value} onChange={update} />
          <DecisionEditor value={value} onChange={update} />
          <ClarificationEditor value={value} onChange={update} />
        </fieldset>

        {issues.length > 0 && (
          <Note tone="warn" role="alert">
            <ul className="list-disc pl-4">{issues.map((i) => <li key={i}>{i}</li>)}</ul>
          </Note>
        )}
        {notice && <p role="status" className="text-13 text-green">{notice}</p>}

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => { setNotice(null); validate(); }}>Проверить</Button>
          {editable && <Button type="submit" disabled={Boolean(saved) && !dirty}>Сохранить черновик</Button>}
        </div>
      </form>

      {saved && (
        <section className="mt-5 flex flex-col gap-4 rounded-18 border border-line-in bg-panel p-4">
          <h2 className="h2 text-ink">Согласование и публикация</h2>
          {dirty && <p className="text-13 text-ink-3">Сначала сохраните изменения и загрузите актуальную версию.</p>}
          <div className="flex gap-2">
            {saved.status === 'DRAFT' && <Button disabled={dirty} onClick={() => transition('IN_REVIEW')}>Отправить на проверку</Button>}
            {saved.status === 'IN_REVIEW' && <Button disabled={dirty} onClick={() => transition('APPROVED')}>Согласовать</Button>}
            {saved.status === 'APPROVED' && <Button disabled={dirty} onClick={() => transition('PUBLISHED')}>Опубликовать</Button>}
            {(saved.status === 'IN_REVIEW' || saved.status === 'APPROVED') && (
              <Button variant="secondary" disabled={dirty} onClick={() => transition('DRAFT')}>Вернуть на доработку</Button>
            )}
          </div>
          <p className="text-13 text-ink-3">Автор, согласующий и публикующий должны быть разными сотрудниками.</p>
        </section>
      )}
    </Page>
  );
}

/* ── Sections ─────────────────────────────────────────────────────────── */

function Section({ title, help, children }: { title: string; help?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="h2 text-ink">{title}</h2>
      {help && <p className="-mt-2 text-13 text-ink-3">{help}</p>}
      {children}
    </section>
  );
}

type EditorProps = { value: Profile; onChange: (v: Profile) => void };

function Titles({ prefix, value, onChange }: { prefix: string; value: Localized; onChange: (v: Localized) => void }) {
  return (
    <div className="grid grid-cols-3 gap-4">
      {(['tg', 'ru', 'en'] as const).map((lang) => (
        <Field key={lang} htmlFor={`${prefix}-${lang}`} label={`Название · ${lang === 'tg' ? 'TJ' : lang.toUpperCase()}${lang !== 'en' ? ' *' : ''}`}>
          <Input id={`${prefix}-${lang}`} value={value[lang]} required={lang !== 'en'} onChange={(e) => onChange({ ...value, [lang]: e.target.value })} />
        </Field>
      ))}
    </div>
  );
}

function MoveButton({ dir, disabled, onClick, label }: { dir: 'up' | 'down'; disabled: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-8 w-10 place-items-center rounded-10 bg-panel shadow-raised hover:bg-field-on-panel text-ink transition-colors disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-panel"
    >
      <Icon icon={dir === 'up' ? ArrowUp02Icon : ArrowDown02Icon} size={14} />
    </button>
  );
}

function BlocksEditor({ value, onChange }: EditorProps) {
  const available = caps.blocks.filter((id) => !value.blocks.some((b) => b.blockId === id));
  const setBlock = (i: number, patch: Partial<Block>) =>
    onChange({ ...value, blocks: value.blocks.map((b, j) => (j === i ? { ...b, ...patch } : b)) });
  const move = (i: number, d: number) => {
    const blocks = [...value.blocks];
    const [b] = blocks.splice(i, 1);
    blocks.splice(i + d, 0, b!);
    onChange({ ...value, blocks });
  };

  return (
    <Section title="Блоки карточки заявления" help="Порядок блоков задаёт их отображение. Видимость по ролям не заменяет проверку прав на сервере.">
      {value.blocks.map((b, i) => {
        const label = blockDefaults[b.blockId].label;
        const mandatory = caps.mandatoryBlocks.includes(b.blockId);
        return (
          <fieldset key={b.blockId} className="flex flex-col gap-4 rounded-18 border border-line px-4 pb-4 pt-2">
            <legend className="px-0 text-14 font-medium text-ink">{label}</legend>
            <div className="flex items-center gap-3">
              <MoveButton dir="up" label={`Переместить вверх · ${label}`} disabled={i === 0} onClick={() => move(i, -1)} />
              <MoveButton dir="down" label={`Переместить вниз · ${label}`} disabled={i === value.blocks.length - 1} onClick={() => move(i, 1)} />
              {mandatory ? (
                <span className="text-13 text-ink-3">Обязательно</span>
              ) : (
                <Button
                  size="sm"
                  variant="danger-soft"
                  icon={<Icon name="trash" size={15} />}
                  onClick={() => onChange({ ...value, blocks: value.blocks.filter((_, j) => j !== i) })}
                >
                  Удалить
                </Button>
              )}
            </div>
            <Titles prefix={`block-${b.blockId}`} value={b.title} onChange={(title) => setBlock(i, { title })} />
            <Field
              htmlFor={`roles-${b.blockId}`}
              label="Видимость для ролей"
              hint="Коды ролей АРМ через запятую. Пусто — без дополнительного ограничения видимости. Допустимые роли проверяет сервер."
            >
              <Input id={`roles-${b.blockId}`} value={b.visibleToRoles} onChange={(e) => setBlock(i, { visibleToRoles: e.target.value })} />
            </Field>
          </fieldset>
        );
      })}
      {available.length > 0 && (
        <Select
          aria-label="Добавить блок"
          className="w-full"
          value=""
          onChange={(e) => onChange({ ...value, blocks: [...value.blocks, newBlock(e.target.value as BlockId)] })}
        >
          <option value="" disabled>Добавить блок</option>
          {available.map((id) => <option key={id} value={id}>{blockDefaults[id].label}</option>)}
        </Select>
      )}
    </Section>
  );
}

function CheckRow({ checked, disabled, onChange, children }: { checked: boolean; disabled?: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className={cn('flex items-center gap-3 text-13 text-ink', disabled ? 'cursor-default' : 'cursor-pointer')}>
      <input
        type="checkbox"
        checked={checked}
        // Mandatory actions stay checked: rendered as a faded blue tick (Figma), not the grey native disabled box.
        aria-disabled={disabled || undefined}
        onChange={(e) => !disabled && onChange(e.target.checked)}
        className={cn('size-5 shrink-0 accent-[var(--blue)]', disabled && 'pointer-events-none opacity-50')}
      />
      <span>{children}</span>
    </label>
  );
}

function ActionsEditor({ value, onChange }: EditorProps) {
  return (
    <Section title="Доступные действия">
      <div className="flex flex-col gap-4">
        {caps.actions.map((a) => (
          <CheckRow
            key={a.id}
            disabled={!a.restrictable}
            checked={!value.disabledActions.includes(a.id)}
            onChange={(on) =>
              onChange({
                ...value,
                disabledActions: on ? value.disabledActions.filter((id) => id !== a.id) : [...value.disabledActions, a.id],
              })
            }
          >
            {a.label}
            {!a.restrictable && ' · Обязательно'}
          </CheckRow>
        ))}
      </div>
    </Section>
  );
}

function DecisionEditor({ value, onChange }: EditorProps) {
  return (
    <Section title="Форма решения" help="Выберите опубликованную форму решения. В профиле закрепляется её точная версия; совместимость проверяет сервер.">
      <CheckRow checked={value.decisionFormId !== null} onChange={(on) => onChange({ ...value, decisionFormId: on ? '' : null })}>
        Привязать форму решения
      </CheckRow>
      {value.decisionFormId !== null && (
        <Field label="Выберите опубликованную форму решения" htmlFor="decision-form">
          <Select id="decision-form" value={value.decisionFormId} onChange={(e) => onChange({ ...value, decisionFormId: e.target.value })}>
            <option value="" disabled>Выберите опубликованную форму решения</option>
            {decisionForms.map((f) => <option key={f.id} value={f.id}>{f.name} · версия {f.version}</option>)}
          </Select>
        </Field>
      )}
    </Section>
  );
}

function ClarificationEditor({ value, onChange }: EditorProps) {
  const c = value.clarification;
  const set = (patch: Partial<Clarification>) => onChange({ ...value, clarification: { ...c, ...patch } });
  return (
    <Section title="Уточнение заявления">
      <CheckRow checked={c.enabled} onChange={(enabled) => set({ enabled })}>Разрешить запрос уточнения</CheckRow>
      {c.enabled && (
        <>
          <Field label="Режим уточнения" htmlFor="clarification-mode">
            <Select id="clarification-mode" value={c.mode} onChange={(e) => set({ mode: e.target.value as Clarification['mode'] })}>
              <option value="SELECTED_FIELDS">Только выбранные поля</option>
              <option value="ALLOW_GENERAL_REQUEST">Разрешить общий запрос</option>
            </Select>
          </Field>
          {c.mode === 'ALLOW_GENERAL_REQUEST' && (
            <Note>Общий запрос может не содержать полей. Совместимость с процессом проверяется при публикации.</Note>
          )}
          <Field
            label="Поля для уточнения"
            htmlFor="clarification-fields"
            hint={`Машинные ключи формы, по одному в строке. Не более ${caps.limits.maxAllowedFields}. Сервер исключает защищённые поля.`}
          >
            <Textarea id="clarification-fields" value={c.allowedFields} onChange={(e) => set({ allowedFields: e.target.value })} />
          </Field>
          <h3 className="h3 text-ink">Шаблоны причин</h3>
          {c.reasons.map((r, i) => (
            <fieldset key={i} className="flex flex-col gap-4 rounded-18 border border-line px-4 pb-4 pt-2">
              <legend className="text-14 font-medium text-ink">Причина {i + 1}</legend>
              <Titles prefix={`reason-${i}`} value={r} onChange={(next) => set({ reasons: c.reasons.map((x, j) => (j === i ? next : x)) })} />
              <div>
                <Button size="sm" variant="danger-soft" onClick={() => set({ reasons: c.reasons.filter((_, j) => j !== i) })}>Удалить</Button>
              </div>
            </fieldset>
          ))}
          <div>
            <Button
              variant="secondary"
              disabled={c.reasons.length >= caps.limits.maxReasonTemplates}
              onClick={() => set({ reasons: [...c.reasons, { tg: '', ru: '', en: '' }] })}
            >
              Добавить причину
            </Button>
          </div>
        </>
      )}
    </Section>
  );
}

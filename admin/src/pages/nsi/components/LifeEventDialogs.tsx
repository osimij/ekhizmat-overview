import { useId, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button, Field, Icon, Input, Modal, Textarea, TextField } from '@/components';
import { serviceOptions, type LifeEvent } from '@/mocks/nsi/lifeEvents';
import { fieldInvalid } from './formStyles';
import {
  emptyLifeEventInput, lifeEventInputFrom, normalizeServiceIds, serviceIdsChanged, validateLifeEvent,
  type LifeEventErrors, type LifeEventField, type LifeEventInput,
} from './lifeEventModel';
import { DialogActions, Notice, SummaryBox } from './ui';
import { usePending } from './usePending';

const nameFields = [
  { field: 'nameTg', label: 'Название на таджикском', placeholder: 'Например: Таваллуди кӯдак' },
  { field: 'nameRu', label: 'Название на русском', placeholder: 'Например: Рождение ребёнка' },
  { field: 'nameEn', label: 'Название на английском', placeholder: 'Например: Birth of a child' },
] as const;
const descriptionFields = [
  { field: 'descriptionTg', label: 'Описание на таджикском', placeholder: 'Кратко опишите жизненную ситуацию на таджикском' },
  { field: 'descriptionRu', label: 'Описание на русском', placeholder: 'Кратко опишите жизненную ситуацию на русском' },
  { field: 'descriptionEn', label: 'Описание на английском', placeholder: 'Кратко опишите жизненную ситуацию на английском' },
] as const;

/** Localized names / descriptions / icon / order — original AdminLifeEventFields. */
function LifeEventFields({
  input, errors, disabled, onChange,
}: { input: LifeEventInput; errors: LifeEventErrors; disabled: boolean; onChange: (f: LifeEventField, v: string) => void }) {
  const idp = useId();
  return (
    <>
      <div className="grid grid-cols-3 gap-4">
        {nameFields.map((f) => (
          <TextField
            key={f.field}
            label={f.label}
            placeholder={f.placeholder}
            required
            disabled={disabled}
            value={input[f.field]}
            onChange={(e) => onChange(f.field, e.target.value)}
            error={errors[f.field]}
            aria-invalid={errors[f.field] ? true : undefined}
            className={fieldInvalid}
          />
        ))}
      </div>
      <div className="flex flex-col gap-6">
        {descriptionFields.map((f) => (
          <Field key={f.field} label={f.label} htmlFor={`${idp}-${f.field}`} error={errors[f.field]} className={fieldInvalid}>
            <Textarea
              id={`${idp}-${f.field}`}
              rows={3}
              required
              placeholder={f.placeholder}
              disabled={disabled}
              value={input[f.field]}
              onChange={(e) => onChange(f.field, e.target.value)}
              aria-invalid={errors[f.field] ? true : undefined}
              className="min-h-[104px]! py-3!"
            />
          </Field>
        ))}
      </div>
      <div className="grid grid-cols-[2fr_1fr] gap-4">
        <TextField
          label="Код иконки"
          placeholder="Например: baby"
          required
          disabled={disabled}
          value={input.icon}
          onChange={(e) => onChange('icon', e.target.value)}
          error={errors.icon}
          aria-invalid={errors.icon ? true : undefined}
          className={fieldInvalid}
        />
        <TextField
          label="Порядок показа"
          placeholder="Например: 10"
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          required
          disabled={disabled}
          value={input.sortOrder}
          onChange={(e) => onChange('sortOrder', e.target.value)}
          error={errors.sortOrder}
          aria-invalid={errors.sortOrder ? true : undefined}
          className={fieldInvalid}
        />
      </div>
    </>
  );
}

/**
 * Figma 172:367 (Создание жизненной ситуации) / 173:367 (Изменение жизненной ситуации).
 * Logic: web-dev AdminLifeEventCreateDialog / AdminLifeEventEditDialog.
 */
export function LifeEventFormDialog({
  mode, lifeEvent, existingCodes, suggestedSortOrder = 1, unavailableSortOrders, onClose, onSubmit,
}: {
  mode: 'create' | 'edit';
  lifeEvent?: LifeEvent;
  existingCodes?: ReadonlySet<string>;
  suggestedSortOrder?: number;
  unavailableSortOrders: ReadonlySet<number>;
  onClose: () => void;
  onSubmit: (input: LifeEventInput) => void;
}) {
  const editing = mode === 'edit';
  const [input, setInput] = useState<LifeEventInput>(() =>
    lifeEvent ? lifeEventInputFrom(lifeEvent) : emptyLifeEventInput(suggestedSortOrder),
  );
  const [submitted, setSubmitted] = useState(false);
  const { pending, run } = usePending();
  const validate = () => validateLifeEvent(input, unavailableSortOrders, { checkCode: !editing, existingCodes });
  const errors = submitted ? validate() : {};
  const set = (f: LifeEventField, v: string) => setInput((cur) => ({ ...cur, [f]: v }));
  const close = () => !pending && onClose();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(validate()).length > 0 || pending) return;
    run(() => onSubmit(input));
  };

  return (
    <Modal
      open
      onClose={close}
      width={860}
      title={editing ? 'Изменение жизненной ситуации' : 'Создание жизненной ситуации'}
      description={
        editing
          ? `Обновите локализованный контент и параметры отображения для ${lifeEvent!.code}.`
          : 'Добавьте локализованный контент и параметры отображения. Услуги можно связать после создания.'
      }
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-6">
        {editing ? (
          <div className="-mb-5 flex items-center gap-2">
            <span className="text-12 text-ink-3">Код</span>
            <code className="rounded-10 bg-field px-[7px] py-[3px] font-mono text-11 text-ink-2">{lifeEvent!.code}</code>
          </div>
        ) : (
          <TextField
            label="Код"
            placeholder="Например: child-birth"
            autoComplete="off"
            required
            disabled={pending}
            value={input.code}
            onChange={(e) => set('code', e.target.value)}
            error={errors.code}
            hint="Используйте строчные латинские буквы, цифры и одиночные дефисы."
            aria-invalid={errors.code ? true : undefined}
            className={fieldInvalid}
          />
        )}

        <LifeEventFields input={input} errors={errors} disabled={pending} onChange={set} />

        <Notice tone="blue">
          {editing
            ? `Связанные услуги (${lifeEvent!.serviceIds.length}) сохраняются при обновлении и управляются отдельно.`
            : 'Жизненная ситуация будет создана без связанных услуг.'}
        </Notice>

        <DialogActions className="-mt-5">
          <Button variant="secondary" disabled={pending} onClick={close}>Отмена</Button>
          <Button type="submit" disabled={pending} aria-busy={pending}>
            {editing ? (pending ? 'Сохранение…' : 'Сохранить') : pending ? 'Создание…' : 'Создать'}
          </Button>
        </DialogActions>
      </form>
    </Modal>
  );
}

/** Figma 174:367 — Удаление жизненной ситуации. */
export function LifeEventDeleteDialog({
  lifeEvent, onClose, onConfirm,
}: { lifeEvent: LifeEvent; onClose: () => void; onConfirm: () => void }) {
  const { pending, run } = usePending();
  const count = lifeEvent.serviceIds.length;
  return (
    <Modal
      open
      onClose={() => !pending && onClose()}
      width={600}
      title="Удаление жизненной ситуации"
      description="Жизненная ситуация будет безвозвратно удалена из административного реестра. Это действие нельзя отменить."
    >
      <SummaryBox label="Жизненная ситуация" name={lifeEvent.nameRu} code={lifeEvent.code} />
      <Notice tone="amber" role="note" className="mt-4">
        {count > 0
          ? `С этой жизненной ситуацией связано услуг: ${count}. Перед удалением проверьте эти связи.`
          : 'С этой жизненной ситуацией не связаны услуги.'}
      </Notice>
      <DialogActions className="pt-5">
        <Button variant="secondary" disabled={pending} onClick={onClose}>Отмена</Button>
        <Button
          variant="danger"
          disabled={pending}
          aria-busy={pending}
          icon={<Icon name="trash" size={15} />}
          onClick={() => run(onConfirm)}
        >
          {pending ? 'Удаление…' : 'Удалить навсегда'}
        </Button>
      </DialogActions>
    </Modal>
  );
}

/** Figma 175:367 — Управление связанными услугами. Logic: AdminLifeEventServicesDialog. */
export function LifeEventServicesDialog({
  lifeEvent, onClose, onSave,
}: { lifeEvent: LifeEvent; onClose: () => void; onSave: (serviceIds: string[]) => void }) {
  const searchId = useId();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(() => new Set(normalizeServiceIds(lifeEvent.serviceIds)));
  const { pending, run } = usePending();
  const next = normalizeServiceIds(selected);
  const hasChanges = serviceIdsChanged(lifeEvent.serviceIds, next);
  const titleOf = (id: string) => serviceOptions.find((s) => s.id === id)?.title ?? id;

  const results = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('ru');
    return q ? serviceOptions.filter((s) => s.title.toLocaleLowerCase('ru').includes(q) || s.id.includes(q)) : serviceOptions;
  }, [search]);

  const toggle = (id: string) =>
    setSelected((cur) => {
      const n = new Set(cur);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!hasChanges || pending) return;
    run(() => onSave(next));
  };

  return (
    <Modal
      open
      onClose={() => !pending && onClose()}
      width={760}
      title="Управление связанными услугами"
      description={`Замените список услуг, связанных с «${lifeEvent.nameRu}». При сохранении применяется весь выбранный список.`}
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <SummaryBox label="Жизненная ситуация" name={lifeEvent.nameRu} code={lifeEvent.code} />

        <div className="grid gap-2 rounded-14 bg-field p-4">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-13 font-medium text-ink">Выбранные услуги</h3>
            <span className="text-13 text-ink-3">Выбрано: {next.length}</span>
          </div>
          {next.length > 0 ? (
            <ul className="flex flex-col gap-1">
              {next.map((id) => (
                <li key={id} className="flex items-center justify-between gap-3">
                  <Link to={`/services/builder?serviceId=${encodeURIComponent(id)}`} className="min-w-0 text-13 text-blue-ink hover:underline">
                    {titleOf(id)}
                  </Link>
                  <Button size="sm" variant="ghost" disabled={pending} aria-label={`Убрать услугу ${id}`} onClick={() => toggle(id)}>
                    Убрать
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-12 text-amber">При сохранении все связи услуг с этой жизненной ситуацией будут удалены.</p>
          )}
        </div>

        <Field label="Поиск услуг" htmlFor={searchId} className="pb-5">
          <Input
            id={searchId}
            type="search"
            autoComplete="off"
            placeholder="Поиск по названию услуги"
            disabled={pending}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Field>

        <div className="max-h-[320px] overflow-y-auto rounded-14 border border-line-in">
          {results.length > 0 ? (
            <fieldset disabled={pending}>
              <legend className="w-full border-b border-line-in px-4 py-3 text-13 text-ink-3">Доступные услуги</legend>
              {results.map((s) => (
                <label key={s.id} className="flex cursor-pointer gap-3 border-b border-line-in px-4 py-3 last:border-b-0 hover:bg-hover">
                  <input
                    type="checkbox"
                    className="mt-[3px] size-[13px] shrink-0 accent-[var(--blue)]"
                    checked={selected.has(s.id)}
                    onChange={() => toggle(s.id)}
                  />
                  <span className="grid gap-[3px]">
                    <strong className="text-13 font-medium text-ink">{s.title}</strong>
                    <small className="text-12 text-ink-3">{s.id}</small>
                  </span>
                </label>
              ))}
            </fieldset>
          ) : (
            <p role="status" className="px-4 py-6 text-center text-13 text-ink-3">По запросу услуги не найдены.</p>
          )}
        </div>

        <DialogActions>
          <Button variant="secondary" disabled={pending} onClick={onClose}>Отмена</Button>
          <Button
            type="submit"
            variant={hasChanges ? 'primary' : 'secondary'}
            disabled={!hasChanges || pending}
            aria-busy={pending}
            className={hasChanges ? undefined : 'text-ink-3! disabled:opacity-100!'}
          >
            {pending ? 'Сохранение…' : 'Сохранить'}
          </Button>
        </DialogActions>
      </form>
    </Modal>
  );
}

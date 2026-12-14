import { useId, useState, type FormEvent } from 'react';
import { Button, Field, Icon, Input, Modal, Select, TextField } from '@/components';
import type { Category } from '@/mocks/nsi/categories';
import {
  categoryInputFrom, emptyCategoryInput, toCategory, validateCategory,
  type CategoryField, type CategoryInput,
} from './categoryModel';
import { DialogActions, Notice, SummaryBox } from './ui';
import { usePending } from './usePending';
import { fieldInvalid, invalid } from './formStyles';


/**
 * Figma 177:1759 (Создание категории) / 178:1759 (Изменение категории).
 * Logic: web-dev AdminCategoryCreateDialog / AdminCategoryEditDialog.
 */
export function CategoryFormDialog({
  mode, category, categories, onClose, onSubmit,
}: {
  mode: 'create' | 'edit';
  category?: Category;
  categories: Category[];
  onClose: () => void;
  onSubmit: (next: Category) => void;
}) {
  const [input, setInput] = useState<CategoryInput>(() => (category ? categoryInputFrom(category) : emptyCategoryInput()));
  const [submitted, setSubmitted] = useState(false);
  const { pending, run } = usePending();
  const parentId = useId();
  const sortId = useId();
  const existing = new Set(categories.filter((c) => c.code !== category?.code).map((c) => c.code));
  const errors = submitted ? validateCategory(input, existing) : {};
  const editing = mode === 'edit';

  const set = (field: CategoryField, value: string) => setInput((cur) => ({ ...cur, [field]: value }));
  const close = () => !pending && onClose();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(validateCategory(input, existing)).length > 0 || pending) return;
    run(() => onSubmit(toCategory(input)));
  };

  return (
    <Modal
      open
      onClose={close}
      width={840}
      title={editing ? 'Изменение категории' : 'Создание категории'}
      description={
        editing
          ? `Обновите локализованные названия и положение категории ${category!.code} в иерархии. Код категории изменить нельзя.`
          : 'Укажите код, локализованные названия и при необходимости место категории в иерархии.'
      }
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-6">
        <TextField
          label="Код"
          placeholder="Например: social-support"
          autoComplete="off"
          required
          disabled={editing || pending}
          value={input.code}
          onChange={(e) => set('code', e.target.value)}
          error={errors.code}
          aria-invalid={errors.code ? true : undefined}
          className={fieldInvalid}
        />

        <Field
          label="Родительская категория"
          htmlFor={parentId}
          error={errors.parentCode}
          hint="Оставьте поле пустым, чтобы создать корневую категорию."
        >
          <Select
            id={parentId}
            disabled={pending}
            value={input.parentCode}
            onChange={(e) => set('parentCode', e.target.value)}
            aria-invalid={errors.parentCode ? true : undefined}
            className="w-full"
          >
            <option value="">Без родителя (корневая категория)</option>
            {categories
              .filter((c) => c.code !== category?.code)
              .map((c) => (
                <option key={c.code} value={c.code}>{c.nameRu} ({c.code})</option>
              ))}
          </Select>
        </Field>

        <div className="grid grid-cols-3 gap-4">
          <TextField label="Название на таджикском" placeholder="Например: Ҳифзи иҷтимоӣ" required autoComplete="off" disabled={pending}
            value={input.nameTg} onChange={(e) => set('nameTg', e.target.value)} error={errors.nameTg} aria-invalid={errors.nameTg ? true : undefined} className={fieldInvalid} />
          <TextField label="Название на русском" placeholder="Например: Социальная защита" required autoComplete="off" disabled={pending}
            value={input.nameRu} onChange={(e) => set('nameRu', e.target.value)} error={errors.nameRu} aria-invalid={errors.nameRu ? true : undefined} className={fieldInvalid} />
          <TextField label="Название на английском" placeholder="Например: Social protection" autoComplete="off" disabled={pending}
            value={input.nameEn} onChange={(e) => set('nameEn', e.target.value)} className={fieldInvalid} />
        </div>

        <Field
          label="Порядок показа"
          htmlFor={sortId}
          error={errors.sortOrder}
          hint="Необязательное целое число не меньше нуля."
        >
          <Input
            id={sortId}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            placeholder="Например: 10"
            disabled={pending}
            value={input.sortOrder}
            onChange={(e) => set('sortOrder', e.target.value)}
            aria-invalid={errors.sortOrder ? true : undefined}
            className={invalid}
          />
        </Field>

        <DialogActions>
          <Button variant="secondary" disabled={pending} onClick={close}>Отмена</Button>
          <Button type="submit" disabled={pending} aria-busy={pending}>
            {editing ? (pending ? 'Сохранение…' : 'Сохранить изменения') : pending ? 'Создание…' : 'Создать'}
          </Button>
        </DialogActions>
      </form>
    </Modal>
  );
}

/** Figma 179:1759 — Удаление категории. Blocked while the category has children (original logic). */
export function CategoryDeleteDialog({
  category, childCount, onClose, onConfirm,
}: { category: Category; childCount: number; onClose: () => void; onConfirm: () => void }) {
  const { pending, run } = usePending();
  const hasChildren = childCount > 0;
  return (
    <Modal
      open
      onClose={() => !pending && onClose()}
      width={600}
      title="Удаление категории"
      description="Безвозвратно удалите категорию из административного справочника. Это действие нельзя отменить."
    >
      <SummaryBox label="Категория" name={category.nameRu} code={category.code} />
      <Notice tone="amber-ink" role="note" className="mt-4">
        {hasChildren
          ? `У категории есть дочерние категории: ${childCount}. Переназначьте или удалите их перед удалением этой категории.`
          : 'Удаление разрешено, только если категория не используется услугами и у неё нет дочерних категорий.'}
      </Notice>
      <DialogActions className="pt-5">
        <Button variant="secondary" disabled={pending} onClick={onClose}>Отмена</Button>
        <Button
          variant="danger"
          disabled={pending || hasChildren}
          aria-busy={pending}
          icon={<Icon name="trash" size={15} />}
          onClick={() => run(onConfirm)}
        >
          {pending ? 'Удаление…' : 'Удалить категорию'}
        </Button>
      </DialogActions>
    </Modal>
  );
}

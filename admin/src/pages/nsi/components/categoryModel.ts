import type { Category } from '@/mocks/nsi/categories';

/** Mirrors web-dev category-management/model/admin-category.ts validation. */
const CATEGORY_CODE_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface CategoryInput {
  code: string;
  parentCode: string;
  nameTg: string;
  nameRu: string;
  nameEn: string;
  sortOrder: string;
}
export type CategoryField = keyof CategoryInput;
export type CategoryErrors = Partial<Record<CategoryField, string>>;

export const categoryValidation = {
  required: 'Поле обязательно для заполнения.',
  code: 'Используйте строчные латинские буквы, цифры и одиночные дефисы.',
  duplicate: 'Категория с таким кодом уже показана в реестре.',
  sameParent: 'Категория не может быть родителем самой себя.',
  sortOrder: 'Введите целое число не меньше нуля.',
};

export const emptyCategoryInput = (): CategoryInput => ({ code: '', parentCode: '', nameTg: '', nameRu: '', nameEn: '', sortOrder: '' });

export const categoryInputFrom = (c: Category): CategoryInput => ({
  code: c.code,
  parentCode: c.parentCode ?? '',
  nameTg: c.nameTg,
  nameRu: c.nameRu,
  nameEn: c.nameEn ?? '',
  sortOrder: c.sortOrder === null ? '' : String(c.sortOrder),
});

export function validateCategory(input: CategoryInput, existingCodes: ReadonlySet<string>): CategoryErrors {
  const e: CategoryErrors = {};
  const code = input.code.trim();
  const parent = input.parentCode.trim();
  const sort = input.sortOrder.trim();
  if (!code) e.code = categoryValidation.required;
  else if (!CATEGORY_CODE_PATTERN.test(code)) e.code = categoryValidation.code;
  else if (existingCodes.has(code)) e.code = categoryValidation.duplicate;
  if (!input.nameTg.trim()) e.nameTg = categoryValidation.required;
  if (!input.nameRu.trim()) e.nameRu = categoryValidation.required;
  if (parent && parent === code) e.parentCode = categoryValidation.sameParent;
  if (sort && (!/^\d+$/.test(sort) || !Number.isSafeInteger(Number(sort)))) e.sortOrder = categoryValidation.sortOrder;
  return e;
}

export function toCategory(input: CategoryInput): Category {
  const sort = input.sortOrder.trim();
  return {
    code: input.code.trim(),
    parentCode: input.parentCode.trim() || null,
    nameTg: input.nameTg.trim(),
    nameRu: input.nameRu.trim(),
    nameEn: input.nameEn.trim() || null,
    sortOrder: sort ? Number(sort) : null,
  };
}

/** Registry order: sortOrder (nulls last), then code. */
export function sortCategories(list: Category[]): Category[] {
  return [...list].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) {
      if (a.sortOrder === null) return 1;
      if (b.sortOrder === null) return -1;
      return a.sortOrder - b.sortOrder;
    }
    return a.code.localeCompare(b.code);
  });
}

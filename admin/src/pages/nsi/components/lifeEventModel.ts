import type { LifeEvent } from '@/mocks/nsi/lifeEvents';

/** Mirrors web-dev life-event-management/model/admin-life-event-{update,creation}.ts validation. */
const LIFE_EVENT_CODE_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface LifeEventInput {
  code: string;
  nameTg: string;
  nameRu: string;
  nameEn: string;
  descriptionTg: string;
  descriptionRu: string;
  descriptionEn: string;
  icon: string;
  sortOrder: string;
}
export type LifeEventField = keyof LifeEventInput;
export type LifeEventErrors = Partial<Record<LifeEventField, string>>;

export const lifeEventValidation = {
  required: 'Поле обязательно для заполнения.',
  code: 'Используйте строчные латинские буквы, цифры и одиночные дефисы.',
  codeDuplicate: 'Жизненная ситуация с таким кодом уже существует. Выберите другой код.',
  sortOrder: 'Введите целое число не меньше нуля.',
  sortOrderDuplicate: 'Этот порядок показа уже используется другой жизненной ситуацией. Выберите уникальное число.',
};

const requiredText = ['nameTg', 'nameRu', 'nameEn', 'descriptionTg', 'descriptionRu', 'descriptionEn', 'icon'] as const;

export const emptyLifeEventInput = (suggestedSortOrder: number): LifeEventInput => ({
  code: '', nameTg: '', nameRu: '', nameEn: '', descriptionTg: '', descriptionRu: '', descriptionEn: '', icon: '',
  sortOrder: String(Math.max(0, suggestedSortOrder)),
});

export const lifeEventInputFrom = (le: LifeEvent): LifeEventInput => ({
  code: le.code,
  nameTg: le.nameTg, nameRu: le.nameRu, nameEn: le.nameEn,
  descriptionTg: le.descriptionTg, descriptionRu: le.descriptionRu, descriptionEn: le.descriptionEn,
  icon: le.icon, sortOrder: String(le.sortOrder),
});

export function validateLifeEvent(
  input: LifeEventInput,
  unavailableSortOrders: ReadonlySet<number>,
  opts: { checkCode: boolean; existingCodes?: ReadonlySet<string> },
): LifeEventErrors {
  const e: LifeEventErrors = {};
  for (const f of requiredText) if (!input[f].trim()) e[f] = lifeEventValidation.required;

  const sort = input.sortOrder.trim();
  if (!sort) e.sortOrder = lifeEventValidation.required;
  else if (!/^\d+$/.test(sort) || !Number.isSafeInteger(Number(sort))) e.sortOrder = lifeEventValidation.sortOrder;
  else if (unavailableSortOrders.has(Number(sort))) e.sortOrder = lifeEventValidation.sortOrderDuplicate;

  if (opts.checkCode) {
    const code = input.code.trim();
    if (!code) e.code = lifeEventValidation.required;
    else if (!LIFE_EVENT_CODE_PATTERN.test(code)) e.code = lifeEventValidation.code;
    // The real API answers 409 for a duplicate code; the mock checks locally.
    else if (opts.existingCodes?.has(code)) e.code = lifeEventValidation.codeDuplicate;
  }
  return e;
}

export const unavailableSortOrders = (list: LifeEvent[], excludedCode?: string): ReadonlySet<number> =>
  new Set(list.filter((le) => le.code !== excludedCode).map((le) => le.sortOrder));

export function sortLifeEvents(list: LifeEvent[]): LifeEvent[] {
  return [...list].sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code));
}

export function duplicateSortOrders(list: LifeEvent[]): number[] {
  const seen = new Set<number>();
  const dup = new Set<number>();
  for (const le of list) (seen.has(le.sortOrder) ? dup : seen).add(le.sortOrder);
  return [...dup].sort((a, b) => a - b);
}

export function normalizeServiceIds(ids: Iterable<string>): string[] {
  return [...new Set([...ids].map((id) => id.trim()))].filter(Boolean).sort((a, b) => a.localeCompare(b));
}

export function serviceIdsChanged(current: string[], next: string[]): boolean {
  const a = normalizeServiceIds(current);
  const b = normalizeServiceIds(next);
  return a.length !== b.length || a.some((id, i) => id !== b[i]);
}

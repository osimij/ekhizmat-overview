import { useSyncExternalStore } from 'react';
import { forms as seedForms, type FormListItem } from '@/mocks/lowcode/forms';

/**
 * Session-local mock state for the Low-Code forms registry, so duplicate/delete
 * survive navigation to the builder and back (resets on full reload).
 */
let state: FormListItem[] = seedForms;
const listeners = new Set<() => void>();

export const formStore = {
  get: () => state,
  set(next: FormListItem[] | ((prev: FormListItem[]) => FormListItem[])) {
    state = typeof next === 'function' ? next(state) : next;
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export function useForms(): FormListItem[] {
  return useSyncExternalStore(formStore.subscribe, formStore.get, formStore.get);
}

function nextId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `form-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function copyTitle(source: string, existing: FormListItem[]): string {
  const base = source.replace(/\s+\(копия(?:\s+\d+)?\)$/u, '');
  const taken = new Set(existing.map((f) => f.title ?? ''));
  const first = `${base} (копия)`;
  if (!taken.has(first)) return first;
  let n = 2;
  while (taken.has(`${base} (копия ${n})`)) n += 1;
  return `${base} (копия ${n})`;
}

export function duplicateForm(source: FormListItem): FormListItem {
  const current = formStore.get();
  const title = copyTitle(source.title ?? 'Форма без названия', current);
  const copy: FormListItem = {
    id: nextId(),
    title,
    formRef: source.formRef ? `${source.formRef}-copy` : undefined,
    currentVersion: 1,
    ownerServiceId: null,
    updatedAt: new Date().toISOString(),
    status: 'draft',
  };
  formStore.set((prev) => {
    const idx = prev.findIndex((f) => f.id === source.id);
    if (idx < 0) return [copy, ...prev];
    return [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)];
  });
  return copy;
}

export function deleteForm(id: string): void {
  formStore.set((prev) => prev.filter((f) => f.id !== id));
}

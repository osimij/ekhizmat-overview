/** Shared by the builder palette and library for this session. */
import { useSyncExternalStore } from 'react';
import { type FbField, type LibraryField, seedLibrary } from './model';

let items = seedLibrary;
const listeners = new Set<() => void>();

function commit(next: LibraryField[]) {
  items = next;
  listeners.forEach((l) => l());
}

export function useReadyFields() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => items,
  );
}

export function getReadyField(id: string) {
  return items.find((i) => i.id === id);
}

const today = () => new Date().toISOString().slice(0, 10);

/** Save a field from a form. Same machine key → the saved field is updated. */
export function saveFieldAsReady(field: FbField): 'created' | 'updated' {
  const { id: _id, showIf: _s, fresh: _f, ...rest } = field;
  const existing = items.find((i) => i.field.key === field.key);
  if (existing) {
    commit(items.map((i) => (i === existing ? { ...i, field: structuredClone(rest), updatedAt: today() } : i)));
    return 'updated';
  }
  commit([{ id: field.key, field: structuredClone(rest), updatedAt: today() }, ...items]);
  return 'created';
}

export function upsertReadyField(item: LibraryField) {
  const next = { ...item, updatedAt: today() };
  commit(items.some((i) => i.id === item.id) ? items.map((i) => (i.id === item.id ? next : i)) : [next, ...items]);
}

export function removeReadyField(id: string) {
  commit(items.filter((i) => i.id !== id));
}

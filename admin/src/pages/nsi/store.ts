import { useSyncExternalStore } from 'react';
import { categories as seedCategories, type Category } from '@/mocks/nsi/categories';
import { lifeEvents as seedLifeEvents, type LifeEvent } from '@/mocks/nsi/lifeEvents';

/**
 * Session-local mock state for the NSI section, so create/edit/delete survive
 * navigation between NSI pages (resets on full reload).
 */
function createStore<T>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(next: T | ((prev: T) => T)) {
      state = typeof next === 'function' ? (next as (p: T) => T)(state) : next;
      listeners.forEach((l) => l());
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

export const categoryStore = createStore<Category[]>(seedCategories);
export const lifeEventStore = createStore<LifeEvent[]>(seedLifeEvents);

export function useStore<T>(store: ReturnType<typeof createStore<T>>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

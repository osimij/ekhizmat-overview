import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type TopBarBack = { to: string; label: string };
export type TopBarOverride = { title?: string; back?: TopBarBack };

type ShellState = {
  query: string;
  setQuery: (q: string) => void;
  override: TopBarOverride;
  setOverride: (o: TopBarOverride) => void;
};

const ShellContext = createContext<ShellState | null>(null);

export function ShellProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState('');
  const [override, setOverride] = useState<TopBarOverride>({});
  return <ShellContext.Provider value={{ query, setQuery, override, setOverride }}>{children}</ShellContext.Provider>;
}

export function useShell(): ShellState {
  const ctx = useContext(ShellContext);
  if (!ctx) throw new Error('useShell must be used inside <AppShell>');
  return ctx;
}

/** Current value of the top-bar search (route `handle.search` turns the field on). Resets on navigation. */
export function useTopBarSearch(): string {
  return useShell().query;
}

/**
 * Per-page top-bar content: a dynamic title (e.g. the template code) and/or a
 * back link shown before it ("‹ Реестр шаблонов"). Cleared when the page unmounts.
 */
export function useTopBar({ title, back }: TopBarOverride): void {
  const { setOverride } = useShell();
  const backTo = back?.to;
  const backLabel = back?.label;
  useEffect(() => {
    setOverride({ title, back: backTo && backLabel ? { to: backTo, label: backLabel } : undefined });
    return () => setOverride({});
  }, [title, backTo, backLabel, setOverride]);
}

import { useEffect, useRef, useState } from 'react';

/** Fakes a short server round-trip so the original "Создание…"/"Сохранение…" states are visible. */
export function usePending(delay = 350) {
  const [pending, setPending] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const run = (fn: () => void) => {
    setPending(true);
    timer.current = window.setTimeout(() => {
      setPending(false);
      fn();
    }, delay);
  };
  return { pending, run };
}

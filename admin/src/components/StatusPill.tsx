import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type Tone = 'green' | 'amber' | 'orange' | 'blue' | 'red' | 'gray';

/** Dot colour per tone. The pill itself stays neutral (the Linear way). */
const dots: Record<Tone, string> = {
  green: 'bg-green-solid',
  amber: 'bg-amber-solid',
  orange: 'bg-orange-solid',
  blue: 'bg-blue',
  red: 'bg-red-solid',
  gray: 'bg-ink-faint',
};

/**
 * Status: 6px coloured dot + 12px ink-2 text, no capsule. A static label must not look like the
 * (raised) buttons beside it.
 */
export function StatusPill({ tone = 'gray', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap text-12 text-ink-2', className)}>
      <span aria-hidden className={cn('size-1.5 shrink-0 rounded-full', dots[tone])} />
      {children}
    </span>
  );
}

import { cn } from '@/lib/cn';

export function Avatar({ initials, size = 36, className }: { initials: string; size?: number; className?: string }) {
  return (
    <span
      className={cn('grid shrink-0 place-items-center rounded-full text-13 font-medium', className)}
      style={{ width: size, height: size, background: 'var(--t-indigo-bg)', color: 'var(--t-indigo-fg)' }}
    >
      {initials}
    </span>
  );
}

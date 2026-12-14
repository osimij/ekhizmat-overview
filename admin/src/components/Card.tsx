import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

/** White surface lifted with the card shadow (Figma "Link"/"Section" cards). */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-18 bg-panel shadow-card', className)} {...rest} />;
}

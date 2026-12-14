import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Content column inside the shell: max 1360, 24px gutters, 24px top. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  // 48px sides: with the sidebar open the sheet is narrower than the 1360px cap, and 24px left the
  // content nearly touching the sheet's edges. Now open and collapsed read alike.
  return <div className={cn('mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-12 pb-10 pt-6', className)}>{children}</div>;
}

/**
 * Page title block: 24px Medium title, 13px ink-3 subtitle. `lg` (registries)
 * aligns actions to the bottom of the block; `md` to the top.
 */
export function PageHeader({
  title, subtitle, actions, eyebrow, size = 'md', className,
}: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode; size?: 'md' | 'lg'; className?: string }) {
  const lg = size === 'lg';
  return (
    <header className={cn('flex flex-wrap justify-between gap-x-6 gap-y-3', lg ? 'items-end' : 'items-start', className)}>
      {/* Grows and shrinks, so a long subtitle wraps inside it instead of pushing the actions down. */}
      <div className="min-w-[min(280px,100%)] flex-1">
        {eyebrow && <div className="pb-1.5">{eyebrow}</div>}
        <h1 tabIndex={-1} className="h1 text-ink">{title}</h1>
        {subtitle && <p className="pt-1 text-13 text-ink-3">{subtitle}</p>}
      </div>
      {actions && <div className="flex max-w-full flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function SectionHeader({ title, aside, className }: { title: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1', className)}>
      <h2 className="h2 text-ink">{title}</h2>
      {aside && <span className="text-13 text-ink-3">{aside}</span>}
    </div>
  );
}

export function StatCard({
  label, value, className,
}: { label: ReactNode; value: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1 rounded-14 border border-line bg-panel px-4 py-3', className)}>
      <span className="text-12 text-ink-3">{label}</span>
      <span className="text-20 font-medium tabular-nums text-ink">{value}</span>
    </div>
  );
}

/**
 * Registry pagination row with the hairline divider above it. Button labels
 * vary by screen in Figma («Следующая страница», «Далее», «Вперёд»).
 */
export function Pagination({
  page, pages, onPage, prevLabel = 'Предыдущая страница', nextLabel = 'Следующая страница', className,
}: {
  page: number;
  pages: number;
  onPage: (p: number) => void;
  prevLabel?: string;
  nextLabel?: string;
  className?: string;
}) {
  const label = `Страница ${page} из ${pages}`;
  const btn =
    'h-7 rounded-10 bg-panel shadow-raised hover:bg-field-on-panel px-3 text-12 text-ink transition-colors disabled:cursor-not-allowed disabled:bg-field-on-panel disabled:text-ink-faint disabled:shadow-none';
  return (
    <nav aria-label={label} className={cn('flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-line-in px-5 py-2.5', className)}>
      <span className="text-12 text-ink-3">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={btn} disabled={page <= 1} onClick={() => onPage(page - 1)}>{prevLabel}</button>
        <button type="button" className={btn} disabled={page >= pages} onClick={() => onPage(page + 1)}>{nextLabel}</button>
      </div>
    </nav>
  );
}

export function EmptyState({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1 px-6 py-10 text-center">
      <p className="text-14 font-medium text-ink">{title}</p>
      {description && <p className="max-w-[420px] text-13 text-ink-3">{description}</p>}
      {action && <div className="pt-3">{action}</div>}
    </div>
  );
}

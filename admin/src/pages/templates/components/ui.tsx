import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { Card, Icon, Input, Menu } from '@/components';
import { PageHeader, Pagination } from '@/components';
import { cn } from '@/lib/cn';
import { LANGS, type Lang } from '@/mocks/templates/types';

/*
 * Section-local building blocks for the «Шаблоны» screens. Each is a promotion
 * candidate for src/components (they recur across notification + document pages).
 */

export function RegistryHeader({ title, subtitle, actions, stacked }: { title: string; subtitle: string; actions?: ReactNode; stacked?: boolean }) {
  return <PageHeader size="lg" title={title} subtitle={subtitle} actions={actions} className={stacked ? 'flex-col items-start' : undefined} />;
}

/** «ДОСТАВКА УВЕДОМЛЕНИЙ» / «РЕЗУЛЬТИРУЮЩИЙ ДОКУМЕНТ» eyebrow over a 16px title (Figma 140:137). */
export function EyebrowHeader({ eyebrow, title, subtitle, aside, mono }: { eyebrow: string; title: ReactNode; subtitle?: ReactNode; aside?: ReactNode; mono?: boolean }) {
  return (
    <header className="flex items-start justify-between gap-6">
      <div className="min-w-0">
        <p className="text-12 text-blue-ink">{eyebrow}</p>
        <h1 className="h1 pt-0.5 text-ink">{title}</h1>
        {subtitle && <p className={cn('pt-1 text-ink-3', mono ? 'font-mono text-12' : 'text-13')}>{subtitle}</p>}
      </div>
      {aside && <div className="flex shrink-0 flex-wrap items-center justify-end gap-3">{aside}</div>}
    </header>
  );
}

/** White card, 16px padding (Figma "Section" cards on editor/detail pages). */
export function SectionCard({
  title, description, aside, children, className, as: Tag = 'section',
}: { title?: ReactNode; description?: ReactNode; aside?: ReactNode; children?: ReactNode; className?: string; as?: 'section' | 'div' }) {
  return (
    <Card className={cn('p-4', className)}>
      <Tag className="contents">
        {(title || aside) && (
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              {title && <h2 className="text-16 font-medium text-ink">{title}</h2>}
              {description && <p className="pt-1 text-13 text-ink-3">{description}</p>}
            </div>
            {aside}
          </div>
        )}
        {children}
      </Tag>
    </Card>
  );
}

/** Grey pill tag used next to card titles («Платформа», «Черновая редакция»). */
export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex shrink-0 items-center whitespace-nowrap rounded-pill bg-field px-[11px] py-[5px] text-12 text-ink-2', className)}>{children}</span>;
}

export { Notice } from '@/components';

/** TG / RU / EN pill tablist (Figma 140:216). */
export function LanguageTabs({ value, onChange, label, size = 'sm' }: { value: Lang; onChange: (l: Lang) => void; label: string; size?: 'sm' | 'md' }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex shrink-0 gap-[3px] rounded-10 bg-track p-[3px]">
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          role="tab"
          aria-selected={value === l}
          onClick={() => onChange(l)}
          className={cn(
            'grid min-w-[44px] place-items-center rounded-7 px-3 text-12 font-medium transition-colors',
            size === 'md' ? 'h-[34px] min-w-[52px]' : 'h-8',
            value === l ? 'bg-panel text-blue-ink shadow-[0_1px_2px_rgb(0_0_0/6%)]' : 'text-ink-3 hover:text-ink',
          )}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

/** Definition list with hairline separators (Figma 140:289 «Метаданные редакции»). */
export function MetaList({ rows, className }: { rows: { label: ReactNode; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn('flex flex-col', className)}>
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-3 border-t border-line-in py-3 text-12">
          <dt className="text-ink-3">{r.label}</dt>
          <dd className="break-words text-right text-ink">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Registry filter: 12px caption over a control (Figma 138:149). */
export function FilterField({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('flex min-w-0 flex-col gap-2', className)}>
      <span className="text-12 text-ink-3">{label}</span>
      {children}
    </label>
  );
}

/** Search input with a leading icon (registry filters). */
export function SearchField(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <span className="relative flex">
      <Icon name="search" size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
      <Input type="search" autoComplete="off" className="pl-10" {...props} />
    </span>
  );
}

/**
 * A filter that opens a small popover: same 32px grey well as a toolbar <Select>, with a chevron.
 * When it's narrowing the list, the label says how many values are on, in blue.
 */
export function FilterMenu({ label, count = 0, children, width = 260 }: { label: string; count?: number; children: ReactNode; width?: number }) {
  return (
    <Menu
      align="start"
      className="p-3"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className={cn('flex h-8 items-center gap-1.5 rounded-10 bg-field pl-3 pr-2 text-13 outline-none focus-visible:ring-2 focus-visible:ring-focus', count ? 'text-blue-ink' : 'text-ink')}
        >
          {label}{count > 0 && <span className="tabular-nums">· {count}</span>}
          <Icon name="chev-d" size={15} className="text-ink-3" />
        </button>
      )}
    >
      {() => <div style={{ width }} className="flex flex-col gap-3">{children}</div>}
    </Menu>
  );
}

/** Checkbox chip (Figma 141:187 «Состояние текущей редакции»). */
export function ChipCheckbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="choice inline-flex h-8 items-center gap-2 rounded-10 pl-2.5 pr-3 text-13 text-ink">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function Pager(props: { page: number; pages: number; onPage: (p: number) => void; nextLabel: string }) {
  return <Pagination prevLabel="Назад" {...props} />;
}

export { StateBlock } from '@/components';

/** Monospace token chips (placeholders). */
export function Tokens({ values, onPick, disabled, hint, size = 'md' }: {
  values: string[];
  onPick?: (v: string) => void;
  disabled?: (v: string) => boolean;
  hint?: (v: string) => ReactNode;
  size?: 'sm' | 'md';
}) {
  return (
    <ul className="flex flex-wrap gap-2">
      {values.map((v) => {
        const body = (
          <>
            <code className={cn('font-mono', size === 'md' ? 'text-13' : 'text-12')}>{v}</code>
            {hint?.(v)}
          </>
        );
        const cls = cn('inline-flex flex-col items-start rounded-10 bg-field text-ink-2', size === 'md' ? 'px-2 py-[5px]' : 'px-2 py-1');
        return (
          <li key={v}>
            {onPick ? (
              <button type="button" disabled={disabled?.(v)} onClick={() => onPick(v)} className={cn(cls, 'transition-colors hover:bg-press hover:text-ink disabled:cursor-not-allowed disabled:opacity-45')}>
                {body}
              </button>
            ) : (
              <span className={cls}>{body}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Native <details> with the captured «▸» marker. */
export function Disclosure({ summary, children, className, open, size = 'md' }: { summary: ReactNode; children: ReactNode; className?: string; open?: boolean; size?: 'sm' | 'md' }) {
  return (
    <details open={open} className={cn('group', className)}>
      <summary className={cn('flex cursor-pointer list-none items-center gap-2 text-ink [&::-webkit-details-marker]:hidden', size === 'md' ? 'text-14' : 'text-13')}>
        <span aria-hidden className="text-11 transition-transform group-open:rotate-90">▸</span>
        {summary}
      </summary>
      {children}
    </details>
  );
}

/** Labelled select/textarea field with 13px Medium label and 12px hint (form screens). */
export function FormField({ label, hint, error, children, className }: { label: ReactNode; hint?: ReactNode; error?: ReactNode; children: (id: string) => ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <label htmlFor={id} className="pb-1.5 text-13 font-medium text-ink">{label}</label>
      {children(id)}
      {error ? <p role="alert" className="pt-2 text-12 text-red-ink">{error}</p> : hint ? <p className="pt-2 text-12 text-ink-3">{hint}</p> : null}
    </div>
  );
}

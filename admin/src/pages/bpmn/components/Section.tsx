import { useState, type ReactNode } from 'react';
import { Icon, Notice as KitNotice, Panel as KitPanel, PanelHeader as KitPanelHeader } from '@/components';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

/**
 * Building blocks of the Low-Code registry / card / version screens (Figma 122–137).
 * Promotion candidates for src/components: Panel, PanelHeader, SubSection,
 * DetailGrid + DetailField, CodeBlock, Notice, StateBlock.
 */

export function Panel({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return <KitPanel bordered label={label} className={cn('mt-5', className)}>{children}</KitPanel>;
}

export function PanelHeader({ caption, ...rest }: Omit<ComponentProps<typeof KitPanelHeader>, 'count'> & { caption?: ReactNode }) {
  return <KitPanelHeader count={caption} {...rest} />;
}

/** Bordered block inside a panel: 15px title, 13px description, optional aside (pill / button). */
export function SubSection({
  title, description, aside, children, className, live,
}: {
  title: ReactNode;
  description?: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
  live?: boolean;
}) {
  return (
    // First in its card: no top rule (the card's own edge is enough).
    <section className={cn('border-t border-line-in px-5 py-4 first:border-t-0', className)} aria-live={live ? 'polite' : undefined}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="h3 text-ink">{title}</h2>
          {description && <p className="pt-1 text-13 text-ink-3">{description}</p>}
        </div>
        {aside && <div className="flex shrink-0 items-center gap-2">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

/** Two-column <dl>; every cell has a hairline top border, the right column a left border. */
export function DetailGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cn('grid grid-cols-2', className)}>{children}</dl>;
}

export function DetailField({
  label, value, mono, wide, right, className,
}: { label: ReactNode; value: ReactNode; mono?: boolean; wide?: boolean; right?: boolean; className?: string }) {
  return (
    <div className={cn('min-w-0 border-t border-line-in px-4 py-3', right && 'border-l', wide && 'col-span-2', className)}>
      <dt className="text-13 text-ink-3">{label}</dt>
      <dd className={cn('break-words pt-2 text-ink', mono ? 'font-mono text-13' : 'text-14')}>{value}</dd>
    </div>
  );
}

/** Read-only source document (BPMN / DMN XML, JSON responses). */
export function CodeBlock({ children, className, label }: { children: string; className?: string; label?: string }) {
  return (
    <pre
      tabIndex={0}
      aria-label={label}
      className={cn(
        'max-h-[460px] overflow-auto rounded-14 border border-line-in bg-field-on-panel p-4 font-mono text-12 leading-5 text-ink outline-none focus-visible:ring-2 focus-visible:ring-focus',
        className,
      )}
    >
      <code>{children}</code>
    </pre>
  );
}

const bpmnTones = { amber: 'warning', blue: 'info', red: 'error' } as const;
export function Notice({ tone = 'amber', children, role }: { tone?: keyof typeof bpmnTones; children: ReactNode; role?: 'alert' | 'status' }) {
  return <KitNotice tone={bpmnTones[tone]} icon={false} role={role}>{children}</KitNotice>;
}

export { StateBlock } from '@/components';

/** Success / error line under a form's actions. */
export function Feedback({ tone, children }: { tone: 'success' | 'error'; children: ReactNode }) {
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={cn('pt-3 text-13', tone === 'error' ? 'text-red-ink' : 'text-green')}>
      {children}
    </p>
  );
}

/** A card that folds to its title line: for technical or long content most visits don't need. */
export function Fold({
  title, hint, aside, defaultOpen = false, children,
}: { title: ReactNode; hint?: ReactNode; aside?: ReactNode; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <KitPanel bordered>
      <div className="flex items-center gap-3 pr-5 hover:bg-hover">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 py-3.5 pl-5 text-left">
          <Icon name="chev-r" size={15} className={cn('shrink-0 text-ink-3 transition-transform duration-150', open && 'rotate-90')} />
          <span className="h3 shrink-0 text-ink">{title}</span>
          {hint && <span className="truncate text-12 text-ink-3">{hint}</span>}
        </button>
        {aside}
      </div>
      {open && <div className="border-t border-line-in">{children}</div>}
    </KitPanel>
  );
}

/** "Label: value" pairs in two columns (label ink-3, same size as the value). Long values truncate with a tooltip. */
export function KeyValues({ rows }: { rows: { label: string; value: ReactNode; mono?: boolean }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-8 gap-y-2.5 px-5 py-4">
      {rows.map(({ label, value, mono }) => (
        <div key={label} className="flex min-w-0 items-baseline gap-1.5 text-13">
          <dt className="shrink-0 text-ink-3">{label}:</dt>
          <dd className={cn('min-w-0 truncate text-ink', mono && 'font-mono text-12')} title={typeof value === 'string' ? value : undefined}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

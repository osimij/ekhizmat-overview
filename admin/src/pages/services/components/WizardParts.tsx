import { Fragment, useId, type ReactNode } from 'react';
import { Icon, type IconName, type TileShape, type TileTone } from '@/components';
import { cn } from '@/lib/cn';

/* ── Step navigation (Figma "Navigation - Шаги создания услуги") ─────────── */

export function WizardSteps({
  steps, current, maxReached, onStep, label,
}: { steps: string[]; current: number; maxReached: number; onStep: (n: number) => void; label: string }) {
  return (
    <nav aria-label={label} className="flex min-h-8 flex-wrap items-center gap-2">
      {steps.map((title, i) => {
        const n = i + 1;
        const active = n === current;
        const reachable = n <= maxReached && !active;
        return (
          <Fragment key={title}>
            <button
              type="button"
              disabled={!reachable}
              aria-current={active ? 'step' : undefined}
              onClick={() => onStep(n)}
              className={cn(
                'flex min-h-8 shrink-0 items-center gap-2 rounded-pill border px-3 py-[5px] text-13 transition-colors',
                active ? 'border-transparent bg-blue text-white' : 'border-line-in bg-bg text-ink-3',
                reachable && 'cursor-pointer hover:bg-hover hover:text-ink',
                !reachable && !active && 'cursor-default',
              )}
            >
              <span>{n}.</span>
              <span>{title}</span>
            </button>
            {i < steps.length - 1 && <span aria-hidden className="h-px min-w-6 flex-1 bg-line" />}
          </Fragment>
        );
      })}
    </nav>
  );
}

/* ── Wizard card + section heading ─────────────────────────────────────── */

export function WizardCard({ title, lead, children, actions }: { title: ReactNode; lead: ReactNode; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mt-5 rounded-18 border border-line-in bg-panel p-4">
      <section>
        <h2 className="h2 text-ink">{title}</h2>
        <p className="max-w-[488px] pt-1 text-13 text-ink-2">{lead}</p>
        {children}
        {actions && <div className="flex flex-wrap items-center justify-end gap-2 pt-5">{actions}</div>}
      </section>
    </div>
  );
}

/* ── Radio option row with a coloured tile (".opt") ───────────────────── */

const shapeClass: Record<TileShape, string> = {
  squircle: 'rounded-[32%]',
  soft: 'rounded-[24%]',
  leaf: 'rounded-[50%_18%_50%_18%]',
  circle: 'rounded-full',
};

export function ChoiceOption({
  name, checked, onChange, disabled, icon, tone, shape = 'squircle', title, description, chip, className,
}: {
  name: string;
  checked: boolean;
  onChange?: () => void;
  disabled?: boolean;
  icon: IconName;
  tone: TileTone;
  shape?: TileShape;
  title: ReactNode;
  description: ReactNode;
  chip?: ReactNode;
  className?: string;
}) {
  const titleId = useId();
  return (
    <label
      aria-disabled={disabled || undefined}
      className={cn(
        // `choice`: white card with a hairline; checked → blue ring + faint tint (index.css).
        'choice flex items-center gap-4 rounded-14 py-3 pl-4 pr-4',
        disabled && 'opacity-[.62]',
        className,
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        aria-labelledby={titleId}
        className="size-[18px]"
      />
      {/* The tile keeps its own colour when checked: the ring already says «selected». */}
      <span
        className={cn('grid size-9 shrink-0 place-items-center', shapeClass[shape])}
        style={{ background: `var(--t-${tone}-bg)`, color: `var(--t-${tone}-fg)` }}
      >
        <Icon name={icon} size={18} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <b id={titleId} className="text-14 font-medium text-ink">{title}</b>
        <span className="max-w-[420px] pt-0.5 text-13 text-ink-2">{description}</span>
      </span>
      {chip && <MetaChip>{chip}</MetaChip>}
    </label>
  );
}

export function MetaChip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('shrink-0 rounded-pill bg-field px-3 py-1 text-12 text-ink-2', className)}>{children}</span>;
}

/* ── Notes (".note-info" / ".note-warn") ─────────────────────────────── */

export function Note({ tone = 'info', children, className, role }: { tone?: 'info' | 'warn'; children: ReactNode; className?: string; role?: 'alert' | 'status' | 'note' }) {
  return (
    <div
      role={role}
      className={cn(
        'flex items-start gap-3 rounded-14 bg-field-on-panel px-4 py-3 text-13 text-ink-2',
        className,
      )}
    >
      <Icon name="info" size={18} className={cn('mt-px shrink-0', tone === 'info' ? 'text-blue' : 'text-amber-glyph')} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/* ── Key/value review list (".review .rv") ─────────────────────────────── */

export function ReviewList({ rows, label }: { rows: [string, ReactNode][]; label?: string }) {
  return (
    <dl aria-label={label} className="mt-4 rounded-14 border border-line-in">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[180px_1fr] gap-4 border-t border-line-in px-4 py-3 first:border-t-0">
          <dt className="text-13 text-ink-3">{k}</dt>
          <dd className="text-14 text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

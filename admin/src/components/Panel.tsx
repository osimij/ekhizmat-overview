import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Icon, type IconName } from './Icon';

/**
 * White section surface used by every registry and detail page
 * (live app `.panel`): lifted with the card shadow. `bordered` is kept for callers; every panel is lifted now.
 */
export function Panel({
  children, className, labelledBy, label,
}: { children: ReactNode; className?: string; labelledBy?: string; label?: string; /** Kept for callers; every panel is lifted now. */ bordered?: boolean }) {
  return (
    <section
      aria-labelledby={labelledBy}
      aria-label={label}
      className={cn('overflow-hidden rounded-18 bg-panel shadow-card', className)}
    >
      {children}
    </section>
  );
}

/**
 * Panel heading row: px16 pt16 pb12. Title is 16px (`lg`) or 14px (`sm`),
 * Medium, with an optional 12px count line ("Всего: 40"), description and
 * right-hand controls.
 */
export function PanelHeader({
  title, id, count, description, aside, size = 'lg', divider, className,
}: {
  title: ReactNode;
  id?: string;
  count?: ReactNode;
  description?: ReactNode;
  aside?: ReactNode;
  size?: 'lg' | 'sm';
  divider?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 pb-3 pt-4', divider && 'border-b border-line-in', className)}>
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 id={id} className={cn('text-ink', size === 'lg' ? 'h2' : 'h3')}>{title}</h2>
        {count !== undefined && <span className="text-12 text-ink-3">{count}</span>}
        {description && <p className="pt-0.5 text-13 text-ink-3">{description}</p>}
      </div>
      {aside && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-3">{aside}</div>}
    </div>
  );
}

/**
 * Empty / loading / error state. `md` sits inside a panel (live app
 * `.reg-empty`); `lg` is the page-level state captured in Figma 147:2
 * ("service unavailable").
 */
export function StateBlock({
  icon = 'info', title, description, action, role = 'status', size = 'md', className,
}: {
  icon?: IconName;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  role?: 'status' | 'alert';
  size?: 'md' | 'lg';
  className?: string;
}) {
  const lg = size === 'lg';
  return (
    <div
      role={role}
      className={cn(
        'flex flex-col items-center justify-center gap-2 text-center',
        lg ? 'min-h-[240px] px-5 py-8' : 'px-6 py-10',
        className,
      )}
    >
      <Icon name={icon} size={lg ? 28 : 22} className="text-ink-3" />
      <p className="pt-1 text-14 font-medium text-ink">{title}</p>
      {description && <p className={cn('max-w-[460px] text-ink-3', lg ? 'text-14' : 'text-13')}>{description}</p>}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export type NoticeTone = 'info' | 'warning' | 'success' | 'error';

const noticeTones: Record<NoticeTone, { box: string; icon: string; glyph: IconName }> = {
  info: { box: 'bg-field-on-panel text-ink-2', icon: 'text-blue', glyph: 'info' },
  warning: { box: 'bg-field-on-panel text-ink-2', icon: 'text-amber-glyph', glyph: 'info' },
  success: { box: 'bg-field-on-panel text-ink-2', icon: 'text-green-solid', glyph: 'check' },
  error: { box: 'bg-field-on-panel text-ink', icon: 'text-red-solid', glyph: 'info' },
};

/**
 * Inline note on a neutral surface; only the icon carries the tone (the
 * Linear way). 10px corners, 16px icon, 13px text. `size="sm"` is the
 * 12px icon-less note used inside dialogs.
 */
export function Notice({
  tone = 'info', children, action, icon = true, size = 'md', role, className,
}: {
  tone?: NoticeTone;
  children: ReactNode;
  action?: ReactNode;
  icon?: boolean | IconName;
  size?: 'md' | 'sm';
  role?: 'status' | 'alert' | 'note';
  className?: string;
}) {
  const t = noticeTones[tone];
  const showIcon = icon !== false && size === 'md';
  return (
    <div
      role={role ?? (tone === 'error' ? 'alert' : 'note')}
      className={cn(
        'flex items-start gap-2 rounded-10',
        size === 'md' ? 'px-3 py-2.5 text-13' : 'px-3 py-2 text-12',
        t.box,
        className,
      )}
    >
      {showIcon && <Icon name={typeof icon === 'string' ? icon : t.glyph} size={16} className={cn('mt-0.5 shrink-0', t.icon)} />}
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}

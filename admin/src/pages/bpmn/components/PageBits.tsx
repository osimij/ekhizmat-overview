import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components';
import { Icon, StatusIcon, StatusPill, lifecycle } from '@/components';
import type { VersionState } from '@/mocks/bpmn/types';
import { cn } from '@/lib/cn';
import type { Copy } from '../model/copy';
import { stateTone } from '../model/format';

/**
 * "← К реестру процессов". `size="lg"` = 40px ghost link (BPMN screens, DMN card/version),
 * `size="sm"` = 13px text link (DMN creation screens 132:2 / 136:2).
 */
export function BackLink({ to, children, size = 'lg' }: { to: string; children: ReactNode; size?: 'lg' | 'sm' }) {
  return (
    <div className="pb-3">
      <Link
        to={to}
        className={cn(
          'inline-flex items-center text-ink-2 transition-colors hover:text-ink',
          // The hover surface reaches out past the text, so the text itself lines up with the title below.
          size === 'lg' ? '-ml-2 h-8 gap-1.5 rounded-10 px-2 text-13 hover:bg-hover' : 'gap-1 text-13',
        )}
      >
        <Icon name="chev-l" size={16} />
        {children}
      </Link>
    </div>
  );
}

export function RegistryHeader({ title, subtitle, action }: { title: ReactNode; subtitle: ReactNode; action?: ReactNode }) {
  return <PageHeader size="lg" title={title} subtitle={subtitle} actions={action} />;
}

/**
 * Card / version header: the title (it may wrap), then one meta line — status, the key as a code
 * chip, "Label: value" pairs. Actions share the title's first line.
 */
export function DetailHeader({
  eyebrow, title, code, status, meta, actions,
}: { eyebrow?: ReactNode; title: ReactNode; code?: string; status?: ReactNode; meta?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex items-start justify-between gap-6">
      <div className="flex min-w-0 flex-col gap-1.5">
        {eyebrow && <span className="text-12 text-ink-3">{eyebrow}</span>}
        <h1 className="min-w-0 text-24 font-medium text-ink">{title}</h1>
        {(status || code || meta) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-13 text-ink-2">
            {status}
            {code && <span className="h-5 rounded-7 bg-field px-1.5 py-0.5 font-mono text-12 leading-4 text-ink-2">{code}</span>}
            {meta}
          </div>
        )}
      </div>
      {/* Actions stack vertically, equal width, main action first (the user's pick over a row). */}
      {actions && <div className={cn('flex shrink-0 flex-col items-stretch gap-2', eyebrow && 'mt-[22px]')}>{actions}</div>}
    </header>
  );
}

/** "Label: value" in a meta line (label ink-3, same size as the value). */
export function MetaItem({ label, children }: { label: string; children: ReactNode }) {
  return <span><span className="text-ink-3">{label}:</span> <span className="text-ink-2">{children}</span></span>;
}

/** Row / table variant: icon with the same label in its tooltip. */
export function StateIcon({ copy, state }: { copy: Copy; state: VersionState | null }) {
  return <StatusIcon status={lifecycle(state)} label={state ? copy.statuses[state] : 'статус недоступен'} />;
}

export function StatePill({ copy, state, header }: { copy: Copy; state: VersionState | null; header?: boolean }) {
  return (
    <StatusPill tone={stateTone(state)} className={header ? 'font-medium' : undefined}>
      {state ? capitalize(copy.statuses[state]) : 'Статус недоступен'}
    </StatusPill>
  );
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { ToneIcon, type TileTone } from './Tile';

/*
 * Registry list pattern, used by every list in the admin:
 * - One grid for the whole list; rows are subgrids, so columns line up across
 *   rows and every column gap is the same 32px.
 * - Title column takes the free space but its text stops at 560px and
 *   truncates first when the page narrows; meta columns keep their width.
 * - Rows: 20px side padding, 12px vertical, cells centred vertically. Bare tone-coloured icon 10px from
 *   the title. No descriptions in rows (they live on the detail page).
 * - Trailing column: a lifecycle <StatusIcon>, a chevron, or row actions.
 */

type Trailing = 'status' | 'chevron' | 'actions' | 'none';

/** Track for the trailing column: its 24px glyph + the row's 20px right padding (subgrid padding eats into edge tracks). */
const trailingTrack: Record<Trailing, string> = {
  status: '44px',
  chevron: '44px',
  actions: 'auto',
  none: '',
};

export function RowList({
  meta = [], trailing = 'status', label, children, className,
}: {
  /** Max width of each meta column, e.g. [220, 260]. Columns shrink to their widest value below that. */
  meta?: number[];
  trailing?: Trailing;
  label?: string;
  children: ReactNode;
  className?: string;
}) {
  const cols = ['minmax(0,1fr)', ...meta.map((w) => `fit-content(${w}px)`), trailingTrack[trailing]].filter(Boolean).join(' ');
  const style: CSSProperties = { gridTemplateColumns: cols };
  return (
    <div role="list" aria-label={label} style={style} className={cn('grid gap-x-8 divide-y divide-line-in border-t border-line-in', className)}>
      {children}
    </div>
  );
}

const rowClass = 'col-span-full grid grid-cols-subgrid items-center px-5 py-3';

/** A whole-row link. */
export function RowLink({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <div role="listitem" className="col-span-full grid grid-cols-subgrid">
      <Link to={to} className={cn(rowClass, 'transition-colors hover:bg-hover', className)}>{children}</Link>
    </div>
  );
}

/** A row that isn't a link (it has its own actions). */
export function RowItem({ children, className }: { children: ReactNode; className?: string }) {
  return <div role="listitem" className={cn(rowClass, className)}>{children}</div>;
}

/** Identity cell: bare icon · title (one line, truncates) · optional subtitle and extra line. */
export function RowTitle({
  icon, tone = 'blue', title, titleAside, subtitle, mono, monoSubtitle, extra,
}: {
  icon: ReactNode;
  tone?: TileTone;
  title: ReactNode;
  /** Inline after the title (a code chip, a status icon). */
  titleAside?: ReactNode;
  subtitle?: ReactNode;
  /** Title is a machine code (template code): JetBrains Mono, 13px. */
  mono?: boolean;
  /** Subtitle is a key / id: mono 12px. */
  monoSubtitle?: boolean;
  extra?: ReactNode;
}) {
  const titleText = typeof title === 'string' ? title : undefined;
  const subText = typeof subtitle === 'string' ? subtitle : undefined;
  return (
    <span className="flex min-w-0 max-w-[560px] gap-2.5">
      <ToneIcon tone={tone}>{icon}</ToneIcon>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2">
          <b title={titleText} className={cn('truncate font-medium text-ink', mono ? 'font-mono text-13' : 'text-14')}>{title}</b>
          {titleAside}
        </span>
        {subtitle !== undefined && subtitle !== null && (
          <span title={subText} className={cn('truncate pt-0.5 text-ink-3', monoSubtitle ? 'font-mono text-12' : 'text-12')}>{subtitle}</span>
        )}
        {extra}
      </span>
    </span>
  );
}

/** Meta cell: medium 13px value over a 12px ink-3 line; both truncate. */
export function RowMeta({ primary, secondary }: { primary: ReactNode; secondary?: ReactNode }) {
  return (
    <span className="flex min-w-0 flex-col">
      <b title={typeof primary === 'string' ? primary : undefined} className="truncate text-13 font-medium text-ink">{primary}</b>
      {secondary !== undefined && (
        <span title={typeof secondary === 'string' ? secondary : undefined} className="truncate pt-0.5 text-12 text-ink-3">{secondary}</span>
      )}
    </span>
  );
}

/** Trailing cell, right-aligned; the row centres every cell vertically. */
export function RowEnd({ children }: { children: ReactNode }) {
  return <span className="flex h-5 items-center justify-end gap-1 justify-self-end">{children}</span>;
}

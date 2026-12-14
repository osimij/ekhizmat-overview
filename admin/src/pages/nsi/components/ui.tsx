import type { ReactNode } from 'react';
import { Button, StatusIcon, StatusPill, lifecycle, type Tone } from '@/components';
import { Notice as KitNotice, PageHeader, Pagination, StateBlock as KitStateBlock } from '@/components';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import type { ReferenceStatus } from '@/mocks/nsi/references';

/*
 * Section-local building blocks shared by the NSI screens (Figma page 78:6).
 * Promotion candidates: Panel/PanelHeader, StateBlock, CodeChip, MetaList,
 * SummaryBox, Notice, DataTable, TablePager.
 */

export function NsiPageHeader({ title, subtitle }: { title: ReactNode; subtitle?: ReactNode }) {
  return <PageHeader size="lg" title={title} subtitle={subtitle} />;
}

export { Panel, PanelHeader } from '@/components';



/** НСИ states use the large page-level variant captured in Figma 147:2. */
export function StateBlock(props: ComponentProps<typeof KitStateBlock>) {
  return <KitStateBlock size="lg" {...props} />;
}

export function RetryButton({ onClick }: { onClick: () => void }) {
  return <Button size="sm" variant="secondary" onClick={onClick}>Повторить</Button>;
}

/** Grey monospace code chip next to a row title. */
export function CodeChip({ children, size = 'md' }: { children: ReactNode; size?: 'md' | 'sm' }) {
  return (
    <code
      className={cn(
        'inline-flex shrink-0 rounded-7 bg-field px-1.5 py-0.5 font-mono',
        size === 'md' ? 'text-12 text-ink-3' : 'text-11 leading-4 text-ink-2',
      )}
    >
      {children}
    </code>
  );
}

/** Inline definition list: 15px ink-3 term + 12px ink-2 value (as captured). */
export function MetaList({ items, className }: { items: { label: ReactNode; value: ReactNode }[]; className?: string }) {
  return (
    // Label and value share one size; the label is quieter and ends with a colon
    // so "Родительская категория: Корневая" never reads as one phrase.
    <dl className={cn('flex flex-wrap gap-x-4 gap-y-1 pt-1 text-12', className)}>
      {items.map((it, i) => (
        <div key={i} className="flex items-baseline gap-1">
          <dt className="text-ink-3 after:content-[':']">{it.label}</dt>
          <dd className="text-ink-2">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const refTones: Record<ReferenceStatus, Tone> = {
  draft: 'amber', review: 'amber', approved: 'green', published: 'green', inactive: 'gray',
};
export const refStatusLabel: Record<ReferenceStatus, string> = {
  draft: 'Черновик', review: 'На проверке', approved: 'Одобрен', published: 'Опубликован', inactive: 'Неактивен',
};

export function RefStatusIcon({ status }: { status: ReferenceStatus }) {
  return <StatusIcon status={lifecycle(status)} label={refStatusLabel[status]} />;
}

export function RefStatusPill({ status }: { status: ReferenceStatus }) {
  return <StatusPill tone={refTones[status]}>{refStatusLabel[status]}</StatusPill>;
}

/** Grey summary card in delete / services dialogs: label, bold name, mono code. */
export function SummaryBox({ label, name, code }: { label: ReactNode; name: ReactNode; code: ReactNode }) {
  return (
    <div className="grid gap-2 rounded-14 bg-field p-4">
      <span className="text-13 text-ink-3">{label}</span>
      <strong className="text-14 font-medium text-ink">{name}</strong>
      <code className="font-mono text-12 text-ink-3">{code}</code>
    </div>
  );
}

const nsiTones = { amber: 'warning', 'amber-ink': 'warning', blue: 'info' } as const;
/** 12px icon-less note inside dialogs. */
export function Notice({ tone, children, className, role }: { tone: keyof typeof nsiTones; children: ReactNode; className?: string; role?: 'status' | 'alert' | 'note' }) {
  return <KitNotice size="sm" tone={nsiTones[tone]} role={role} className={className}>{children}</KitNotice>;
}

export function InfoNotice({ children }: { children: ReactNode }) {
  return <KitNotice tone="warning" role="status">{children}</KitNotice>;
}

/** Inline form error box shown above dialog actions: neutral box, red title. */
export function FormError({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div role="alert" className="flex flex-col gap-1 rounded-14 bg-field-on-panel px-4 py-3 text-13 text-ink-2">
      <strong className="font-medium text-red-ink">{title}</strong>
      <span>{children}</span>
    </div>
  );
}

/** Right-aligned dialog actions row. */
export function DialogActions({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex justify-end gap-3', className)}>{children}</div>;
}

/* ---------- tables (ReferenceEntryTable / ReferenceVersionTable) ---------- */

export type Column<T> = {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
};

export function DataTable<T>({ columns, rows, rowKey }: { columns: Column<T>[]; rows: T[]; rowKey: (row: T, i: number) => string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn('border-b border-line-in px-4 py-3 text-12 text-ink-3 first:pl-5 last:pr-5', c.className)}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={rowKey(r, i)} className="border-t border-line-in first:border-t-0">
              {columns.map((c) => (
                <td key={c.key} className={cn('px-4 py-3 align-middle text-13 text-ink first:pl-5 last:pr-5', c.className)}>
                  {c.cell(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TablePager({ nextLabel = 'Далее', ...rest }: { page: number; pages: number; onPage: (p: number) => void; nextLabel?: string }) {
  return <Pagination prevLabel="Назад" nextLabel={nextLabel} {...rest} />;
}

export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

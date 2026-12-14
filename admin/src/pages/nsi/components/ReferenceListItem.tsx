import type { ReactNode } from 'react';
import { Icon, RowEnd, RowLink, RowMeta, RowTitle } from '@/components';
import type { ReferenceStatus } from '@/mocks/nsi/references';
import { RefStatusIcon } from './ui';

/**
 * Reference directory / queue row on the shared registry list (see RowList):
 * icon · title / code · one meta column per pair (value over label) · status.
 */
export function ReferenceListItem({
  to, title, subtitle, status, meta, note,
}: {
  to: string;
  title: ReactNode;
  subtitle: ReactNode;
  status: ReferenceStatus | null;
  meta: { label: string; value: ReactNode }[];
  /** Change reason (queue rows): one truncated line under the code. */
  note?: ReactNode;
}) {
  return (
    <RowLink to={to}>
      <RowTitle
        icon={<Icon name="rings" size={18} />}
        tone="gray"
        title={title}
        subtitle={subtitle}
        extra={note ? <span title={typeof note === 'string' ? note : undefined} className="truncate pt-0.5 text-12 text-ink-3">{note}</span> : undefined}
      />
      {meta.map((m, i) => <RowMeta key={i} primary={m.value} secondary={m.label.toLowerCase()} />)}
      <RowEnd>{status && <RefStatusIcon status={status} />}</RowEnd>
    </RowLink>
  );
}

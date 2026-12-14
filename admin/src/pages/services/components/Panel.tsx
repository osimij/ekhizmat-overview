import type { ComponentProps } from 'react';
import { Icon, PanelHeader as KitPanelHeader, StateBlock } from '@/components';
import { cn } from '@/lib/cn';

export { Panel } from '@/components';

/** Services naming kept: `titleId`, default 16px title; `h2-lg` = 24px. Styling lives in the kit. */
export function PanelHeader({ titleId, size = 'h3', ...rest }: Omit<ComponentProps<typeof KitPanelHeader>, 'id' | 'size'> & { titleId?: string; size?: 'h3' | 'h2-lg' }) {
  return <KitPanelHeader id={titleId} size={size === 'h3' ? 'sm' : 'lg'} {...rest} />;
}

export { Pagination as PanelPagination } from '@/components';

export function PanelState(props: ComponentProps<typeof StateBlock>) {
  return <StateBlock className="border-t border-line-in" {...props} />;
}

/** Result glyph used by readiness checks and sandbox runs (green tick / amber info / red cross), no background. */
export function ResultMark({ tone, size = 26 }: { tone: 'ok' | 'warn' | 'fail'; size?: number }) {
  const cls = tone === 'ok' ? 'text-green-solid' : tone === 'warn' ? 'text-amber-glyph' : 'text-red-solid';
  return (
    <span className={cn('grid shrink-0 place-items-center', cls)} style={{ width: size, height: size }}>
      <Icon name={tone === 'ok' ? 'check' : tone === 'warn' ? 'info' : 'x'} size={Math.round(size * 0.54)} />
    </span>
  );
}

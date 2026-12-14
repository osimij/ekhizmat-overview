import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type TileTone =
  | 'blue' | 'rose' | 'amber' | 'green' | 'indigo' | 'terra' | 'violet'
  | 'slate' | 'teal' | 'pink' | 'steel' | 'gray' | 'cyan' | 'olive';
export type TileShape = 'squircle' | 'soft' | 'leaf' | 'circle';

const shapes: Record<TileShape, string> = {
  squircle: 'rounded-[32%]',              // 14.08 / 44
  soft: 'rounded-[24%]',                  // 10.56 / 44
  leaf: 'rounded-[50%_18%_50%_18%]',      // 22 / 7.92 alternating corners
  circle: 'rounded-full',
};

/** Coloured icon tile (44px in Figma). Background/foreground come from the --t-* token pairs. */
export function Tile({
  tone = 'blue', shape = 'squircle', size = 44, children, className,
}: { tone?: TileTone; shape?: TileShape; size?: number; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn('grid shrink-0 place-items-center', shapes[shape], className)}
      style={{ width: size, height: size, background: `var(--t-${tone}-bg)`, color: `var(--t-${tone}-fg)` }}
    >
      {children}
    </span>
  );
}

/**
 * Bare row icon: the tile's foreground colour, no background. Used in list
 * rows, where a tinted square per row is noise. Sits on the title's first
 * 20px line, nudged 1px down: glyph centres of text sit below the line-box centre.
 */
export function ToneIcon({ tone = 'blue', children, className }: { tone?: TileTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('mt-px grid h-5 shrink-0 place-items-center', className)} style={{ color: `var(--t-${tone}-fg)` }}>
      {children}
    </span>
  );
}

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import * as H from '@hugeicons/core-free-icons';
import type { IconSvgElement } from '@hugeicons/react';
import { cn } from '@/lib/cn';
import { Icon } from './Icon';

/**
 * Lifecycle status as a coloured 24px glyph on no background (the Linear
 * way); hover shows the status name and what it means. Used in list rows and tables, where a text pill per row is
 * noise. Detail-page headers keep the text <StatusPill>.
 */
export type Lifecycle =
  | 'draft' | 'review' | 'approved' | 'publishing' | 'published'
  | 'failed' | 'superseded' | 'retired' | 'unknown';

const meta: Record<Lifecycle, { icon: IconSvgElement; fg: string; hint: string }> = {
  draft:      { icon: H.PencilEdit01Icon,     fg: 'text-amber-glyph',  hint: 'Можно редактировать. Пользователи эту версию не видят.' },
  review:     { icon: H.Clock01Icon,          fg: 'text-blue',         hint: 'Отправлено на согласование и ожидает решения.' },
  approved:   { icon: H.Tick02Icon,           fg: 'text-blue',         hint: 'Согласовано и готово к публикации.' },
  publishing: { icon: H.Loading03Icon,        fg: 'text-blue',         hint: 'Публикация выполняется.' },
  // Approved = single tick, published = double tick: one step further along.
  published:  { icon: H.TickDouble02Icon,     fg: 'text-green-solid',  hint: 'Опубликовано и действует для пользователей.' },
  failed:     { icon: H.Alert02Icon,          fg: 'text-red-solid',    hint: 'Публикация не удалась. Откройте, чтобы увидеть причину.' },
  superseded: { icon: H.Time04Icon,           fg: 'text-ink-faint',    hint: 'Заменено более новой опубликованной версией.' },
  retired:    { icon: H.Archive02Icon,        fg: 'text-ink-faint',    hint: 'Больше не используется.' },
  unknown:    { icon: H.InformationCircleIcon, fg: 'text-ink-faint',    hint: 'Статус сейчас недоступен.' },
};

/** Maps any of the app's status enums (DRAFT, inReview, IN_REVIEW, archived, inactive…) onto one lifecycle. */
export function lifecycle(status: string | null | undefined): Lifecycle {
  switch ((status ?? '').toLowerCase().replace(/_/g, '')) {
    case 'draft': return 'draft';
    case 'review': case 'inreview': case 'pendingreview': return 'review';
    case 'approved': return 'approved';
    case 'publishing': return 'publishing';
    case 'published': case 'active': return 'published';
    case 'failed': return 'failed';
    case 'superseded': return 'superseded';
    case 'retired': case 'archived': case 'inactive': return 'retired';
    default: return 'unknown';
  }
}

const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function StatusIcon({
  status, label, hint, className,
}: {
  status: Lifecycle;
  /** The domain's own name for the status («Черновая редакция», «активна»). */
  label: string;
  /** Overrides the default meaning when a section's status means something more specific. */
  hint?: ReactNode;
  className?: string;
}) {
  const m = meta[status];
  const ref = useRef<HTMLSpanElement>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const timer = useRef<number>(undefined);

  const show = () => {
    window.clearTimeout(timer.current);
    // Short delay so sweeping the cursor down a list doesn't flash every tooltip.
    timer.current = window.setTimeout(() => ref.current && setRect(ref.current.getBoundingClientRect()), 250);
  };
  const hide = () => { window.clearTimeout(timer.current); setRect(null); };

  useEffect(() => {
    if (!rect) return;
    window.addEventListener('scroll', hide, true);
    return () => window.removeEventListener('scroll', hide, true);
  }, [rect]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const text = upperFirst(label);
  const meaning = hint ?? m.hint;

  return (
    <span
      ref={ref}
      role="img"
      aria-label={`${text}. ${typeof meaning === 'string' ? meaning : ''}`.trim()}
      onMouseEnter={show}
      onMouseLeave={hide}
      // -my-0.5: the 24px hit area centres on a 20px text line without growing the row.
      className={cn('-my-0.5 grid size-6 shrink-0 place-items-center', m.fg, className)}
    >
      <Icon icon={m.icon} size={16} strokeWidth={1.8} />
      {rect && createPortal(
        // Anchored above the icon, right-aligned to it: status icons sit at the
        // right edge of rows, so a centred tooltip would run off the sheet.
        <div
          role="tooltip"
          className="pointer-events-none fixed z-[70] w-max max-w-[240px] origin-bottom-right animate-[pop-in_.12s_var(--ease)] rounded-10 bg-ink px-2.5 py-1.5 text-12 text-white shadow-veil"
          style={{ left: rect.right + 4, top: rect.top - 6, translate: '-100% -100%' }}
        >
          <p className="font-medium">{text}</p>
          <p className="text-white/70">{meaning}</p>
        </div>,
        document.body,
      )}
    </span>
  );
}

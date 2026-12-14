import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components';
import { Notice as KitNotice } from '@/components';
import { cn } from '@/lib/cn';

/**
 * Builder-local primitives. Candidates for promotion to src/components:
 * Toggle (46×28 Figma switch), Notice (WorkspaceNotice), InfoNote, LocaleTabs.
 */

/** Figma ToggleList switch: 46×28 blue track, 22px white knob; disabled = 50% opacity. */
export function Toggle({
  checked, onChange, disabled, label,
}: { checked: boolean; onChange?: (next: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={cn(
        'relative h-7 w-[46px] shrink-0 rounded-pill transition-colors duration-150 ease-ui disabled:cursor-default disabled:opacity-50',
        checked ? 'bg-blue' : 'bg-track-off',
      )}
    >
      <span
        className={cn(
          'absolute top-[3px] size-[22px] rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/18%)] transition-[left] duration-150 ease-ui',
          checked ? 'left-[21px]' : 'left-[3px]',
        )}
      />
    </button>
  );
}

export function Notice({ children, className, role }: { children: ReactNode; className?: string; role?: 'status' | 'alert' }) {
  return <KitNotice tone="warning" role={role} className={className}>{children}</KitNotice>;
}

/** Blue note with a star (fields.note). */
export function InfoNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-start gap-3 rounded-14 bg-blue-tint px-4 py-3', className)}>
      <Icon name="star8" size={20} className="mt-px shrink-0 text-blue-ink" />
      <p className="text-13 text-ink-2">{children}</p>
    </div>
  );
}

/** Figma "EditorHeading": kicker with 13px icon, 24px title, 15px lead. */
export function EditorHeading({ icon, kick, title, children, className }: { icon: IconName; kick: string; title: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col', className)}>
      <span className="flex h-[25.8px] items-start gap-1.5 pt-[1.2px] text-12 text-ink-3">
        <Icon name={icon} size={13} className="mt-[3px]" />
        {kick}
      </span>
      <h1 className="text-24 font-medium text-ink">{title}</h1>
      <p className="max-w-[568px] pt-1.5 text-14 text-ink-2">{children}</p>
    </div>
  );
}

/** Uppercase section label ("Способы доставки", "Настройки услуги"…). */
export function SectionKicker({ children, className, aside }: { children: ReactNode; className?: string; aside?: ReactNode }) {
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <span className="text-12 text-ink-3">{children}</span>
      {aside}
    </div>
  );
}

/** White list of label + switch rows (Figma "ToggleList"). */
export function ToggleList({
  items, checked, disabled, disabledItems = [], onChange, className,
}: {
  items: string[];
  checked: boolean[];
  disabled?: boolean;
  disabledItems?: number[];
  onChange?: (index: number, next: boolean) => void;
  className?: string;
}) {
  return (
    <div className={cn('overflow-hidden rounded-18 bg-panel', className)}>
      {items.map((item, i) => (
        <div key={item} className={cn('flex items-center gap-4 px-4 py-3', i > 0 && 'border-t border-line-in')}>
          <div className="min-w-0 flex-1">
            <p className="text-14 font-medium text-ink">{item}</p>
            <p className="text-13 text-ink-3">
              {i === 0 ? 'рекомендуется · включено' : 'настройка процесса'}
            </p>
          </div>
          <Toggle
            label={item}
            checked={checked[i] ?? false}
            disabled={disabled || disabledItems.includes(i)}
            onChange={(next) => onChange?.(i, next)}
          />
        </div>
      ))}
    </div>
  );
}

/** Equal-width TJ / RU / EN pill tabs used by the localized content editors. */
export function LocaleTabs<T extends string>({
  options, value, onChange, label, className,
}: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string; className?: string }) {
  return (
    <div role="tablist" aria-label={label} className={cn('flex rounded-pill bg-field p-[3px]', className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'h-8 flex-1 rounded-pill text-13 font-medium transition-colors',
              active ? 'bg-panel text-ink shadow-[0_1px_2px_rgb(0_0_0/6%)]' : 'text-ink-2 hover:text-ink',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Small key/value cell used by the NSI card and tariff summaries. */
export function Definition({ term, children }: { term: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col">
      <dt className="text-12 text-ink-3">{term}</dt>
      <dd className="pt-[3px] text-13 text-ink">{children}</dd>
    </div>
  );
}

/** Label (13px) above a control, with optional hint. Thin wrapper so labels match Figma spacing. */
export function LabeledControl({
  label, hint, required, children, className, htmlFor,
}: { label: ReactNode; hint?: ReactNode; required?: boolean; children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={cn('flex flex-col', className)}>
      <label htmlFor={htmlFor} className="pb-1.5 text-13 font-medium text-ink">
        {label}
        {required && <span className="text-red"> *</span>}
      </label>
      {children}
      {hint && <p className="pt-2 text-12 text-ink-3">{hint}</p>}
    </div>
  );
}

/** Grey control styles reused across stages (matches kit Input but lets callers size it). */
export const controlClass =
  'w-full rounded-10 bg-field px-3 text-13 text-ink outline-none transition-shadow placeholder:text-ink-3 focus:ring-2 focus:ring-focus read-only:bg-field-on-panel read-only:text-ink-3 read-only:focus:ring-0 disabled:bg-field-on-panel disabled:text-ink-3';

import { cn } from '@/lib/cn';

export type SegmentOption<T extends string> = { value: T; label: string; disabled?: boolean };

/** Figma "Фильтр по статусу": grey pill track, white active thumb. */
export function SegmentedControl<T extends string>({
  options, value, onChange, label, className, vertical,
}: { options: SegmentOption<T>[]; value: T; onChange: (v: T) => void; label: string; className?: string; vertical?: boolean }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-orientation={vertical ? 'vertical' : undefined}
      // Vertical: separate tiles with a gap, no shared track.
      className={cn(vertical ? 'flex flex-col gap-1' : 'inline-flex gap-0.5 rounded-10 bg-track p-0.5', className)}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
            className={cn(
              vertical ? 'h-8 rounded-10 px-3 text-left text-13 transition-colors' : 'h-7 rounded-7 px-3 text-13 transition-colors',
              active ? 'bg-panel text-ink shadow-raised' : vertical ? 'bg-track text-ink-2 hover:text-ink' : 'text-ink-2 hover:text-ink',
              'disabled:cursor-not-allowed disabled:text-ink-faint disabled:hover:text-ink-faint',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

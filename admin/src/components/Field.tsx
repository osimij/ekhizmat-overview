import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { Icon } from './Icon';

/** Label (13px Medium ink) → control → hint (12px ink-3). */
export function Field({
  label, hint, error, children, className, htmlFor,
}: { label?: ReactNode; hint?: ReactNode; error?: ReactNode; children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={cn('flex flex-col', className)}>
      {label && <label htmlFor={htmlFor} className="pb-1.5 text-13 font-medium text-ink">{label}</label>}
      {children}
      {error ? (
        <p className="pt-1.5 text-12 text-red-ink">{error}</p>
      ) : hint ? (
        <p className="pt-1.5 text-12 text-ink-3">{hint}</p>
      ) : null}
    </div>
  );
}

const control =
  'w-full rounded-10 bg-field px-3 text-13 text-ink outline-none transition-shadow placeholder:text-ink-3 focus:ring-2 focus:ring-focus';

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(control, 'h-9', className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(control, 'min-h-[88px] resize-y py-2', className)} {...rest} />;
}

/** Labelled input in one call. */
export function TextField({
  label, hint, error, className, id, ...rest
}: { label?: ReactNode; hint?: ReactNode; error?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Field label={label} hint={hint} error={error} htmlFor={fieldId} className={className}>
      <Input id={fieldId} {...rest} />
    </Field>
  );
}

type SelectSize = 'lg' | 'sm';
const selectSizes: Record<SelectSize, string> = {
  lg: 'h-9 rounded-10 pl-3 pr-9 text-13',  // form select
  sm: 'h-8 rounded-10 pl-3 pr-8 text-13',  // toolbar filter dropdown
};

/** Native select, styled. Figma shows a grey square where the chevron should be (capture artifact). */
export function Select({
  size = 'lg', className, children, ...rest
}: { size?: SelectSize } & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'>) {
  return (
    <span className={cn('relative inline-flex', className)}>
      <select
        className={cn('w-full appearance-none bg-field text-ink outline-none focus:ring-2 focus:ring-focus', selectSizes[size])}
        {...rest}
      >
        {children}
      </select>
      <Icon name="chev-d" size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
    </span>
  );
}

export function SearchInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <span className={cn('relative inline-flex', className)}>
      <Icon name="search" size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
      <input
        type="search"
        className="h-8 w-full rounded-10 bg-field pl-9 pr-3 text-13 text-ink outline-none placeholder:text-ink-3 focus:ring-2 focus:ring-focus"
        {...rest}
      />
    </span>
  );
}

export function Checkbox({ label, className, ...rest }: { label: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn('inline-flex cursor-pointer items-center gap-2.5 text-14 text-ink', className)}>
      <input type="checkbox" className="size-[18px] accent-[var(--blue)]" {...rest} />
      {label}
    </label>
  );
}

export function Switch({
  checked, onChange, label,
}: { checked: boolean; onChange: (next: boolean) => void; label?: ReactNode }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-14 text-ink">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn('relative h-6 w-10 rounded-pill transition-colors', checked ? 'bg-blue' : 'bg-track-off')}
      >
        <span className={cn('absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]', checked ? 'left-[18px]' : 'left-0.5')} />
      </button>
      {label}
    </label>
  );
}

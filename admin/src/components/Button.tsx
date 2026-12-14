import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-soft' | 'link';
type Size = 'md' | 'sm';

const base =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-10 font-medium transition-colors duration-150 ease-ui disabled:cursor-not-allowed disabled:opacity-50';

const variants: Record<Variant, string> = {
  primary: 'bg-blue text-white hover:bg-blue-hover active:bg-blue-press',
  // Raised white: reads as a button on every surface (inputs are grey wells, status text is flat).
  secondary: 'bg-panel text-ink shadow-raised hover:bg-field-on-panel active:bg-field',
  ghost: 'bg-transparent text-ink-2 hover:bg-hover hover:text-ink',
  danger: 'bg-red-fill text-white hover:bg-red',
  // Destructive triggers (rows, toolbars). Filled `danger` is only for the final confirm in a dialog.
  'danger-soft': 'bg-red-tint text-red-ink hover:bg-[color-mix(in_srgb,var(--red-tint),var(--red-ink)_12%)]',
  link: 'bg-transparent text-blue-ink hover:underline !p-0 !h-auto',
};

// Compact: md 32px (page and dialog actions), sm 28px (in-row, toolbar).
const sizes: Record<Size, string> = {
  md: 'h-8 gap-1.5 px-3.5 text-13',
  sm: 'h-7 gap-1.5 px-2.5 text-12',
};

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

type CommonProps = { variant?: Variant; size?: Size; icon?: ReactNode; children?: ReactNode };

export function Button({
  variant = 'primary', size = 'md', icon, className, children, type = 'button', ...rest
}: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = 'primary', size = 'md', icon, className, children, ...rest
}: CommonProps & LinkProps) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}

export function IconButton({
  label, className, children, ...rest
}: { label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn('grid size-8 shrink-0 place-items-center rounded-10 text-ink-2 transition-colors hover:bg-hover hover:text-ink', className)}
      {...rest}
    >
      {children}
    </button>
  );
}

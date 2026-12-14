/**
 * Settings anatomy for the service builder's tabs: a centred column of groups; each group is a
 * white card of rows, label on the left and the value on the right. Read-only shows plain values
 * (never disabled controls), so viewing a foreign service reads like a document.
 */
import { useState, type ReactNode } from 'react';
import { Icon, Input, Select, Switch, Textarea } from '@/components';
import { cn } from '@/lib/cn';
import type { Locale, LocalizedText } from '@/mocks/builder/types';
import { locales, tx } from '../formbuilder/model';

export function Sheet({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto px-6 pt-4">
      {/* pt-4 + pt-16 = 80px: the line where the form card starts on the Заявление tab and where
          the section tiles start. The first group's CARD sits on that line: its title hangs above it
          (out of flow), so the tiles align with a card on every tab, not with a heading. */}
      <div
        className={cn(
          'mx-auto flex w-full max-w-[760px] flex-col gap-8 pb-16 pt-16',
          '[&>section:first-child]:relative',
          '[&>section:first-child>[data-group-head]]:absolute [&>section:first-child>[data-group-head]]:inset-x-0 [&>section:first-child>[data-group-head]]:bottom-full [&>section:first-child>[data-group-head]]:pb-2.5',
        )}
      >
        {children}
      </div>
    </main>
  );
}

export function Group({ title, hint, aside, children }: { title: string; hint?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <div data-group-head className="flex items-end justify-between gap-4 px-1">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-14 font-medium text-ink">{title}</h2>
          {hint && <p className="text-12 text-ink-3">{hint}</p>}
        </div>
        {aside}
      </div>
      <div className="flex flex-col divide-y divide-line-in rounded-18 bg-panel shadow-card">{children}</div>
    </section>
  );
}

/** «Дополнительно»: technical settings, folded by default. */
export function MoreGroup({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="flex flex-col gap-2.5">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-fit items-center gap-1.5 px-1 text-14 font-medium text-ink-2 hover:text-ink">
        <Icon name="chev-r" size={14} className={cn('transition-transform duration-150', open && 'rotate-90')} />
        Дополнительно
      </button>
      {open && <div className="flex flex-col divide-y divide-line-in rounded-18 bg-panel shadow-card">{children}</div>}
    </section>
  );
}

/** Label left (with its hint while editing), value or control right. `stack` puts the value under the label. */
export function Row({ label, hint, children, stack, readOnly }: { label: string; hint?: string; children: ReactNode; stack?: boolean; readOnly?: boolean }) {
  // Editing: the label lines up with a 36px control. Viewing: label and value share a baseline.
  const head = (
    <div className={cn('flex min-w-0 flex-col gap-0.5', !stack && !readOnly && 'pt-2')}>
      <span className="text-13 text-ink-2">{label}</span>
      {hint && !readOnly && <span className="text-12 text-ink-3">{hint}</span>}
    </div>
  );
  if (stack) return <div className="flex flex-col gap-2 px-4 py-3">{head}{children}</div>;
  return (
    <div className={cn('grid grid-cols-[220px_minmax(0,1fr)] gap-6 px-4', readOnly ? 'items-baseline py-2.5' : 'py-3')}>
      {head}
      <div className={cn('flex min-w-0 items-center', !readOnly && 'min-h-9')}>{children}</div>
    </div>
  );
}

/** A plain value; empty reads «Не задано». */
export function Value({ children, mono, empty = 'Не задано' }: { children?: ReactNode; mono?: boolean; empty?: string }) {
  const blank = children === undefined || children === null || children === '';
  return (
    <span className={cn('min-w-0 break-words', mono ? 'font-mono text-12 text-ink' : 'text-13 text-ink', blank && 'font-sans text-13 text-ink-3')}>
      {blank ? empty : children}
    </span>
  );
}

export function TextRow({
  label, hint, value, onChange, readOnly, mono, suffix, display, placeholder, numeric, width = 'w-full',
}: {
  label: string; hint?: string; value: string; onChange: (v: string) => void; readOnly: boolean;
  mono?: boolean; suffix?: string; display?: ReactNode; placeholder?: string; numeric?: boolean; width?: string;
}) {
  return (
    <Row label={label} hint={hint} readOnly={readOnly}>
      {readOnly ? <Value mono={mono}>{display ?? value}</Value> : (
        <span className={cn('flex items-center gap-2', width)}>
          <Input
            value={value}
            placeholder={placeholder}
            inputMode={numeric ? 'numeric' : undefined}
            onChange={(e) => onChange(numeric ? e.target.value.replace(/[^\d.,]/g, '') : e.target.value)}
            className={cn(mono && 'font-mono text-12', numeric && 'tabular-nums')}
          />
          {suffix && <span className="shrink-0 text-13 text-ink-3">{suffix}</span>}
        </span>
      )}
    </Row>
  );
}

export function SelectRow({ label, hint, value, options, onChange, readOnly }: { label: string; hint?: string; value: string; options: string[]; onChange: (v: string) => void; readOnly: boolean }) {
  return (
    <Row label={label} hint={hint} readOnly={readOnly}>
      {readOnly ? <Value>{value}</Value> : (
        <Select value={value} onChange={(e) => onChange(e.target.value)} className="w-full">
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </Select>
      )}
    </Row>
  );
}

/**
 * On/off setting. Viewing: an ordinary Row (grey label, «✓ Включено» in the value column, no hint),
 * so it lines up with the rows around it. Editing: text left, switch at the right edge.
 */
export function ToggleRow({ label, hint, on, onChange, readOnly }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void; readOnly: boolean }) {
  if (readOnly) {
    return (
      <Row label={label} hint={hint} readOnly>
        {on
          // Plain inline text (not flex), so the row's baseline comes from the word, not the icon.
          ? <span className="text-13 text-ink"><Icon name="check" size={14} className="mr-1.5 inline-block align-[-2px] text-green" />Включено</span>
          : <span className="text-13 text-ink-3">Выключено</span>}
      </Row>
    );
  }
  return (
    <div className="flex items-center justify-between gap-6 px-4 py-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-13 text-ink-2">{label}</span>
        {hint && <span className="text-12 text-ink-3">{hint}</span>}
      </div>
      <Switch checked={on} onChange={onChange} />
    </div>
  );
}

/**
 * Long portal text in the language picked in the header. `list` texts are one item per line and
 * read as a list; a missing translation says so instead of showing nothing.
 */
export function LongTextRow({
  label, hint, value, lang, onChange, readOnly, list, rows = 4,
}: {
  label: string; hint?: string; value: LocalizedText; lang: Locale; onChange: (v: LocalizedText) => void;
  readOnly: boolean; list?: boolean; rows?: number;
}) {
  const text = value[lang] ?? '';
  const others = locales.filter((l) => l.id !== lang && tx(value, l.id));
  const missing = !tx(value, lang) && others.length > 0;
  const langName = locales.find((l) => l.id === lang)!.name;
  return (
    <Row label={label} hint={hint} stack readOnly={readOnly}>
      {readOnly ? (
        missing ? <Value empty={`Нет перевода на ${langName}`} /> :
          !text.trim() ? <Value /> :
            list ? (
              <ul className="flex flex-col gap-1 text-13 text-ink">
                {text.split('\n').filter((x) => x.trim()).map((x, i) => (
                  <li key={i} className="flex gap-2"><span className="text-ink-faint">·</span><span className="min-w-0">{x.replace(/;$/, '')}</span></li>
                ))}
              </ul>
            ) : <p className="whitespace-pre-line text-13 text-ink">{text}</p>
      ) : (
        <Textarea
          rows={rows}
          value={text}
          placeholder={missing ? 'нет перевода' : list ? 'Один пункт в строке' : undefined}
          onChange={(e) => onChange({ ...value, [lang]: e.target.value })}
          className={cn('leading-5', missing && 'placeholder:text-amber')}
        />
      )}
    </Row>
  );
}

/** JSON / code text: mono, read-only shows it as a block. */
export function CodeRow({ label, hint, value, onChange, readOnly, placeholder }: { label: string; hint?: string; value: string; onChange: (v: string) => void; readOnly: boolean; placeholder?: string }) {
  return (
    <Row label={label} hint={hint} stack readOnly={readOnly}>
      {readOnly ? (
        value.trim()
          ? <pre className="overflow-x-auto rounded-10 bg-field-on-panel px-3 py-2.5 font-mono text-12 text-ink">{value}</pre>
          : <Value />
      ) : (
        <Textarea rows={5} value={value} spellCheck={false} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="font-mono text-12 leading-5" />
      )}
    </Row>
  );
}

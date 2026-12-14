import type { ReactNode } from 'react';
import { Icon } from '@/components';
import { cn } from '@/lib/cn';
import type { Locale } from '@/mocks/builder/types';
import { type FbField, fallback, tx } from './model';

const copy = {
  tj: { choose: 'Интихоб кунед', file: 'Файлро интихоб кунед', fileLimit: 'PDF, JPG, PNG · то 10 МБ', addRow: 'Сатр илова кунед', date: 'рр.мм.сссс', address: 'Душанбе, кӯчаи Рӯдакӣ 84', registry: 'аз феҳрист' },
  ru: { choose: 'Выберите', file: 'Выберите файл', fileLimit: 'PDF, JPG, PNG · до 10 МБ', addRow: 'Добавить строку', date: 'дд.мм.гггг', address: 'Душанбе, ул. Рудаки, 84', registry: 'из реестра' },
  en: { choose: 'Choose', file: 'Choose a file', fileLimit: 'PDF, JPG, PNG · up to 10 MB', addRow: 'Add row', date: 'dd.mm.yyyy', address: 'Dushanbe, Rudaki Ave 84', registry: 'from the registry' },
};

/**
 * One field as the citizen sees it. In the editor `label` is replaced by an inline editor
 * and inputs ignore the pointer (a click selects the field); in preview they work.
 */
export function CitizenField({
  field, lang, label, interactive, value, onValue,
}: {
  field: FbField;
  lang: Locale;
  /** Custom label node (inline editor). Defaults to the text in `lang`. */
  label?: ReactNode;
  interactive?: boolean;
  value?: string;
  onValue?: (v: string) => void;
}) {
  const t = copy[lang];
  const text = (l: FbField['label']) => tx(l, lang) || fallback(l);
  // Non-breaking space: the asterisk never wraps onto a line of its own.
  const req = field.required ? <span className="text-red-ink">{'\u00a0'}*</span> : null;
  const labelEl = <span className="text-13 font-medium text-ink">{label ?? text(field.label)}{req}</span>;
  const help = text(field.help);
  const helpEl = help ? <p className="pt-1.5 text-12 text-ink-3">{help}</p> : null;
  const placeholder = text(field.placeholder);
  const off = interactive ? '' : 'pointer-events-none';
  const control = cn('mt-2 h-9 w-full rounded-10 bg-field px-3 text-13 text-ink outline-none placeholder:text-ink-3 focus:ring-2 focus:ring-focus', off);

  switch (field.type) {
    case 'divider':
      return <hr className="my-1 border-line" />;
    case 'static-text':
      // An info note, not a grey box — so it can't be mistaken for an input.
      return (
        <div className="flex items-start gap-2.5 rounded-14 bg-blue-tint/60 px-4 py-3 text-13 text-ink">
          <Icon name="info" size={16} className="mt-0.5 shrink-0 text-blue-ink" />
          <span className="min-w-0 flex-1">{label ?? text(field.label)}</span>
        </div>
      );
    case 'consent':
      // A choice card like every other pickable option: white with a hairline, blue ring once
      // ticked. In the editor it's a div, so clicking the text edits it instead of ticking the box.
      {
        const Wrap = interactive ? 'label' : 'div';
        return (
          <Wrap className="choice flex items-start gap-3 rounded-14 px-4 py-3">
            <input type="checkbox" aria-label={text(field.label)} className={cn('mt-0.5 size-4', off)} />
            <span className="text-13 text-ink [text-wrap:pretty]">{label ?? text(field.label)}{req}</span>
          </Wrap>
        );
      }
    case 'select':
    case 'multi-select':
    case 'conditional-select':
      return (
        <div className="flex flex-col">
          {labelEl}
          <span className="relative">
            <select
              aria-label={text(field.label)}
              value={value ?? ''}
              onChange={(e) => onValue?.(e.target.value)}
              className={cn(control, 'appearance-none pr-10', !value && 'text-ink-3')}
            >
              <option value="" disabled>{placeholder || t.choose}</option>
              {field.options.map((o) => <option key={o.value} value={o.value}>{text(o.label)}</option>)}
            </select>
            <Icon name="chev-d" size={16} className="pointer-events-none absolute right-3 top-[calc(50%+4px)] -translate-y-1/2 text-ink-3" />
          </span>
          {helpEl}
        </div>
      );
    case 'segment':
      return (
        <div className="flex flex-col">
          {labelEl}
          <div className={cn('mt-2 flex gap-1 rounded-pill bg-field p-1', off)}>
            {field.options.slice(0, 4).map((o, i) => {
              const on = value ? value === o.value : i === 0;
              return (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => onValue?.(o.value)}
                  className={cn('h-8 flex-1 rounded-pill px-3 text-13', on ? 'bg-panel text-ink shadow-[0_1px_2px_rgb(0_0_0/6%)]' : 'text-ink-2')}
                >
                  {text(o.label)}
                </button>
              );
            })}
          </div>
          {helpEl}
        </div>
      );
    case 'checkboxes':
      return (
        <div className="flex flex-col">
          {labelEl}
          <div className="flex flex-col gap-2 pt-2">
            {field.options.map((o) => (
              <label key={o.value} className={cn('flex items-center gap-2.5 text-13 text-ink', off)}>
                <input type="checkbox" className="size-4 accent-[var(--blue)]" />
                {text(o.label)}
              </label>
            ))}
          </div>
          {helpEl}
        </div>
      );
    case 'file':
      return (
        <div className="flex flex-col">
          {labelEl}
          <div className={cn('mt-2 flex items-center gap-3 rounded-14 border border-dashed border-control-line px-4 py-3', off)}>
            <Icon name="upload" size={18} className="text-ink-2" />
            <span className="flex-1 text-13 text-ink">{t.file}</span>
            <span className="text-12 text-ink-3">{t.fileLimit}</span>
          </div>
          {helpEl}
        </div>
      );
    case 'date':
    case 'time':
      return (
        <div className="flex flex-col">
          {labelEl}
          <span className="relative">
            <input aria-label={text(field.label)} type={field.type} className={cn(control, 'pr-10')} />
          </span>
          {helpEl}
        </div>
      );
    case 'address':
    case 'source':
      return (
        <div className="flex flex-col">
          {labelEl}
          <span className="mt-2 inline-flex min-h-8 w-fit items-center rounded-pill bg-field px-3 text-13 text-ink">{t.address}</span>
          <span className="flex items-center gap-1.5 pt-2 text-12 text-ink-3"><Icon name="check" size={12} className="text-green" />{t.registry}</span>
        </div>
      );
    case 'input-table':
    case 'repeat-group':
      return (
        <div className="flex flex-col">
          {labelEl}
          <div className={cn('mt-2 flex items-center gap-1.5 rounded-14 border border-line px-4 py-3 text-13 text-ink-3', off)}>
            <Icon name="plus" size={14} />{t.addRow}
          </div>
          {helpEl}
        </div>
      );
    case 'textarea':
      return (
        <div className="flex flex-col">
          {labelEl}
          <textarea aria-label={text(field.label)} rows={3} placeholder={placeholder} className={cn(control, 'h-auto resize-none py-2.5')} />
          {helpEl}
        </div>
      );
    default:
      return (
        <div className="flex flex-col">
          {labelEl}
          <input
            aria-label={text(field.label)}
            placeholder={placeholder}
            type={field.type === 'number' ? 'number' : field.type === 'email' ? 'email' : field.type === 'phone' ? 'tel' : 'text'}
            className={control}
          />
          {helpEl}
        </div>
      );
  }
}

import { cn } from '@/lib/cn';
import type { LocalizedText } from '@/mocks/builder/types';

/** Figma 114:262 "FormNameEditor": white card, three 44px inputs (TJ* / RU* / EN). */
export function FormNameEditor({
  names, onChange, readOnly, className,
}: { names: LocalizedText; onChange?: (next: LocalizedText) => void; readOnly?: boolean; className?: string }) {
  const cols: { id: keyof LocalizedText; label: string; placeholder: string; required: boolean }[] = [
    { id: 'tj', label: 'Название формы (таджикский)', placeholder: 'Например: Шакли дархости иҷозатнома', required: true },
    { id: 'ru', label: 'Название формы (русский)', placeholder: 'Например: Форма заявления на лицензию', required: true },
    { id: 'en', label: 'Название формы (английский)', placeholder: 'Например: License application form', required: false },
  ];
  return (
    <section className={cn('rounded-18 bg-panel p-4', className)}>
      <h2 className="text-16 font-medium text-ink">Название формы заявления</h2>
      <p className="pt-1 text-13 text-ink-2">
        Названия на таджикском и русском языках обязательны. Английское название необязательно.
      </p>
      <div className="grid grid-cols-3 gap-3 pt-3">
        {cols.map((c) => (
          <label key={c.id} className="flex flex-col">
            <span className="min-h-[34px] pb-1.5 text-13 font-medium text-ink">
              {c.label}
              {c.required && <span className="text-red"> *</span>}
            </span>
            <textarea
              rows={2}
              value={names[c.id]}
              placeholder={c.placeholder}
              readOnly={readOnly}
              spellCheck={false}
              onChange={(e) => onChange?.({ ...names, [c.id]: e.target.value.replace(/\n/g, ' ') })}
              className={cn(
                'mt-auto h-11 resize-none overflow-hidden rounded-10 bg-field px-3 text-13 text-ink outline-none placeholder:text-ink-3 focus:ring-2 focus:ring-focus read-only:bg-field-on-panel',
                // Two-line names fill the 44px box (as in Figma); one-liners are centred.
                (names[c.id] || c.placeholder).length > 24 ? 'py-[2px]' : 'py-3',
              )}
            />
          </label>
        ))}
      </div>
    </section>
  );
}

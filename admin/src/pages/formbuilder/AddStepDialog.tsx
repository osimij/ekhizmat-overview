import { useEffect, useState } from 'react';
import { Button, Icon, Modal } from '@/components';
import { cn } from '@/lib/cn';
import type { Locale } from '@/mocks/builder/types';
import { type StepType, locales, stepDefaults, stepTypes } from './model';

/** Новый шаг (Параметры шага): pick what the step is, name it, add. */
export function AddStepDialog({
  open, lang, onClose, onAdd,
}: {
  open: boolean;
  lang: Locale;
  onClose: () => void;
  onAdd: (type: StepType, name: string) => void;
}) {
  const [type, setType] = useState<StepType>('form');
  const [name, setName] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => { if (open) { setType('form'); setName(stepDefaults.form.title[lang]); setTouched(false); } }, [open, lang]);
  const choose = (t: StepType) => { setType(t); if (!touched) setName(stepDefaults[t].title[lang]); };
  const submit = () => onAdd(type, name.trim() || stepDefaults[type].title[lang]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      width={640}
      title="Новый шаг"
      description="Что гражданин делает на этом шаге"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>Отмена</Button>
          <Button onClick={submit}>Добавить шаг</Button>
        </>
      )}
    >
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex flex-col gap-5">
        <div role="radiogroup" aria-label="Тип шага" className="grid grid-cols-3 gap-2">
          {stepTypes.map((s) => {
            const on = s.type === type;
            return (
              <button
                key={s.type}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => choose(s.type)}
                className={cn(
                  'flex flex-col items-start gap-2 rounded-14 p-3 text-left transition-[background-color,box-shadow] duration-150',
                  on ? 'bg-blue-tint/50 shadow-[0_0_0_2px_var(--focus)]' : 'bg-field-on-panel hover:bg-hover',
                )}
              >
                <span className={cn('grid size-8 place-items-center rounded-10', on ? 'bg-panel text-blue-ink' : 'bg-panel text-ink-2')}>
                  <Icon name={s.icon} size={17} />
                </span>
                <span>
                  <span className="block text-13 font-medium text-ink">{s.label}</span>
                  <span className="block text-12 text-ink-3">{s.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="flex items-center gap-2 text-12 text-ink-2">
            Название шага
            <span className="rounded-7 bg-field px-1 text-11 text-ink-3">{locales.find((l) => l.id === lang)!.label}</span>
          </span>
          <input
            value={name}
            onChange={(e) => { setName(e.target.value); setTouched(true); }}
            className="h-10 rounded-10 bg-field px-3 text-13 text-ink outline-none focus:bg-panel focus:ring-2 focus:ring-focus"
          />
          <span className="text-12 text-ink-3">Переводы на другие языки — в настройках шага справа.</span>
        </label>
      </form>
    </Modal>
  );
}

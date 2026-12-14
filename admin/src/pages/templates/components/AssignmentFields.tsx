import { Select } from '@/components';
import { cn } from '@/lib/cn';
import { PURPOSES, scopesFor, type Purpose, type Scope } from '@/mocks/templates/types';
import { ASSIGNED_HELP, purposeLabel, scopeLabel, UNASSIGNED_HELP } from '../lib/labels';
import { FormField } from './ui';

/** White, bordered "OptionSelect" look (Figma 180:1008 / 181:1008) on top of the kit Select. */
export const optionSelectClass = '[&>select]:border [&>select]:border-line [&>select]:bg-panel [&>select]:font-medium [&>select]:disabled:text-ink-faint [&>select]:disabled:opacity-100';

/** Port of DocumentTemplateAssignmentFields: purpose → compatible scope. */
export function AssignmentFields({
  purpose, scope, onChange, invalid, className,
}: {
  purpose: Purpose | '';
  scope: Scope | '';
  onChange: (field: 'purpose' | 'scope', value: string) => void;
  invalid?: boolean;
  className?: string;
}) {
  const scopes = scopesFor(purpose);
  return (
    <div className={cn('grid grid-cols-2 gap-4', className)}>
      <FormField label="Назначение документа">
        {(id) => (
          <Select id={id} value={purpose} onChange={(e) => onChange('purpose', e.target.value)} className={optionSelectClass}>
            <option value="">Без назначения</option>
            {PURPOSES.map((p) => <option key={p} value={p}>{purposeLabel[p]}</option>)}
          </Select>
        )}
      </FormField>
      <FormField label="Область назначения" error={invalid && purpose && !scope ? 'Заполните совместимое назначение. Квитанция ведомства требует владельца-ведомство, платформенная — общего шаблона.' : undefined}>
        {(id) => (
          <Select id={id} value={scope} disabled={!purpose} onChange={(e) => onChange('scope', e.target.value)} className={optionSelectClass}>
            <option value="" disabled={Boolean(purpose)}>Выберите значение</option>
            {scopes.map((s) => <option key={s} value={s}>{scopeLabel[s]}</option>)}
          </Select>
        )}
      </FormField>
      <p className="col-span-2 text-13 text-ink">{purpose ? ASSIGNED_HELP : UNASSIGNED_HELP}</p>
    </div>
  );
}

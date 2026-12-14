import type { KeyboardEvent } from 'react';
import { Icon, type IconName, type TileTone } from '@/components';
import { cn } from '@/lib/cn';
import type { StageId } from '@/mocks/builder/types';

/** Stage meta — web-dev data.ts `builderStages` + ru.json core.stages. */
export const stageMeta: Record<StageId, { title: string; description: string; icon: IconName; tone: TileTone; group: 'citizen' | 'office' }> = {
  confirm: { title: 'Подтверждение данных', description: 'из реестров · «один раз»', icon: 'shield', tone: 'slate', group: 'citizen' },
  fields: { title: 'Новые поля', description: 'новые данные для государства', icon: 'edit', tone: 'blue', group: 'citizen' },
  delivery: { title: 'Доставка и оплата', description: 'цифровая / бумажная · цена', icon: 'wallet', tone: 'amber', group: 'citizen' },
  review: { title: 'Проверка и подпись', description: 'электронная подпись · автоматически', icon: 'sign', tone: 'violet', group: 'citizen' },
  checks: { title: 'Автоматические проверки', description: 'реестры · дубликаты', icon: 'check', tone: 'teal', group: 'office' },
  route: { title: 'Рассмотрение и ответственный', description: 'ведомство · роль · SLA', icon: 'users', tone: 'steel', group: 'office' },
  issue: { title: 'Выдача документа', description: 'шаблон документа · кошелёк', icon: 'doc', tone: 'green', group: 'office' },
};

export function stepsLabel(n: number) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} шаг`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} шага`;
  return `${n} шагов`;
}

/** Figma 113:56 "Tab List - Этапы создания услуги". */
export function StagePipeline({
  citizen, office, active, fieldCount, onChange,
}: { citizen: StageId[]; office: StageId[]; active: StageId; fieldCount: number; onChange: (s: StageId) => void }) {
  const all = [...citizen, ...office];

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, id: StageId) {
    const i = all.indexOf(id);
    const map: Record<string, number> = {
      ArrowDown: (i + 1) % all.length, ArrowRight: (i + 1) % all.length,
      ArrowUp: (i - 1 + all.length) % all.length, ArrowLeft: (i - 1 + all.length) % all.length,
      Home: 0, End: all.length - 1,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    const next = all[map[e.key]];
    onChange(next);
    requestAnimationFrame(() => document.getElementById(`builder-stage-tab-${next}`)?.focus());
  }

  return (
    <nav role="tablist" aria-label="Этапы создания услуги" aria-orientation="vertical" className="flex flex-col px-4 pb-6 pt-5">
      <div className="flex items-start justify-between px-3">
        <h2 className="text-16 font-medium text-ink">Процесс</h2>
        <span className="text-12 text-ink-3">{stepsLabel(all.length)}</span>
      </div>
      <Group label="Путь гражданина" ids={citizen} active={active} fieldCount={fieldCount} onChange={onChange} onKeyDown={onKeyDown} />
      {office.length > 0 && (
        <Group label="Внутри ведомства" ids={office} active={active} fieldCount={fieldCount} onChange={onChange} onKeyDown={onKeyDown} />
      )}
    </nav>
  );
}

function Group({
  label, ids, active, fieldCount, onChange, onKeyDown,
}: {
  label: string;
  ids: StageId[];
  active: StageId;
  fieldCount: number;
  onChange: (s: StageId) => void;
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>, id: StageId) => void;
}) {
  return (
    <>
      <p className="px-3 pt-4 text-12 text-ink-3">{label}</p>
      <div className="flex flex-col gap-1 pt-2">
        {ids.map((id) => {
          const meta = stageMeta[id];
          const selected = id === active;
          return (
            <button
              key={id}
              id={`builder-stage-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="builder-stage-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(id)}
              onKeyDown={(e) => onKeyDown(e, id)}
              className={cn(
                'grid grid-cols-[30px_minmax(0,1fr)_auto] items-center gap-3 rounded-14 px-3 py-2 text-left transition-colors',
                selected ? 'bg-blue-tint' : 'hover:bg-hover',
              )}
            >
              <span
                className="grid size-[30px] place-items-center rounded-10"
                style={selected ? { background: 'var(--blue)', color: 'var(--on-blue)' } : { background: `var(--t-${meta.tone}-bg)`, color: `var(--t-${meta.tone}-fg)` }}
              >
                <Icon name={meta.icon} size={16} />
              </span>
              <span className="flex min-w-0 flex-col">
                <b className="text-14 font-medium text-ink">{meta.title}</b>
                <span className="text-12 text-ink-3">{meta.description}</span>
              </span>
              {id === 'fields' ? (
                <span className="text-12 text-ink-3">{fieldCount}</span>
              ) : id === 'route' ? (
                <span aria-hidden className="size-[7px] rounded-full bg-amber-solid" />
              ) : (
                <span />
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}

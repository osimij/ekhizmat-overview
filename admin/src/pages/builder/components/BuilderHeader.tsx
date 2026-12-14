import { useState } from 'react';
import { Avatar, Icon, Menu, MenuItem, StatusPill, Tile, type IconName } from '@/components';
import { cn } from '@/lib/cn';

export type HeaderAction = { id: string; icon: IconName; label: string; onSelect: () => void; danger?: boolean; disabled?: boolean };

/**
 * Figma 113:6 "ServiceBuilderHeader": back link · divider · teal tile + name input + status pill ·
 * save / lifecycle action / more-actions gear · language select + avatar.
 */
export function BuilderHeader({
  backLabel, onBack, nameValue, namePlaceholder, nameLabel, nameReadOnly, onNameChange,
  status, showSave, saveDisabled, onSave, primary, actions,
}: {
  backLabel: string;
  onBack: () => void;
  nameValue: string;
  namePlaceholder?: string;
  nameLabel: string;
  nameReadOnly: boolean;
  onNameChange: (v: string) => void;
  status: 'active' | 'draft';
  showSave: boolean;
  saveDisabled: boolean;
  onSave: () => void;
  primary: { label: string; icon: IconName; disabled: boolean; onClick: () => void } | null;
  actions: HeaderAction[];
}) {
  const [lang, setLang] = useState('ru');

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-panel px-4">
      <button
        type="button"
        onClick={onBack}
        className="flex h-8 items-center gap-1.5 rounded-10 px-2.5 text-13 text-ink-3 transition-colors hover:bg-hover hover:text-ink"
      >
        <Icon name="chev-l" size={16} />
        {backLabel}
      </button>
      <span aria-hidden className="mx-1 h-6 w-px bg-line" />

      <div className="flex min-w-0 items-center gap-2">
        <Tile tone="teal" shape="soft" size={30}><Icon name="cat-cert" size={16} /></Tile>
        <input
          aria-label={nameLabel}
          value={nameValue}
          placeholder={namePlaceholder}
          readOnly={nameReadOnly}
          spellCheck={false}
          size={Math.min(Math.max((nameValue || namePlaceholder || '').length, 4), 32)}
          onChange={(e) => onNameChange(e.target.value)}
          className={cn(
            'h-8 max-w-[330px] min-w-[41px] truncate rounded-10 bg-transparent px-2 text-16 font-medium text-ink outline-none placeholder:text-ink-3',
            nameReadOnly ? 'cursor-default' : 'hover:bg-hover focus:bg-field',
          )}
        />
        <StatusPill tone={status === 'active' ? 'green' : 'amber'} className="shrink-0">
          {status === 'active' ? 'активна' : 'черновик'}
        </StatusPill>
      </div>

      <div className="ml-auto flex items-center gap-2">
        {showSave && (
          <button
            type="button"
            disabled={saveDisabled}
            onClick={onSave}
            className="flex h-8 items-center gap-2 rounded-pill bg-field px-4 text-13 font-medium text-ink transition-colors hover:bg-press disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-field"
          >
            <Icon name="check" size={18} />
            Сохранить
          </button>
        )}
        {primary && (
          <button
            type="button"
            disabled={primary.disabled}
            onClick={primary.onClick}
            className={cn(
              'flex h-8 items-center gap-2 rounded-pill px-4 text-13 font-medium transition-colors',
              primary.disabled ? 'cursor-not-allowed bg-field text-ink-3' : 'bg-blue text-white hover:bg-blue-hover active:bg-blue-press',
            )}
          >
            <Icon name={primary.icon} size={18} />
            {primary.label}
          </button>
        )}
        {actions.length > 0 && (
          <Menu
            className="w-[260px] min-w-0 rounded-14 border-line p-1"
            trigger={({ toggle, open }) => (
              <button
                type="button"
                onClick={toggle}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label="Ещё действия"
                title="Ещё действия"
                className={cn('grid size-8 place-items-center rounded-pill text-blue-ink transition-colors hover:bg-press', open ? 'bg-press' : 'bg-field')}
              >
                <Icon name="gear" size={18} />
              </button>
            )}
          >
            {(close) =>
              actions.map((a) => (
                <MenuItem
                  key={a.id}
                  danger={a.danger}
                  icon={<Icon name={a.icon} size={18} className={a.danger ? undefined : 'text-blue-ink'} />}
                  onSelect={() => { close(); if (!a.disabled) a.onSelect(); }}
                >
                  {a.label}
                </MenuItem>
              ))
            }
          </Menu>
        )}
      </div>

      <div className="flex items-center gap-1 pl-1">
        <label className="relative flex h-8 w-[84px] items-center rounded-10 hover:bg-hover">
          <span className="sr-only">Язык интерфейса</span>
          <Icon name="globe" size={17} className="pointer-events-none absolute left-[9px] text-ink-2" />
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="h-8 w-full cursor-pointer appearance-none bg-transparent pl-[31px] pr-6 text-13 text-ink-2 outline-none"
          >
            <option value="ru">RU</option>
            <option value="tj">TJ</option>
            <option value="en">EN</option>
          </select>
          <Icon name="chev-d" size={13} className="pointer-events-none absolute right-2 text-ink-3" />
        </label>
        <span className="pl-2">
          <Avatar initials="РД" />
        </span>
      </div>
    </header>
  );
}

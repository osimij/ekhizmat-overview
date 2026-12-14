/**
 * Готовые поля: fields saved once with their TJ / RU / EN texts, reused in any form from the
 * builder's left panel. Created here or from a field in the builder («В готовые поля»).
 */
import { useDeferredValue, useMemo, useState } from 'react';
import { Button, ConfirmDialog, Icon, Menu, MenuItem, Modal, Page, PageHeader, Panel, PanelHeader, Select, Switch } from '@/components';
import { cn } from '@/lib/cn';
import { empty } from '@/mocks/builder/fieldTypes';
import type { FieldType, LocalizedText } from '@/mocks/builder/types';
import { type LibraryField, fallback, kindGroups, kindOf, libraryMissing, locales, placeholderTypes, staticTypes } from './model';
import { plural } from './Inspector';
import { removeReadyField, upsertReadyField, useReadyFields } from './readyFields';

const dateFmt = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' });
const inputTypes = kindGroups.flatMap((g) => g.kinds).filter((k) => !staticTypes.includes(k.type));

export function LibraryPage() {
  const ready = useReadyFields();
  const [q, setQ] = useState('');
  const query = useDeferredValue(q.trim().toLowerCase());
  const [editing, setEditing] = useState<LibraryField | 'new' | null>(null);
  const [removing, setRemoving] = useState<LibraryField | null>(null);

  const rows = useMemo(() => ready.filter((r) => !query
    || `${r.field.label.ru} ${r.field.label.tj} ${r.field.label.en} ${r.field.key}`.toLowerCase().includes(query)), [ready, query]);
  const incomplete = ready.filter((r) => libraryMissing(r).length).length;

  return (
    <Page>
      <PageHeader
        size="lg"
        title="Готовые поля"
        subtitle="Поле с текстами на трёх языках, сохранённое один раз. В конструкторе формы его перетаскивают из панели слева."
        actions={<Button icon={<Icon name="plus" size={15} />} onClick={() => setEditing('new')}>Новое поле</Button>}
      />

      <Panel bordered className="mt-5">
        <PanelHeader
          size="sm"
          title="Все поля"
          count={`${ready.length} ${plural(ready.length, ['поле', 'поля', 'полей'])}${incomplete ? ` · без перевода: ${incomplete}` : ''}`}
          aside={(
            <div className="relative w-[260px]">
              <Icon name="search" size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Название или ключ"
                aria-label="Найти поле"
                className="h-8 w-full rounded-10 bg-field pl-9 pr-3 text-13 text-ink outline-none placeholder:text-ink-3 focus:bg-panel focus:ring-2 focus:ring-focus"
              />
            </div>
          )}
        />
        {rows.length ? (
          <ul className="border-t border-line-in">
            {rows.map((r) => {
              const k = kindOf(r.field.type);
              const miss = libraryMissing(r);
              return (
                <li key={r.id} className="group/row flex items-center gap-4 border-b border-line-in px-5 py-3 last:border-0 hover:bg-hover">
                  <span className="grid size-9 shrink-0 place-items-center rounded-10 bg-field text-ink-2"><Icon name={k.icon} size={17} /></span>
                  <button type="button" onClick={() => setEditing(r)} className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-13 text-ink">{fallback(r.field.label)}</span>
                    <span className="block truncate font-mono text-12 text-ink-3">{r.field.key}</span>
                  </button>
                  <span className="w-[180px] shrink-0 text-13 text-ink-2">{k.label}{r.field.required && <span className="text-ink-3"> · обяз.</span>}</span>
                  <span className="flex w-[120px] shrink-0 items-center gap-1" aria-label={miss.length ? `Нет перевода: ${miss.join(', ')}` : 'Переведено на все языки'}>
                    {locales.map((l) => (
                      <span
                        key={l.id}
                        className={cn('h-6 rounded-7 px-1.5 text-11 leading-6', miss.includes(l.id) ? 'bg-field text-amber' : 'bg-field text-ink-3')}
                      >
                        {l.label}
                      </span>
                    ))}
                  </span>
                  <span className="w-[110px] shrink-0 text-12 text-ink-3">{dateFmt.format(new Date(r.updatedAt))}</span>
                  <Menu trigger={({ toggle }) => (
                    <button type="button" aria-label="Действия" onClick={toggle} className="grid size-8 place-items-center rounded-10 text-ink-3 hover:bg-press hover:text-ink">
                      <Icon name="dots" size={18} />
                    </button>
                  )}>
                    {(close) => (
                      <>
                        <MenuItem icon={<Icon name="edit" size={16} />} onSelect={() => { setEditing(r); close(); }}>Изменить</MenuItem>
                        <MenuItem danger icon={<Icon name="trash" size={16} />} onSelect={() => { setRemoving(r); close(); }}>Удалить</MenuItem>
                      </>
                    )}
                  </Menu>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="border-t border-line-in px-5 py-10 text-center text-13 text-ink-3">
            {query ? `Ничего не найдено по «${q}»` : 'Пока нет готовых полей. Создайте первое или сохраните поле из формы.'}
          </p>
        )}
      </Panel>

      <EditDialog item={editing} taken={ready.map((r) => r.field.key)} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={() => { if (removing) removeReadyField(removing.id); setRemoving(null); }}
        title="Удалить готовое поле?"
        description="Формы, где оно уже стоит, не изменятся — пропадёт только из панели конструктора."
        icon={<Icon name="trash" size={20} />}
        confirmLabel="Удалить"
      />
    </Page>
  );
}

/** Edit one ready field: type, key and its texts in three languages side by side. */
function EditDialog({ item, taken, onClose }: { item: LibraryField | 'new' | null; taken: string[]; onClose: () => void }) {
  const isNew = item === 'new';
  const start = (): LibraryField['field'] => (item && item !== 'new'
    ? structuredClone(item.field)
    : { key: '', type: 'text', label: empty(), placeholder: empty(), help: empty(), required: true, options: [] });
  const [f, setF] = useState(start);
  const [shownFor, setShownFor] = useState(item);
  if (shownFor !== item) { setShownFor(item); setF(start()); }

  const keyTaken = isNew && taken.includes(f.key);
  const keyBad = !/^[a-z][a-z0-9_]*$/.test(f.key);
  const noLabel = locales.filter((l) => !f.label[l.id].trim());
  const canSave = !keyBad && !keyTaken && noLabel.length < 3;

  const rows: { key: 'label' | 'placeholder' | 'help'; title: string; show: boolean; req?: boolean }[] = [
    { key: 'label', title: 'Название', show: true, req: true },
    { key: 'placeholder', title: 'Подсказка в поле', show: placeholderTypes.includes(f.type) },
    { key: 'help', title: 'Пояснение под полем', show: f.type !== 'consent' },
  ];
  const setText = (k: 'label' | 'placeholder' | 'help', lang: keyof LocalizedText, v: string) => setF({ ...f, [k]: { ...f[k], [lang]: v } });
  const control = 'h-9 w-full rounded-10 bg-field px-3 text-13 text-ink outline-none placeholder:text-ink-faint focus:bg-panel focus:ring-2 focus:ring-focus';

  return (
    <Modal
      open={!!item}
      onClose={onClose}
      width={760}
      title={isNew ? 'Новое готовое поле' : 'Готовое поле'}
      description="Тексты заполняются один раз — во всех формах поле появится уже переведённым."
      footer={(
        <>
          {noLabel.length > 0 && noLabel.length < 3 && <span className="mr-auto self-center text-12 text-amber">Нет названия: {noLabel.map((l) => l.label).join(', ')}</span>}
          <Button variant="secondary" onClick={onClose}>Отмена</Button>
          <Button
            disabled={!canSave}
            onClick={() => { upsertReadyField({ id: item && item !== 'new' ? item.id : f.key, field: f, updatedAt: '' }); onClose(); }}
          >
            Сохранить
          </Button>
        </>
      )}
    >
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-12 text-ink-2">Тип поля</span>
            <Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as FieldType })} className="w-full">
              {inputTypes.map((k) => <option key={k.type} value={k.type}>{k.label}</option>)}
            </Select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-12 text-ink-2">Машинный ключ</span>
            <input
              value={f.key}
              readOnly={!isNew}
              placeholder="id_name"
              onChange={(e) => setF({ ...f, key: e.target.value.replace(/[^a-z0-9_]/gi, '').toLowerCase() })}
              className={cn(control, 'font-mono text-12', !isNew && 'text-ink-2')}
            />
          </label>
          <label className="flex h-9 items-center gap-2.5 text-13 text-ink">
            <Switch checked={f.required} onChange={(required) => setF({ ...f, required })} />
            Обязательное
          </label>
        </div>
        {(keyTaken || (isNew && f.key && keyBad)) && (
          <p className="-mt-3 text-12 text-red-ink">{keyTaken ? 'Поле с таким ключом уже есть.' : 'Ключ: латиница, цифры и «_», начинается с буквы.'}</p>
        )}

        <div className="grid grid-cols-[168px_repeat(3,minmax(0,1fr))] items-center gap-x-3 gap-y-2.5">
          <span />
          {locales.map((l) => <span key={l.id} className="text-12 text-ink-3">{l.label} · {l.name}</span>)}
          {rows.filter((r) => r.show).map((r) => (
            <div key={r.key} className="contents">
              <span className="text-13 text-ink-2">{r.title}{r.req && <span className="text-red-ink"> *</span>}</span>
              {locales.map((l) => (
                <input
                  key={l.id}
                  aria-label={`${r.title} · ${l.label}`}
                  value={f[r.key][l.id]}
                  placeholder={r.key === 'label' ? fallback(f.label) : ''}
                  onChange={(e) => setText(r.key, l.id, e.target.value)}
                  className={cn(control, r.req && !f[r.key][l.id].trim() && fallback(f.label) && 'ring-1 ring-amber/40')}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

// Figma 145:2 — НСИ / Жизненные ситуации; dialogs 172:2, 173:2, 174:2, 175:2.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Icon, IconButton, Menu, MenuItem, MenuSeparator, Page, RowEnd, RowItem, RowList, RowMeta, RowTitle, StatusIcon } from '@/components';
import { serviceOptions, type LifeEvent } from '@/mocks/nsi/lifeEvents';
import { LifeEventDeleteDialog, LifeEventFormDialog, LifeEventServicesDialog } from './components/LifeEventDialogs';
import { duplicateSortOrders, sortLifeEvents, unavailableSortOrders, type LifeEventInput } from './components/lifeEventModel';
import { CodeChip, NsiPageHeader, Panel, PanelHeader, StateBlock } from './components/ui';
import { usePending } from './components/usePending';
import { lifeEventStore, useStore } from './store';

const fromInput = (i: LifeEventInput) => ({
  nameTg: i.nameTg.trim(), nameRu: i.nameRu.trim(), nameEn: i.nameEn.trim(),
  descriptionTg: i.descriptionTg.trim(), descriptionRu: i.descriptionRu.trim(), descriptionEn: i.descriptionEn.trim(),
  icon: i.icon.trim(), sortOrder: Number(i.sortOrder.trim()),
});

export function LifeEventsPage() {
  const raw = useStore(lifeEventStore);
  const lifeEvents = useMemo(() => sortLifeEvents(raw), [raw]);
  const [creating, setCreating] = useState(false);
  const duplicates = duplicateSortOrders(lifeEvents);
  const suggested = lifeEvents.reduce((max, le) => Math.max(max, le.sortOrder), 0) + 1;

  return (
    <Page className="pt-6!">
      <NsiPageHeader title="Жизненные ситуации" subtitle="Просматривайте настроенные жизненные ситуации и связанные с ними услуги." />

      <Panel labelledBy="admin-life-event-list-title" className="mt-5">
        <PanelHeader
          id="admin-life-event-list-title"
          title="Реестр жизненных ситуаций"
          count={`Жизненных ситуаций: ${lifeEvents.length}`}
          aside={<Button size="sm" onClick={() => setCreating(true)}>Создать</Button>}
        />

        {duplicates.length > 0 && (
          <div role="alert" className="mx-5 mb-3 flex gap-2 rounded-14 bg-field-on-panel p-3 text-13 text-ink-2">
            <Icon name="info" size={18} className="shrink-0 text-amber-glyph" />
            <div>
              <strong className="font-medium text-ink">Порядок показа должен быть уникальным</strong>
              <p>
                Следующие значения используются несколькими жизненными ситуациями: {duplicates.join(', ')}. Исправьте конфликтующие записи и не сохраняйте новые дубликаты.
              </p>
            </div>
          </div>
        )}

        {lifeEvents.length > 0 ? (
          <RowList meta={[240]} trailing="actions" label="Жизненные ситуации">
            {lifeEvents.map((le) => <LifeEventRow key={le.code} lifeEvent={le} all={lifeEvents} />)}
          </RowList>
        ) : (
          <StateBlock icon="fire" title="Жизненные ситуации не настроены" description="Сервер вернул пустой реестр жизненных ситуаций." />
        )}
      </Panel>

      {creating && (
        <LifeEventFormDialog
          mode="create"
          suggestedSortOrder={suggested}
          unavailableSortOrders={unavailableSortOrders(lifeEvents)}
          existingCodes={new Set(lifeEvents.map((le) => le.code))}
          onClose={() => setCreating(false)}
          onSubmit={(input) => {
            lifeEventStore.set((list) => [...list, { code: input.code.trim(), ...fromInput(input), status: 'DRAFT', serviceIds: [] }]);
            setCreating(false);
          }}
        />
      )}
    </Page>
  );
}

function LifeEventRow({ lifeEvent, all }: { lifeEvent: LifeEvent; all: LifeEvent[] }) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [services, setServices] = useState(false);
  const publication = usePending();
  const published = lifeEvent.status === 'PUBLISHED';
  const update = (patch: Partial<LifeEvent>) =>
    lifeEventStore.set((list) => list.map((le) => (le.code === lifeEvent.code ? { ...le, ...patch } : le)));

  return (
    <>
    <RowItem>
      <RowTitle
        icon={<Icon name="fire" size={18} />}
        title={lifeEvent.nameRu}
        titleAside={<>
          <CodeChip>{lifeEvent.code}</CodeChip>
          <StatusIcon status={published ? 'published' : 'draft'} label={published ? 'Опубликовано' : 'Черновик'} />
        </>}
        extra={lifeEvent.serviceIds.length > 0 && (
          <ul aria-label="Связанные услуги" className="flex flex-col gap-0.5 pt-1">
            {lifeEvent.serviceIds.map((id) => (
              <li key={id} className="truncate">
                <Link to={`/services/builder?serviceId=${encodeURIComponent(id)}`} className="text-12 text-blue-ink hover:underline">
                  {serviceOptions.find((s) => s.id === id)?.title ?? id}
                </Link>
              </li>
            ))}
          </ul>
        )}
      />
      <RowMeta
        primary={`Связанные услуги: ${lifeEvent.serviceIds.length}`}
        secondary={`иконка ${lifeEvent.icon} · порядок показа ${lifeEvent.sortOrder}`}
      />
      {/* One soft button at most: publish state is the primary toggle, edit is
          quiet, rarer and destructive actions live in the overflow menu. */}
      <RowEnd>
        <Button
          size="sm"
          variant="secondary"
          disabled={publication.pending}
          onClick={() => publication.run(() => update({ status: published ? 'DRAFT' : 'PUBLISHED' }))}
        >
          {publication.pending ? 'Сохранение...' : published ? 'Снять с публикации' : 'Опубликовать'}
        </Button>
        <Button size="sm" variant="ghost" aria-label={`Изменить жизненную ситуацию ${lifeEvent.code}`} onClick={() => setEditing(true)}>Изменить</Button>
        <Menu
          className="w-[200px]"
          trigger={({ open, toggle }) => (
            <IconButton label={`Другие действия: ${lifeEvent.code}`} aria-haspopup="menu" aria-expanded={open} onClick={toggle} className="size-7">
              <Icon name="dots" size={16} />
            </IconButton>
          )}
        >
          {(close) => (
            <>
              <MenuItem icon={<Icon name="inbox" size={15} />} onSelect={() => { close(); setServices(true); }}>Связанные услуги</MenuItem>
              <MenuSeparator />
              <MenuItem danger icon={<Icon name="trash" size={15} />} onSelect={() => { close(); setDeleting(true); }}>Удалить</MenuItem>
            </>
          )}
        </Menu>
      </RowEnd>
    </RowItem>

      {editing && (
        <LifeEventFormDialog
          mode="edit"
          lifeEvent={lifeEvent}
          unavailableSortOrders={unavailableSortOrders(all, lifeEvent.code)}
          onClose={() => setEditing(false)}
          onSubmit={(input) => {
            update(fromInput(input));
            setEditing(false);
          }}
        />
      )}
      {deleting && (
        <LifeEventDeleteDialog
          lifeEvent={lifeEvent}
          onClose={() => setDeleting(false)}
          onConfirm={() => lifeEventStore.set((list) => list.filter((le) => le.code !== lifeEvent.code))}
        />
      )}
      {services && (
        <LifeEventServicesDialog
          lifeEvent={lifeEvent}
          onClose={() => setServices(false)}
          onSave={(serviceIds) => {
            update({ serviceIds });
            setServices(false);
          }}
        />
      )}
    </>
  );
}

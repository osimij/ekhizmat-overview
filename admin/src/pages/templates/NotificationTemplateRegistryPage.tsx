// Figma 138:2 — Шаблоны / Шаблоны уведомлений
import { useMemo, useState } from 'react';
import { Button, ButtonLink, Card, Icon, Page, RowEnd, RowLink, RowList, RowMeta, RowTitle, SearchInput, Select, StatusIcon, lifecycle } from '@/components';
import { NOTIFICATION_CHANNELS, NOTIFICATION_STATUSES, type NotificationChannel, type NotificationStatus, type NotificationTemplate } from '@/mocks/templates/types';
import { channelLabel, formatDate, notificationStatusLabel } from './lib/labels';
import { useTemplatesState } from './lib/store';
import { Pager, RegistryHeader, StateBlock } from './components/ui';

const PAGE_SIZE = 20;
type Owner = 'all' | 'platform' | 'mine';
const MY_AGENCY = 'mvd';

export function NotificationTemplateRegistryPage() {
  const { notifications } = useTemplatesState();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<NotificationStatus | ''>('');
  const [channel, setChannel] = useState<NotificationChannel | ''>('');
  const [owner, setOwner] = useState<Owner>('all');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notifications.filter((t) =>
      (!status || t.status === status) &&
      (!channel || t.channel === channel) &&
      (owner === 'all' || (owner === 'platform' ? t.agencyCode === null : t.agencyCode === MY_AGENCY)) &&
      (!q || t.code.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q)),
    );
  }, [notifications, query, status, channel, owner]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const reset = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(1); };

  return (
    <Page className="pt-6!">
      <RegistryHeader
        title="Шаблоны уведомлений"
        subtitle="Управляйте версионными сообщениями платформы и ведомств независимо от услуг и форм заявлений."
        actions={<ButtonLink to="/notification-templates/new" icon={<Icon name="plus" size={15} />}>Новый шаблон</ButtonLink>}
      />

      <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Фильтры шаблонов уведомлений">
        <SearchInput aria-label="Поиск" placeholder="Код или описание" value={query} onChange={(e) => reset(setQuery)(e.target.value)} className="w-[300px]" />
        <Select size="sm" aria-label="Статус" value={status} onChange={(e) => reset(setStatus)(e.target.value as NotificationStatus | '')}>
          <option value="">Все статусы</option>
          {NOTIFICATION_STATUSES.map((s) => <option key={s} value={s}>{notificationStatusLabel[s]}</option>)}
        </Select>
        <Select size="sm" aria-label="Канал" value={channel} onChange={(e) => reset(setChannel)(e.target.value as NotificationChannel | '')}>
          <option value="">Все каналы</option>
          {NOTIFICATION_CHANNELS.map((c) => <option key={c} value={c}>{channelLabel[c]}</option>)}
        </Select>
        <Select size="sm" aria-label="Владелец" value={owner} onChange={(e) => reset(setOwner)(e.target.value as Owner)}>
          <option value="all">Все владельцы</option>
          <option value="platform">Платформа</option>
          <option value="mine">Моё ведомство</option>
        </Select>
        {(query.trim() || status || channel || owner !== 'all') && (
          <Button size="sm" variant="ghost" onClick={() => { setQuery(''); setStatus(''); setChannel(''); setOwner('all'); setPage(1); }}>Сбросить</Button>
        )}
        <span className="ml-auto text-12 tabular-nums text-ink-3">Шаблонов: {filtered.length}</span>
      </div>

      <Card className="mt-3 overflow-hidden">
        <section aria-label="Реестр шаблонов уведомлений">
          <RowList meta={[280, 260]} label="Шаблоны уведомлений">
            {rows.map((t) => <NotificationRow key={t.id} template={t} />)}
          </RowList>
          {filtered.length === 0 && (
            <StateBlock icon="bell" title="Шаблоны уведомлений не найдены" description="Измените фильтры или создайте доставляемый шаблон платформы." />
          )}
          {filtered.length > 0 && <Pager page={current} pages={pages} onPage={setPage} nextLabel="Далее" />}
        </section>
      </Card>
    </Page>
  );
}

function NotificationRow({ template: t }: { template: NotificationTemplate }) {
  const unpublished = t.lastPublishedVersion !== null && t.currentVersion !== t.lastPublishedVersion;
  const owner = t.agencyCode === null ? 'Платформа' : t.agencyCode === MY_AGENCY ? `Моё ведомство · ${t.agencyCode}` : `Ведомство · ${t.agencyCode}`;
  return (
    <RowLink to={`/notification-templates/${encodeURIComponent(t.id)}`}>
      <RowTitle icon={<Icon name="bell" size={18} />} title={t.code} mono subtitle={t.description ?? 'Без описания'} />
      <RowMeta primary={channelLabel[t.channel]} secondary={owner} />
      <RowMeta
        primary={`Версия ${t.currentVersion}`}
        secondary={unpublished ? 'Есть неопубликованная редакция' : formatDate(t.updatedAt) ?? 'Время обновления неизвестно'}
      />
      <RowEnd><StatusIcon status={lifecycle(t.status)} label={notificationStatusLabel[t.status]} /></RowEnd>
    </RowLink>
  );
}

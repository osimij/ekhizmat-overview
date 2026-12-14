/** Figma 104:2 — Услуги / Реестр услуг */
import { useMemo, useState } from 'react';
import { ButtonLink, Icon, Page, PageHeader, RowEnd, RowLink, RowList, RowMeta, RowTitle, SegmentedControl, Select, StatCard, StatusIcon, StatusPill, lifecycle, type Tone } from '@/components';
import {
  allServices, audienceLabels, nsiFilterLabels, nsiStatusLabels, statusLabels, typicalityFilterLabels, typicalityLabels,
  typicalitySummary, type NsiSyncStatus, type Service, type Typicality,
} from '@/mocks/services/services';
import { Panel, PanelHeader, PanelPagination, PanelState } from './components/Panel';
import { useTopBarSearch } from '@/layout/shell';

const PAGE_SIZE = 20;

type StatusFilter = 'all' | 'active';
type TypicalityFilter = 'all' | Typicality;
type NsiFilter = 'all' | NsiSyncStatus;

const nsiTone = (s: NsiSyncStatus): Tone =>
  s === 'IN_SYNC' ? 'green' : s === 'PENDING_REVIEW' ? 'blue' : s === 'REFERENCE_ADVANCED' ? 'amber' : 'red';


/** Rows awaiting review/approval open the review page; everything else opens the builder. */
export const serviceHref = (s: Service) =>
  s.status === 'review' || s.status === 'approved'
    ? `/review/${encodeURIComponent(s.id)}`
    : `/services/builder?serviceId=${encodeURIComponent(s.id)}`;

export function ServiceRegistryPage() {
  const query = useTopBarSearch();
  const [status, setStatus] = useState<StatusFilter>('all');
  const [typicality, setTypicality] = useState<TypicalityFilter>('all');
  const [nsi, setNsi] = useState<NsiFilter>('all');
  const [page, setPage] = useState(1);
  const [lastQuery, setLastQuery] = useState(query);

  // Any filter or search change starts from page 1 (as setPage(0) in the original).
  if (query !== lastQuery) {
    setLastQuery(query);
    setPage(1);
  }

  const all = allServices();
  const summary = useMemo(
    () => ({
      total: all.length,
      typical: all.filter((s) => s.typicality === 'TYPICAL').length,
      atypical: all.filter((s) => s.typicality === 'ATYPICAL').length,
      undetermined: all.filter((s) => s.typicality === 'UNDETERMINED').length,
    }),
    [all.length],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(
      (s) =>
        (status === 'all' || s.status === 'published') &&
        (typicality === 'all' || s.typicality === typicality) &&
        (nsi === 'all' || s.syncStatus === nsi) &&
        (!q || s.title.toLowerCase().includes(q) || s.agency.toLowerCase().includes(q) || s.code.includes(q)),
    );
  }, [all, query, status, typicality, nsi]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <Page className="pt-6">
      <PageHeader
        title="Услуги"
        actions={
          <ButtonLink to="/services/new" icon={<Icon name="plus" size={15} />}>
            Новая услуга
          </ButtonLink>
        }
      />

      {/* ServiceTypicalitySummary */}
      <section aria-labelledby="typicality-title" className="@container pt-5">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h2 id="typicality-title" className="h2 text-ink">Сводка по типичности</h2>
            <p className="pt-[3px] text-13 text-ink-3">Распределение услуг и охват ведомств по данным реестра</p>
          </div>
          <dl className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <div className="flex items-baseline gap-2">
              <dt className="text-12 text-ink-3">Головные ведомства</dt>
              <dd className="text-14 text-ink-2">{typicalitySummary.headAgencies}</dd>
            </div>
            <div className="flex items-baseline gap-2">
              <dt className="text-12 text-ink-3">Все ведомства</dt>
              <dd className="text-14 text-ink-2">{typicalitySummary.agencies}</dd>
            </div>
          </dl>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-3 @2xl:grid-cols-4">
          <StatCard label="Всего услуг" value={summary.total} />
          <StatCard label="Типовые" value={summary.typical} />
          <StatCard label="Нетиповые" value={summary.atypical} />
          <StatCard label="Не определено" value={summary.undetermined} />
        </div>
      </section>

      <Panel labelledBy="registry-title" className="@container mt-5">
        <PanelHeader
          title="Реестр услуг"
          titleId="registry-title"
          // "Всего" always means the whole registry; a filtered view says how many matched.
          count={filtered.length === all.length ? `Всего: ${all.length}` : `Найдено: ${filtered.length} из ${all.length}`}
          aside={
            <>
              <Select
                size="sm"
                aria-label="Фильтр по типу услуги"
                className="w-[220px] max-w-full"
                value={typicality}
                onChange={(e) => { setTypicality(e.target.value as TypicalityFilter); setPage(1); }}
              >
                {(Object.keys(typicalityFilterLabels) as TypicalityFilter[]).map((v) => (
                  <option key={v} value={v}>{typicalityFilterLabels[v]}</option>
                ))}
              </Select>
              <Select
                size="sm"
                aria-label="Фильтр по синхронизации НСИ"
                className="w-[268px] max-w-full"
                value={nsi}
                onChange={(e) => { setNsi(e.target.value as NsiFilter); setPage(1); }}
              >
                {(Object.keys(nsiFilterLabels) as NsiFilter[]).map((v) => (
                  <option key={v} value={v}>{nsiFilterLabels[v]}</option>
                ))}
              </Select>
              <SegmentedControl
                label="Фильтр по статусу"
                value={status}
                onChange={(v) => { setStatus(v); setPage(1); }}
                options={[{ value: 'all', label: 'Все' }, { value: 'active', label: 'Активные' }]}
              />
            </>
          }
        />

        {rows.length === 0 ? (
          <PanelState title="Услуги не найдены" description="Измените поиск или фильтр." />
        ) : (
          <RowList meta={[160, 200]} label="Реестр услуг">
            {rows.map((s) => <ServiceRow key={s.id} service={s} />)}
          </RowList>
        )}

        {filtered.length > 0 && <PanelPagination page={current} pages={pages} onPage={setPage} />}
      </Panel>
    </Page>
  );
}

const upperFirst = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);

function ServiceRow({ service: s }: { service: Service }) {
  return (
    <RowLink to={serviceHref(s)}>
      <RowTitle
        icon={<Icon name="inbox" size={18} />}
        title={s.title}
        subtitle={`${s.agency} · код ${s.code}`}
        extra={<span className="pt-2"><StatusPill tone={nsiTone(s.syncStatus)}>{nsiStatusLabels[s.syncStatus]}</StatusPill></span>}
      />
      <RowMeta primary={`Версия ${s.version}`} secondary={s.payment === 'paid' ? 'платно' : 'бесплатно'} />
      <RowMeta primary={upperFirst(typicalityLabels[s.typicality])} secondary={audienceLabels[s.audience]} />
      <RowEnd><StatusIcon status={lifecycle(s.status)} label={statusLabels[s.status]} /></RowEnd>
    </RowLink>
  );
}

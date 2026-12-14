/** Figma 106:2 — Услуги / Конфигурации услуг (Маршруты и сроки) */
import { useState } from 'react';
import { ButtonLink, Icon, Page, PageHeader, RowEnd, RowLink, RowList, RowMeta, RowTitle, StatusIcon, lifecycle } from '@/components';
import { configStatusLabels, serviceConfigs, type ServiceConfig } from '@/mocks/services/configs';
import { Panel, PanelHeader, PanelPagination, PanelState } from './components/Panel';

const PAGE_SIZE = 20;


const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' });

export function ServiceConfigRegistryPage() {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(serviceConfigs.length / PAGE_SIZE));
  const rows = serviceConfigs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <Page className="pt-6">
      <PageHeader
        title="Маршруты и сроки"
        subtitle="Внутренние конфигурации услуг — норматив обработки, маршрутизация, приоритеты и доступные пакетные операции"
        actions={
          <ButtonLink to="/services" variant="secondary" icon={<Icon name="inbox" size={15} />}>
            Открыть услуги
          </ButtonLink>
        }
      />

      <Panel labelledBy="service-config-list-title" className="mt-5">
        <PanelHeader size="h2-lg" title="Конфигурации услуг" titleId="service-config-list-title" count={`Всего: ${serviceConfigs.length}`} />
        {rows.length === 0 ? (
          <PanelState icon="gear" title="Конфигурации услуг не найдены" description="Откройте услугу и настройте её внутренний маршрут и SLA." />
        ) : (
          <RowList meta={[280]} label="Конфигурации услуг">
            {rows.map((c) => <ConfigRow key={c.id} config={c} />)}
          </RowList>
        )}
        <PanelPagination page={page} pages={pages} onPage={setPage} />
      </Panel>
    </Page>
  );
}

function ConfigRow({ config: c }: { config: ServiceConfig }) {
  return (
    <RowLink to={`/services/builder?serviceId=${encodeURIComponent(c.serviceId)}&stage=route`}>
      <RowTitle icon={<Icon name="gear" size={18} />} title={`Услуга ${c.serviceId}`} subtitle={`Конфигурация ${c.id}`} monoSubtitle />
      <RowMeta primary={`Внутренний SLA: ${c.slaHours} ч.`} secondary={`изменено: ${dateFormat.format(new Date(c.updatedAt))}`} />
      <RowEnd><StatusIcon status={lifecycle(c.status)} label={configStatusLabels[c.status]} /></RowEnd>
    </RowLink>
  );
}

// Figma 126:2 — Процессы BPMN (Определения процессов) · Figma 131:2 — Правила DMN (Определения решений)
import { useMemo, useState } from 'react';
import { ButtonLink, Icon, Page, Pagination, RowEnd, RowLink, RowList, RowMeta, RowTitle } from '@/components';
import type { Definition, DefinitionKind } from '@/mocks/bpmn/types';
import { Panel, PanelHeader, StateBlock } from './components/Section';
import { RegistryHeader, StateIcon } from './components/PageBits';
import { copyFor, type Copy } from './model/copy';
import { formatDateTime } from './model/format';
import { latest, publishedVersion, useDefinitions } from './model/store';

const PAGE_SIZE = 20;

export function DefinitionRegistryPage({ kind }: { kind: DefinitionKind }) {
  const copy = copyFor[kind];
  const definitions = useDefinitions(kind);
  const [page, setPage] = useState(1);
  const sorted = useMemo(
    () => [...definitions].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [definitions],
  );
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = sorted.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <Page className="pt-6">
      <RegistryHeader
        title={copy.title}
        subtitle={copy.subtitle}
        action={
          <ButtonLink to={`${copy.base}/new`} icon={<Icon name="plus" size={15} />}>
            {copy.createDefinition}
          </ButtonLink>
        }
      />

      <Panel label={copy.listTitle}>
        <PanelHeader title={copy.listTitle} caption={copy.resultCount(sorted.length)} />
        {rows.length === 0 ? (
          <StateBlock icon="search" title={copy.emptyTitle} description={copy.emptyDescription} />
        ) : (
          <RowList meta={[220, 260]} label={copy.listTitle}>
            {rows.map((d) => (
              <DefinitionRow key={d.definitionKey} definition={d} copy={copy} />
            ))}
          </RowList>
        )}
        {sorted.length > 0 && (
          <nav aria-label={`Страница ${current} из ${pages}`} className="border-t border-line-in">
            <Pagination page={current} pages={pages} onPage={(p) => { setPage(p); window.scrollTo({ top: 0 }); }} />
          </nav>
        )}
      </Panel>
    </Page>
  );
}

/** Registry row (a subgrid of the list grid, so columns align and gaps are equal): icon · identity (title / mono key) · version · ownership · status. Descriptions live on the detail page. */
function DefinitionRow({ definition: d, copy }: { definition: Definition; copy: Copy }) {
  const last = latest(d);
  const published = publishedVersion(d);
  const updated = formatDateTime(d.updatedAt);
  return (
    <RowLink to={`${copy.base}/${encodeURIComponent(d.definitionKey)}`}>
      <RowTitle
        icon={<Icon name={copy.kind === 'process' ? 'edit' : 'dash'} size={18} />}
        title={d.title}
        subtitle={copy.key(d.definitionKey)}
        monoSubtitle
      />
      <RowMeta primary={copy.version(last.versionNumber)} secondary={published === null ? copy.notPublished : copy.publishedVersion(published)} />
      <RowMeta primary={d.ownerTenant ? copy.owner(d.ownerTenant) : copy.ownerUnknown} secondary={updated ? copy.updated(updated) : copy.updatedUnknown} />
      <RowEnd><StateIcon copy={copy} state={last.state} /></RowEnd>
    </RowLink>
  );
}

// Figma 146:2 — НСИ / Справочники (Управление НСИ).
import { Page, RowList } from '@/components';
import { referenceDirectories, referenceSource, type ReferenceDirectory } from '@/mocks/nsi/references';
import { ReferenceListItem } from './components/ReferenceListItem';
import { NsiPageHeader, Panel, PanelHeader, StateBlock } from './components/ui';

/** Working versions (draft / review / approved) open the version page; others the current card. */
function directoryPath(d: ReferenceDirectory): string {
  const base = `/references/${encodeURIComponent(d.code)}`;
  return d.status === 'draft' || d.status === 'review' || d.status === 'approved' ? `${base}/versions/${d.currentVersion}` : base;
}

export function ReferencesPage() {
  const dirs = referenceDirectories;
  return (
    <Page className="pt-6!">
      <NsiPageHeader
        title="Управление НСИ"
        subtitle="Просматривайте справочники, используемые услугами и формами. Изменение данных подключается отдельными проверяемыми этапами."
      />
      <Panel labelledBy="reference-list-title" className="mt-5">
        <PanelHeader
          id="reference-list-title"
          size="sm"
          title="Справочники"
          count={`Всего: ${dirs.length}`}
          aside={<span className="text-12 text-ink-3">Источник: {referenceSource}</span>}
        />
        {dirs.length > 0 ? (
          <RowList meta={[160, 160]} label="Справочники">
            {dirs.map((d) => (
              <ReferenceListItem
                key={d.code}
                to={directoryPath(d)}
                title={d.title}
                subtitle={`Код: ${d.code}`}
                status={d.status}
                meta={[
                  { label: 'Записей', value: d.itemCount ?? '—' },
                  { label: 'Версия', value: d.currentVersion },
                ]}
              />
            ))}
          </RowList>
        ) : (
          <StateBlock icon="rings" title="Справочники не найдены" description="Сервер не вернул ни одного доступного справочника." />
        )}
      </Panel>
    </Page>
  );
}

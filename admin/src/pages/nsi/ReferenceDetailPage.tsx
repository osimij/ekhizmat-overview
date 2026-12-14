// Figma 148:2 — НСИ / Карточка справочника (/references/:code)
// Figma 149:2 — НСИ / Версия справочника (/references/:code/versions/:version)
import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon, Page } from '@/components';
import { referenceDirectories } from '@/mocks/nsi/references';
import {
  ReferenceChangeRequestsSection, ReferenceEntriesSection, ReferenceVersionHistorySection, ReferenceVersionQualitySection,
} from './components/ReferenceSections';
import { InfoNotice, Panel, RefStatusPill, StateBlock } from './components/ui';
import type { ReferenceStatus } from '@/mocks/nsi/references';

function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <div className="pb-4">
      <Link to={to} className="inline-flex h-10 items-center gap-2 rounded-10 px-3 text-14 text-ink-2 transition-colors hover:bg-hover hover:text-ink">
        <Icon name="chev-l" size={17} />
        {children}
      </Link>
    </div>
  );
}

function DetailHeader({
  eyebrow, title, code, status, version,
}: { eyebrow: string; title: string; code: string; status?: ReferenceStatus; version?: number }) {
  return (
    <header className="flex items-end justify-between gap-6">
      <div className="min-w-0">
        <p className="text-12 text-blue-ink">{eyebrow}</p>
        <h1 className="pt-1 text-24 font-medium text-ink">{title}</h1>
        <p className="pt-1 text-13 text-ink-3">Код: {code}</p>
      </div>
      {(status || version !== undefined) && (
        <div className="flex shrink-0 items-center gap-3">
          {status && <RefStatusPill status={status} />}
          {version !== undefined && <span className="text-13 text-ink-3">Версия {version}</span>}
        </div>
      )}
    </header>
  );
}

function NotFound({ back, backLabel, title, description }: { back: string; backLabel: string; title: string; description: string }) {
  return (
    <Page className="pt-6!">
      <BackLink to={back}>{backLabel}</BackLink>
      <Panel>
        <StateBlock role="alert" icon="info" title={title} description={description} />
      </Panel>
    </Page>
  );
}

/** Current (published) reference card. */
export function ReferenceDetailPage() {
  const { code = '' } = useParams();
  const directory = referenceDirectories.find((d) => d.code === code);
  if (!directory) {
    return (
      <NotFound back="/references" backLabel="К справочникам" title="Версия справочника не найдена" description="Эта версия не существует или больше недоступна." />
    );
  }
  const published = [...directory.versions].sort((a, b) => b.version - a.version).find((v) => v.status === 'published');

  return (
    <Page className="pt-6!">
      <BackLink to="/references">К справочникам</BackLink>
      <DetailHeader eyebrow="Управление НСИ" title={directory.title} code={directory.code} status={published?.status} version={published?.version} />

      <div className="flex flex-col gap-4 pt-4">
        <ReferenceEntriesSection
          key={directory.code}
          historical={false}
          entries={published ? directory.entries[published.version] ?? [] : []}
          emptyOverride={
            published
              ? undefined
              : {
                  title: 'Опубликованной версии пока нет',
                  description: 'У справочника пока есть только черновые версии или версии на проверке. Откройте доступную версию в истории ниже.',
                }
          }
        />
        {published && <ReferenceChangeRequestsSection key={`changes-${directory.code}`} startUnavailable={!!directory.changeRequestsUnavailable} />}
        <ReferenceVersionHistorySection directory={directory} />
      </div>
    </Page>
  );
}

/** Saved version snapshot (read-only). */
export function ReferenceVersionPage() {
  const { code = '', version: versionParam = '' } = useParams();
  const back = `/references/${encodeURIComponent(code)}`;
  const directory = referenceDirectories.find((d) => d.code === code);
  const versionNumber = Number(versionParam);

  if (!/^\d+$/.test(versionParam) || versionNumber <= 0) {
    return <NotFound back={back} backLabel="К текущему справочнику" title="Некорректная версия" description="В ссылке должен быть указан положительный номер версии." />;
  }
  const version = directory?.versions.find((v) => v.version === versionNumber);
  if (!directory || !version) {
    return <NotFound back={back} backLabel="К текущему справочнику" title="Версия справочника не найдена" description="Эта версия не существует или больше недоступна." />;
  }

  return (
    <Page className="pt-6!">
      <BackLink to={back}>К текущему справочнику</BackLink>
      <DetailHeader eyebrow="Снимок версии" title={directory.title} code={directory.code} status={version.status} version={version.version} />

      <div className="flex flex-col gap-3 px-4 pt-4">
        <InfoNotice>Это сохранённый снимок версии. Редактирование недоступно.</InfoNotice>
        {directory.centrallyManaged && (
          <InfoNotice>
            Версией этого общего справочника управляет центральное НСИ. Ведомство может предлагать изменения только через заявки на изменение записей.
          </InfoNotice>
        )}
      </div>

      <div className="flex flex-col gap-4 pt-3">
        {version.status !== 'published' && <ReferenceVersionQualitySection directory={directory} />}
        <ReferenceEntriesSection
          key={`${directory.code}:${version.version}`}
          historical
          entries={directory.entries[version.version] ?? []}
        />
      </div>
    </Page>
  );
}

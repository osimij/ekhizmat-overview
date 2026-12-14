// Figma 129:2 — Версия процесса BPMN · Figma 135:2 — Версия правила DMN
//
// Redesign (same anatomy as the definition card): the process name above «Версия N», status, key
// and date in one meta line, lifecycle actions in the header. Up front: what changed and the check
// report. Folded: the source XML, the engine deployment and the audit fields.
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Icon, Page, Panel } from '@/components';
import type { Definition, DefinitionKind, DefinitionVersion } from '@/mocks/bpmn/types';
import { DraftEditor } from './components/DraftEditor';
import { EvaluationPanel } from './components/EvaluationPanel';
import { BackLink, DetailHeader, MetaItem, StatePill } from './components/PageBits';
import { CodeBlock, Feedback, Fold, KeyValues, Notice, StateBlock, SubSection } from './components/Section';
import { DeploymentSection, LifecycleActions, ValidationReportSection } from './components/VersionSections';
import { copyFor, type Copy } from './model/copy';
import { formatDateTime, parseRouteVersion } from './model/format';
import { useDefinition } from './model/store';

export function DefinitionVersionPage({ kind }: { kind: DefinitionKind }) {
  const copy = copyFor[kind];
  const t = copy.versionDetail;
  const { key = '', version: rawVersion } = useParams();
  const normalizedKey = key.trim();
  const parsed = parseRouteVersion(rawVersion);
  const definition = useDefinition(kind, normalizedKey);
  const version = parsed === null ? undefined : definition?.versions.find((v) => v.versionNumber === parsed);
  const [feedback, setFeedback] = useState<string | null>(null);
  const updated = version && formatDateTime(version.updatedAt);

  return (
    <Page className="pt-6">
      <BackLink to={`${copy.base}/${encodeURIComponent(normalizedKey)}`}>{t.back}</BackLink>
      <DetailHeader
        eyebrow={definition?.title ?? t.eyebrow}
        title={t.eyebrowTitle(parsed ?? (rawVersion?.trim() || '?'))}
        code={normalizedKey}
        status={version && <StatePill copy={copy} state={version.state} />}
        meta={updated && <MetaItem label="Изменено">{updated}</MetaItem>}
        actions={definition && version && (
          <LifecycleActions definition={definition} version={version} copy={copy} onDone={setFeedback} />
        )}
      />
      {feedback && <Feedback tone="success">{feedback}</Feedback>}

      {parsed === null ? (
        <Panel bordered className="mt-6"><StateBlock role="alert" icon="info" title={t.invalidTitle} description={t.invalidDescription} /></Panel>
      ) : !definition || !version ? (
        <Panel bordered className="mt-6"><StateBlock icon="info" title={t.notFoundTitle} description={t.notFoundDescription(normalizedKey, parsed)} /></Panel>
      ) : (
        <VersionDetails key={`${normalizedKey}:${parsed}`} definition={definition} version={version} copy={copy} />
      )}
    </Page>
  );
}

function VersionDetails({ definition, version, copy }: { definition: Definition; version: DefinitionVersion; copy: Copy }) {
  const t = copy.versionDetail;
  const draft = version.state === 'DRAFT';
  return (
    <div className="flex flex-col gap-4 pt-6">
      <Panel bordered>
        <SubSection title={t.changeNote}>
          <p className="max-w-[880px] pt-1 text-13 text-ink-2">{version.changeNote ?? t.changeNoteUnknown}</p>
          {version.reviewNote && <div className="pt-3"><Notice>{t.reviewNote}: {version.reviewNote}</Notice></div>}
        </SubSection>
      </Panel>

      <Panel bordered><ValidationReportSection report={version.report} copy={copy} /></Panel>
      {definition.kind === 'decision' && <Panel bordered><EvaluationPanel version={version} /></Panel>}
      {draft && <Panel bordered><DraftEditor definition={definition} version={version} copy={copy} /></Panel>}

      {/* A draft's source is edited above; otherwise it's a long read-only document. */}
      {!draft && (
        <Fold title={t.sourceTitle} hint={t.sourceDescription}>
          <div className="px-5 py-4"><CodeBlock label={t.sourceTitle}>{version.source}</CodeBlock></div>
        </Fold>
      )}
      <DeploymentSection version={version} copy={copy} />
      <Fold title="Подробности" hint="ключ, автор и даты">
        <KeyValues
          rows={[
            { label: t.key, value: definition.definitionKey, mono: true },
            { label: t.version, value: String(version.versionNumber) },
            { label: t.createdBy, value: version.createdBy ?? '—', mono: true },
            { label: t.created, value: formatDateTime(version.createdAt) ?? 'дата создания недоступна' },
            { label: t.updated, value: formatDateTime(version.updatedAt) ?? copy.updatedUnknown },
          ]}
        />
      </Fold>

      {!draft && (
        <p className="flex items-center gap-2 px-1 text-12 text-ink-3">
          <Icon name="lock" size={14} />{t.editor.readOnlyDescription}
        </p>
      )}
    </div>
  );
}

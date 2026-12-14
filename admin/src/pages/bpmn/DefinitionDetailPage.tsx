// Figma 128:2 — Карточка процесса BPMN · Figma 134:2 — Карточка правила DMN
// Figma 137:2 — Правило DMN — редактирование метаданных (opened via «Изменить»)
//
// Redesign: compact header (status beside the title, key and owner in one meta line), the
// description folded to three lines, versions right under it, the audit fields folded into
// «Подробности». The name and key were shown twice before (header + grid); now once.
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button, ButtonLink, Field, Icon, Input, Page, Panel, RowEnd, RowLink, RowList, RowMeta, RowTitle, Textarea } from '@/components';
import { cn } from '@/lib/cn';
import type { Definition, DefinitionKind } from '@/mocks/bpmn/types';
import { BackLink, DetailHeader, MetaItem, StateIcon, StatePill } from './components/PageBits';
import { Fold, KeyValues, PanelHeader, StateBlock } from './components/Section';
import { copyFor, type Copy } from './model/copy';
import { formatDateTime } from './model/format';
import { latest, openVersion, publishedVersion, updateMetadata, useDefinition } from './model/store';

export function DefinitionDetailPage({ kind }: { kind: DefinitionKind }) {
  const copy = copyFor[kind];
  const { key = '' } = useParams();
  const normalizedKey = key.trim();
  const definition = useDefinition(kind, normalizedKey);
  const open = definition ? openVersion(definition) : undefined;
  const headerState = open?.state ?? (definition && publishedVersion(definition) === null ? latest(definition).state : 'PUBLISHED');
  const [editing, setEditing] = useState(false);

  return (
    <Page className="pt-6">
      <BackLink to={copy.base}>{copy.detail.back}</BackLink>
      <DetailHeader
        title={definition?.title ?? (normalizedKey || copy.detail.eyebrow)}
        code={definition?.definitionKey ?? normalizedKey}
        status={definition && <StatePill copy={copy} state={headerState} header />}
        meta={definition && <MetaItem label="Владелец">{definition.ownerTenant ?? copy.ownerUnknown}</MetaItem>}
        actions={
          definition && (
            <>
              <ButtonLink
                size="sm"
                icon={<Icon name={open ? 'chev-r' : 'plus'} size={16} />}
                to={
                  open
                    ? `${copy.base}/${encodeURIComponent(definition.definitionKey)}/versions/${open.versionNumber}`
                    : `${copy.base}/${encodeURIComponent(definition.definitionKey)}/versions/new`
                }
              >
                {open ? copy.detail.openVersion(open.versionNumber) : copy.detail.createVersion}
              </ButtonLink>
              {!editing && (
                <Button size="sm" variant="secondary" icon={<Icon name="edit" size={15} />} onClick={() => setEditing(true)}>
                  Изменить
                </Button>
              )}
            </>
          )
        }
      />

      {definition ? (
        <div key={definition.definitionKey} className="flex flex-col gap-4 pt-6">
          {editing
            ? <MetadataForm definition={definition} copy={copy} onDone={() => setEditing(false)} />
            : <Description text={definition.description} copy={copy} />}
          <Versions definition={definition} copy={copy} />
          <Details definition={definition} copy={copy} />
        </div>
      ) : (
        <Panel bordered className="mt-6" label={copy.detail.overviewTitle}>
          <StateBlock icon="info" title={copy.detail.notFoundTitle} description={copy.detail.notFoundDescription(normalizedKey)} />
        </Panel>
      )}
    </Page>
  );
}

/** The description, three lines until asked for more. */
function Description({ text, copy }: { text: string | null; copy: Copy }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [long, setLong] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && !expanded) setLong(el.scrollHeight > el.clientHeight + 1);
  }, [text, expanded]);

  return (
    <Panel bordered label={copy.detail.description}>
      <div className="flex flex-col gap-1.5 px-5 py-4">
        <h2 className="h3 text-ink">{copy.detail.description}</h2>
        <p ref={ref} className={cn('max-w-[880px] text-13 text-ink-2', !expanded && 'line-clamp-3')}>
          {text ?? copy.detail.descriptionUnknown}
        </p>
        {(long || expanded) && (
          <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} className="flex w-fit items-center gap-1 text-13 text-blue-ink hover:underline">
            {expanded ? 'Свернуть' : 'Показать полностью'}
            <Icon name="chev-d" size={14} className={cn('transition-transform duration-150', expanded && 'rotate-180')} />
          </button>
        )}
      </div>
    </Panel>
  );
}

/** «Изменить»: name and description in place of the description card (key never changes). */
function MetadataForm({ definition, copy, onDone }: { definition: Definition; copy: Copy; onDone: () => void }) {
  const t = copy.detail.metadata;
  const [title, setTitle] = useState(definition.title);
  const [description, setDescription] = useState(definition.description ?? '');
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();
  const descriptionId = useId();

  const save = () => {
    if (!title.trim()) { setError(t.titleRequired); return; }
    updateMetadata(definition.kind, definition.definitionKey, { title: title.trim(), description: description.trim() });
    onDone();
  };

  return (
    <Panel bordered label={t.title}>
      <div className="flex flex-col gap-4 px-5 py-4">
        <div className="flex flex-col gap-0.5">
          <h2 className="h3 text-ink">{t.title}</h2>
          <p className="text-12 text-ink-3">{t.description}</p>
        </div>
        <Field htmlFor={titleId} error={error} label={<>{t.titleLabel} <span aria-hidden="true" className="text-red-ink">*</span></>}>
          <Input id={titleId} autoFocus maxLength={256} aria-invalid={error ? true : undefined} value={title} onChange={(e) => { setTitle(e.target.value); setError(null); }} />
        </Field>
        <Field htmlFor={descriptionId} label={t.descriptionLabel}>
          <Textarea id={descriptionId} rows={6} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="secondary" onClick={onDone}>{t.cancel}</Button>
          <Button size="sm" disabled={!title.trim()} onClick={save}>{t.save}</Button>
        </div>
      </div>
    </Panel>
  );
}

function Versions({ definition: d, copy }: { definition: Definition; copy: Copy }) {
  const versionHref = (v: number) => `${copy.base}/${encodeURIComponent(d.definitionKey)}/versions/${v}`;
  const versions = [...d.versions].sort((a, b) => b.versionNumber - a.versionNumber);
  return (
    <Panel bordered labelledBy="definition-versions-title">
      <PanelHeader id="definition-versions-title" size="sm" title={copy.detail.versionsTitle} caption={copy.resultCount(d.versions.length)} />
      <RowList meta={[260]} label={copy.detail.versionsTitle}>
        {versions.map((v) => {
          const updated = formatDateTime(v.updatedAt);
          return (
            <RowLink key={v.versionNumber} to={versionHref(v.versionNumber)}>
              <RowTitle
                icon={<Icon name={copy.kind === 'process' ? 'edit' : 'dash'} size={18} />}
                title={copy.version(v.versionNumber)}
                subtitle={v.changeNote ?? copy.versionDetail.changeNoteUnknown}
              />
              <RowMeta primary={updated ?? copy.updatedUnknown} secondary={updated ? 'изменено' : undefined} />
              <RowEnd><StateIcon copy={copy} state={v.state} /></RowEnd>
            </RowLink>
          );
        })}
      </RowList>
    </Panel>
  );
}

/** Audit and technical fields, folded: most visits don't need them. */
function Details({ definition: d, copy }: { definition: Definition; copy: Copy }) {
  const published = publishedVersion(d);
  return (
    <Fold title="Подробности" hint="ключ, тип, авторы и даты">
      <KeyValues
        rows={[
          { label: copy.detail.key, value: d.definitionKey, mono: true },
          { label: copy.detail.kind, value: copy.kindValue, mono: true },
          { label: copy.detail.publishedVersion, value: published === null ? copy.notPublished : copy.version(published) },
          { label: copy.detail.owner, value: d.ownerTenant ?? copy.ownerUnknown, mono: true },
          { label: copy.detail.createdBy, value: d.createdBy ?? '—', mono: true },
          { label: copy.detail.created, value: formatDateTime(d.createdAt) ?? 'дата создания недоступна' },
          { label: copy.detail.updatedBy, value: d.updatedBy ?? '—', mono: true },
          { label: copy.detail.updated, value: formatDateTime(d.updatedAt) ?? copy.updatedUnknown },
        ]}
      />
    </Fold>
  );
}

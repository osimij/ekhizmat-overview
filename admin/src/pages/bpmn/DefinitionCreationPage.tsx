// Figma 127:2 — Новый процесс BPMN · Figma 130:2 — Новая версия процесса BPMN
// Figma 132:2 — Новое правило DMN · Figma 136:2 — Новая версия правила DMN
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, ButtonLink, Card, Field, Input, Page, Textarea } from '@/components';
import type { Definition, DefinitionKind, ValidationReport } from '@/mocks/bpmn/types';
import { FileDrop } from './components/FileDrop';
import { BackLink, RegistryHeader } from './components/PageBits';
import { CodeBlock, Feedback, Notice, PanelHeader, StateBlock } from './components/Section';
import { ReportIssues } from './components/VersionSections';
import { copyFor, type Copy } from './model/copy';
import { createDefinition, createVersion, definitionExists, latest, openVersion, useDefinition } from './model/store';
import { readIdentity, validateSource } from './model/xml';

type Mode = 'definition' | 'version';

export function DefinitionCreationPage({ kind, mode }: { kind: DefinitionKind; mode: Mode }) {
  const copy = copyFor[kind];
  const c = copy.creation;
  const { key = '' } = useParams();
  const definition = useDefinition(kind, key.trim());
  const isVersion = mode === 'version';
  const backTo = isVersion ? `${copy.base}/${encodeURIComponent(key.trim())}` : copy.base;
  const open = definition ? openVersion(definition) : undefined;

  let body: ReactNode;
  if (isVersion && !definition) {
    body = (
      <Card className="mt-5">
        <StateBlock icon="info" title={c.notFoundTitle} description={copy.detail.notFoundDescription(key)} />
      </Card>
    );
  } else if (isVersion && definition && open) {
    body = (
      <Card className="mt-5">
        <StateBlock
          icon="info"
          title={c.openVersionTitle}
          description={c.openVersionDescription(open.versionNumber, open.state)}
          action={
            <ButtonLink size="sm" to={`${copy.base}/${encodeURIComponent(definition.definitionKey)}/versions/${open.versionNumber}`}>
              {c.openExistingVersion}
            </ButtonLink>
          }
        />
      </Card>
    );
  } else {
    body = <CreationForm key={key} copy={copy} mode={mode} definition={definition} backTo={backTo} />;
  }

  return (
    <Page className="pt-6">
      <BackLink to={backTo} size={kind === 'decision' ? 'sm' : 'lg'}>
        {isVersion ? c.backToDefinition : c.backToRegistry}
      </BackLink>
      <RegistryHeader
        title={isVersion ? c.versionTitle : c.definitionTitle}
        subtitle={isVersion ? c.versionSubtitle(key.trim()) : c.definitionSubtitle}
      />
      {body}
    </Page>
  );
}

type Msg = { tone: 'success' | 'error'; text: string };

function CreationForm({ copy, mode, definition, backTo }: { copy: Copy; mode: Mode; definition: Definition | null; backTo: string }) {
  const c = copy.creation;
  const kind = copy.kind;
  const isVersion = mode === 'version';
  const navigate = useNavigate();
  const sourceVersion = definition ? latest(definition).versionNumber : null;

  const [defKey, setDefKey] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [baseVersion, setBaseVersion] = useState(sourceVersion ? String(sourceVersion) : '');
  const [source, setSource] = useState('');
  const [changeNote, setChangeNote] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [baseError, setBaseError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Msg | null>(null);
  const [result, setResult] = useState<ValidationReport | null>(null);
  const ids = { key: useId(), title: useId(), description: useId(), base: useId(), source: useId(), note: useId(), fileHelp: useId() };

  function clear() {
    setSourceError(null);
    setKeyError(null);
    setBaseError(null);
    setFeedback(null);
    setResult(null);
  }

  function validate() {
    const expected = isVersion ? definition?.definitionKey : defKey.trim() || undefined;
    setResult(validateSource(kind, source, expected));
    setFeedback({ tone: 'success', text: c.validationSuccess });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    clear();

    if (isVersion && definition) {
      const base = baseVersion.trim() ? Number(baseVersion) : null;
      if (base !== null && !definition.versions.some((v) => v.versionNumber === base)) {
        setBaseError(c.baseVersionMissing);
        return;
      }
      if (source.trim()) {
        const report = validateSource(kind, source, definition.definitionKey);
        if (!report.storable) {
          setResult(report);
          setFeedback({ tone: 'error', text: c.validationError });
          return;
        }
      }
      const created = createVersion(kind, definition.definitionKey, {
        baseVersion: base,
        source: source.trim() ? source : null,
        changeNote: changeNote.trim() || null,
      });
      navigate(`${copy.base}/${encodeURIComponent(created.definitionKey)}/versions/${created.versionNumber}`, { replace: true });
      return;
    }

    if (!source.trim()) {
      setSourceError(c.sourceRequired);
      return;
    }
    const identity = readIdentity(kind, source);
    const report = validateSource(kind, source, kind === 'decision' && defKey.trim() ? defKey.trim() : undefined);
    if (!identity || !report.storable) {
      setResult(report);
      if (report.issues.some((i) => i.code === 'KEY_MISMATCH')) setKeyError(c.keyMismatch);
      setFeedback({ tone: 'error', text: c.validationError });
      return;
    }
    if (definitionExists(kind, identity.id)) {
      setFeedback({ tone: 'error', text: c.conflict });
      return;
    }
    const created = createDefinition(kind, {
      key: identity.id,
      title: title.trim() || identity.name || identity.id,
      description: description.trim() || null,
      source,
      changeNote: changeNote.trim() || null,
    });
    // Live app: BPMN opens the new draft version, DMN returns to the registry.
    navigate(kind === 'process' ? `${copy.base}/${encodeURIComponent(created.definitionKey)}/versions/1` : copy.base, { replace: true });
  }

  return (
    <Card className="mt-5 overflow-hidden">
      <section aria-label={isVersion ? c.versionDocumentTitle : c.definitionDocumentTitle}>
        <PanelHeader
          divider
          title={isVersion ? c.versionDocumentTitle : c.definitionDocumentTitle}
          caption={isVersion && sourceVersion ? c.defaultsToVersion(sourceVersion) : c.typed}
        />
        <form onSubmit={submit} className="flex flex-col gap-4 p-4">
          <div className={kind === 'process' ? 'pt-4' : undefined}>
            <Notice tone={kind === 'process' ? 'amber' : 'blue'}>{isVersion ? c.versionContractNote : c.contractNote}</Notice>
          </div>

          {!isVersion ? (
            <div className="grid grid-cols-2 gap-4">
              {kind === 'decision' && (
                <Field label={c.keyLabel} htmlFor={ids.key} hint={c.keyHelp} error={keyError}>
                  <Input id={ids.key} autoComplete="off" maxLength={255} placeholder={c.keyPlaceholder} value={defKey}
                    onChange={(e) => { setDefKey(e.target.value); clear(); }} />
                </Field>
              )}
              <Field label={c.titleLabel} htmlFor={ids.title}>
                <Input id={ids.title} maxLength={256} placeholder={c.titlePlaceholder} value={title}
                  onChange={(e) => { setTitle(e.target.value); setFeedback(null); }} />
              </Field>
              <Field label={c.descriptionLabel} htmlFor={ids.description} className="col-span-2">
                <Textarea id={ids.description} className="min-h-[104px]!" placeholder={c.descriptionPlaceholder} value={description}
                  onChange={(e) => setDescription(e.target.value)} />
              </Field>
            </div>
          ) : (
            <Field label={c.baseVersionLabel} htmlFor={ids.base} hint={c.baseVersionHelp} error={baseError}>
              <Input id={ids.base} type="number" min={1} placeholder={c.baseVersionPlaceholder} value={baseVersion}
                onChange={(e) => { setBaseVersion(e.target.value); clear(); }} />
            </Field>
          )}

          <Field label={c.fileLabel} hint={isVersion ? c.versionFileHelp : c.fileHelp}>
            <FileDrop
              accept={c.fileAccept}
              title={fileName ? c.replaceFile : c.chooseFile}
              caption={fileName ? c.selectedFile(fileName) : c.noFileSelected}
              onText={(text, name) => { setSource(text); setFileName(name); clear(); }}
              onError={() => { setFileName(null); setFeedback({ tone: 'error', text: c.fileReadError }); }}
            />
          </Field>

          <Field
            htmlFor={ids.source}
            label={isVersion ? c.versionSourceLabel : <>{c.sourceLabel} <span aria-hidden="true" className="text-red-ink">*</span></>}
            hint={isVersion ? c.versionSourceHelp : c.sourceHelp}
            error={sourceError}
          >
            <Textarea
              id={ids.source}
              spellCheck={false}
              aria-invalid={sourceError ? true : undefined}
              className="min-h-[104px]! font-mono text-12! leading-5!"
              placeholder={isVersion ? c.versionSourcePlaceholder : c.sourcePlaceholder}
              value={source}
              onChange={(e) => { setSource(e.target.value); setFileName(null); clear(); }}
            />
          </Field>

          <Field label={c.changeNoteLabel} htmlFor={ids.note}>
            <Textarea id={ids.note} className="min-h-[104px]!" placeholder={c.changeNotePlaceholder} value={changeNote}
              onChange={(e) => setChangeNote(e.target.value)} />
          </Field>

          <div>
            <div className="flex justify-end gap-2">
              {kind === 'decision' && <ButtonLink size="sm" variant="secondary" to={backTo}>{c.cancel}</ButtonLink>}
              <Button size="sm" variant="secondary" disabled={!source.trim()} onClick={validate}>{c.validate}</Button>
              <Button size="sm" type="submit" disabled={result?.storable === false}>
                {isVersion ? c.createVersion : c.createDefinition}
              </Button>
            </div>
            {feedback && <Feedback tone={feedback.tone}>{feedback.text}</Feedback>}
            {result && (
              <div className="pt-4">
                <h3 className="pb-1 text-13 font-medium text-ink">{c.validationResult}</h3>
                <ReportIssues report={result} copy={copy} />
                <CodeBlock className="mt-3 max-h-[260px]">{JSON.stringify(result, null, 2)}</CodeBlock>
              </div>
            )}
          </div>
        </form>
      </section>
    </Card>
  );
}

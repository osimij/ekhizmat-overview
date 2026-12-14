import { useId, useState } from 'react';
import { Button, StatusPill, Textarea } from '@/components';
import type { Definition, DefinitionVersion, ValidationReport } from '@/mocks/bpmn/types';
import type { Copy } from '../model/copy';
import { saveDraft } from '../model/store';
import { validateSource } from '../model/xml';
import { FileDrop } from './FileDrop';
import { CodeBlock, Feedback, SubSection } from './Section';

type Msg = { tone: 'success' | 'error'; text: string };

/**
 * Editable document of a DRAFT version (live app: *DraftEditor). Not captured in
 * Figma (every captured version is published); styled with the creation-form parts.
 */
export function DraftEditor({ definition, version, copy }: { definition: Definition; version: DefinitionVersion; copy: Copy }) {
  const t = copy.versionDetail.editor;
  const c = copy.creation;
  const [source, setSource] = useState(version.source);
  const [changeNote, setChangeNote] = useState(version.changeNote ?? '');
  const [fileName, setFileName] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [feedback, setFeedback] = useState<Msg | null>(null);
  const [result, setResult] = useState<ValidationReport | null>(null);
  const sourceId = useId();
  const noteId = useId();
  const helpId = useId();

  function reset() {
    setInvalid(false);
    setFeedback(null);
    setResult(null);
  }

  function validate() {
    if (!source.trim()) {
      setInvalid(true);
      setFeedback({ tone: 'error', text: t.sourceRequired });
      return;
    }
    setResult(validateSource(definition.kind, source, definition.definitionKey));
    setFeedback({ tone: 'success', text: t.validationSuccess });
  }

  function save() {
    if (!source.trim()) {
      setInvalid(true);
      setFeedback({ tone: 'error', text: t.sourceRequired });
      return;
    }
    const report = saveDraft(definition.kind, definition.definitionKey, version.versionNumber, {
      source,
      changeNote: changeNote.trim() || null,
    });
    setFeedback({ tone: 'success', text: report.issues.length && definition.kind === 'decision' ? t.saveWithIssues : t.saveSuccess });
  }

  return (
    <SubSection title={t.title} description={t.description} aside={<StatusPill tone="gray">{copy.fmt} XML</StatusPill>}>
      <p className="pt-3 text-13 text-ink-2">{t.note}</p>

      <div className="flex flex-col gap-2 pt-4">
        <span className="text-13 font-medium text-ink">{c.fileLabel}</span>
        <FileDrop
          accept={c.fileAccept}
          title={fileName ? c.replaceFile : c.chooseFile}
          caption={fileName ? c.selectedFile(fileName) : c.noFileSelected}
          describedBy={helpId}
          onText={(text, name) => { setSource(text); setFileName(name); reset(); }}
          onError={() => { setFileName(null); setFeedback({ tone: 'error', text: c.fileReadError }); }}
        />
        <p id={helpId} className="text-13 text-ink-3">{c.fileHelp}</p>
      </div>

      <div className="flex flex-col pt-4">
        <label htmlFor={sourceId} className="pb-2 text-13 font-medium text-ink">{c.sourceLabel}</label>
        <Textarea
          id={sourceId}
          spellCheck={false}
          aria-invalid={invalid ? true : undefined}
          className="h-[360px] font-mono text-12! leading-5! whitespace-pre"
          value={source}
          onChange={(e) => { setSource(e.target.value); setFileName(null); reset(); }}
        />
        <p className="pt-2 text-13 text-ink-3">{t.sourceHelp}</p>
      </div>

      <div className="flex flex-col pt-4">
        <label htmlFor={noteId} className="pb-2 text-13 font-medium text-ink">{t.changeNoteLabel}</label>
        <Textarea id={noteId} className="min-h-[104px]!" value={changeNote} onChange={(e) => { setChangeNote(e.target.value); setFeedback(null); }} />
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button size="sm" variant="secondary" disabled={!source.trim()} onClick={validate}>{t.validate}</Button>
        <Button size="sm" disabled={result?.storable === false} onClick={save}>{t.save}</Button>
      </div>
      {feedback && <Feedback tone={feedback.tone}>{feedback.text}</Feedback>}
      {result && (
        <div className="pt-4">
          <h3 className="pb-2 text-13 font-medium text-ink">{c.validationResult}</h3>
          <CodeBlock>{JSON.stringify(result, null, 2)}</CodeBlock>
        </div>
      )}
    </SubSection>
  );
}

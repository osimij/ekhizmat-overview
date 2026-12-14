// Figma 135:244 — "Тестовое вычисление" (DMN version page). Evaluates the DMN locally.
import { useId, useState, type FormEvent } from 'react';
import { Button, StatusPill, Textarea } from '@/components';
import type { DefinitionVersion } from '@/mocks/bpmn/types';
import { evaluationCopy as t } from '../model/copy';
import { evaluateDecision, type EvaluationResult } from '../model/xml';
import { CodeBlock, SubSection } from './Section';

export function EvaluationPanel({ version }: { version: DefinitionVersion }) {
  const [inputs, setInputs] = useState('{}');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const fieldId = useId();
  const helpId = useId();

  function run(e: FormEvent) {
    e.preventDefault();
    let parsed: unknown;
    try {
      parsed = JSON.parse(inputs);
    } catch {
      setError(t.invalidJson);
      setResult(null);
      return;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      setError(t.objectRequired);
      setResult(null);
      return;
    }
    const r = evaluateDecision(version.source, parsed as Record<string, unknown>);
    if (!r) {
      setError(t.validation);
      return;
    }
    setError(null);
    setResult(r);
  }

  return (
    <SubSection title={t.title} description={t.description}>
      <form onSubmit={run} className="flex flex-col pt-4">
        <label htmlFor={fieldId} className="pb-2 text-13 font-medium text-ink">{t.inputsLabel}</label>
        <Textarea
          id={fieldId}
          spellCheck={false}
          aria-describedby={helpId}
          aria-invalid={error ? true : undefined}
          className="min-h-[104px]! font-mono text-12! leading-5!"
          value={inputs}
          onChange={(e) => { setInputs(e.target.value); setError(null); setResult(null); }}
        />
        <div className="flex items-start justify-between gap-4 pt-2">
          <p id={helpId} className="text-12 text-ink-3">{t.inputsHelp}</p>
          <Button size="sm" type="submit">{t.run}</Button>
        </div>
      </form>
      {error && <p role="alert" className="pt-3 text-13 text-red-ink">{error}</p>}
      {result && <Result result={result} />}
    </SubSection>
  );
}

function Result({ result }: { result: EvaluationResult }) {
  const needsInput = result.missingInputs.length > 0;
  const noResult = result.matchedRules.length === 0 || result.result === null;
  return (
    <div aria-live="polite" className="mt-4 rounded-14 border border-line-in p-4">
      <div className="flex items-center justify-between gap-4">
        <h3 className="h3 text-ink">{t.resultTitle}</h3>
        <StatusPill tone={needsInput || noResult ? 'amber' : 'green'}>
          {needsInput ? t.needsInput : noResult ? t.noMatchedRules : t.completed}
        </StatusPill>
      </div>
      <dl className="grid grid-cols-2 gap-4 pt-3">
        <div><dt className="text-12 text-ink-3">{t.decision}</dt><dd className="pt-1 font-mono text-13 text-ink">{result.decisionId}</dd></div>
        <div><dt className="text-12 text-ink-3">{t.hitPolicy}</dt><dd className="pt-1 font-mono text-13 text-ink">{result.hitPolicy}</dd></div>
      </dl>
      <div className="grid grid-cols-2 gap-4 pt-4">
        <List title={t.matchedRules} items={result.matchedRules} empty={t.noMatchedRules} />
        <List title={t.missingInputs} items={result.missingInputs} empty={t.noMissingInputs} warning={needsInput} />
      </div>
      <div className="grid grid-cols-2 gap-4 pt-4">
        <Json title={t.outputs} value={result.outputs.length ? result.outputs : null} empty={t.noOutputs} />
        <Json title={t.finalResult} value={result.result} empty={t.emptyResult} />
      </div>
    </div>
  );
}

function List({ title, items, empty, warning }: { title: string; items: string[]; empty: string; warning?: boolean }) {
  return (
    <section className="rounded-14 bg-field-on-panel p-3">
      <h4 className={warning ? 'text-13 font-medium text-amber' : 'text-13 font-medium text-ink'}>{title}</h4>
      {items.length ? (
        <ul className="flex flex-wrap gap-1.5 pt-2">
          {items.map((i) => <li key={i}><code className="rounded-10 bg-panel px-2 py-0.5 font-mono text-12 text-ink">{i}</code></li>)}
        </ul>
      ) : (
        <p className="pt-1 text-13 text-ink-3">{empty}</p>
      )}
    </section>
  );
}

function Json({ title, value, empty }: { title: string; value: unknown; empty: string }) {
  return (
    <section>
      <h4 className="pb-2 text-13 font-medium text-ink">{title}</h4>
      {value === null || value === undefined ? <p className="text-13 text-ink-3">{empty}</p> : <CodeBlock>{JSON.stringify(value, null, 2)}</CodeBlock>}
    </section>
  );
}

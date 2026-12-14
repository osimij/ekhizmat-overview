/**
 * Local stand-ins for the Admin BFF validate / evaluate endpoints: parse the
 * BPMN or DMN document in the browser and return the same report shapes.
 */
import type { DefinitionKind, ValidationIssue, ValidationReport } from '@/mocks/bpmn/types';

const BPMN_NS = 'http://www.omg.org/spec/BPMN/20100524/MODEL';

function parse(source: string): Document | null {
  const doc = new DOMParser().parseFromString(source, 'application/xml');
  return doc.getElementsByTagName('parsererror').length ? null : doc;
}

/** Root id + name of the executable element (bpmn:process / decision). */
export function readIdentity(kind: DefinitionKind, source: string): { id: string; name: string | null } | null {
  const doc = parse(source);
  if (!doc) return null;
  const el =
    kind === 'process'
      ? doc.getElementsByTagNameNS(BPMN_NS, 'process')[0] ?? doc.getElementsByTagName('bpmn:process')[0]
      : doc.getElementsByTagName('decision')[0];
  const id = el?.getAttribute('id');
  return id ? { id, name: el.getAttribute('name') } : null;
}

export function validateSource(kind: DefinitionKind, source: string, expectedKey?: string): ValidationReport {
  const issues: ValidationIssue[] = [];
  const doc = parse(source);
  if (!doc) {
    return {
      valid: false,
      storable: false,
      issues: [{ severity: 'ERROR', code: 'XML_PARSE', message: 'Документ не является корректным XML.' }],
    };
  }
  const identity = readIdentity(kind, source);
  if (!identity) {
    issues.push({
      severity: 'ERROR',
      code: kind === 'process' ? 'PROCESS_MISSING' : 'DECISION_MISSING',
      message: kind === 'process' ? 'В документе нет элемента bpmn:process с атрибутом id.' : 'В документе нет элемента decision с атрибутом id.',
    });
    return { valid: false, storable: false, issues };
  }
  if (expectedKey && identity.id !== expectedKey) {
    issues.push({
      severity: 'ERROR',
      code: 'KEY_MISMATCH',
      message: `id «${identity.id}» не совпадает с неизменяемым ключом «${expectedKey}».`,
      nodeId: identity.id,
      nodeName: identity.name,
    });
    return { valid: false, storable: false, issues };
  }
  if (kind === 'process') {
    const process = doc.getElementsByTagNameNS(BPMN_NS, 'process')[0];
    if (process?.getAttribute('isExecutable') !== 'true') {
      issues.push({ severity: 'ERROR', code: 'NOT_EXECUTABLE', message: 'Процесс должен быть помечен isExecutable="true".', nodeId: identity.id });
    }
    if (!doc.getElementsByTagNameNS(BPMN_NS, 'startEvent').length) {
      issues.push({ severity: 'ERROR', code: 'START_EVENT_MISSING', message: 'Нет стартового события.', nodeId: identity.id });
    }
    if (source.includes('zeebe:')) {
      issues.push({ severity: 'ERROR', code: 'ZEEBE_MARKUP', message: 'Разметка Zeebe/Camunda 8 не поддерживается.' });
    }
  } else {
    const table = doc.getElementsByTagName('decisionTable')[0];
    if (!table) {
      issues.push({ severity: 'ERROR', code: 'DECISION_TABLE_MISSING', message: 'Решение должно содержать decisionTable.', nodeId: identity.id });
    } else if (!table.getElementsByTagName('rule').length) {
      issues.push({ severity: 'WARNING', code: 'NO_RULES', message: 'В таблице решения нет ни одного правила.', nodeId: identity.id });
    }
  }
  return { valid: !issues.some((i) => i.severity === 'ERROR'), storable: true, issues };
}

/* ---------------- DMN evaluation ---------------- */

export type EvaluationResult = {
  decisionId: string;
  hitPolicy: string;
  matchedRules: string[];
  missingInputs: string[];
  outputs: Record<string, unknown>[];
  result: unknown;
};

function literal(text: string): unknown {
  const t = text.trim();
  if (/^".*"$/.test(t)) return t.slice(1, -1);
  if (t === 'true' || t === 'false') return t === 'true';
  if (t !== '' && !Number.isNaN(Number(t))) return Number(t);
  return t;
}

function matches(entry: string, value: unknown): boolean {
  const t = entry.trim();
  if (t === '' || t === '-') return true;
  if (t.startsWith('not(') && t.endsWith(')')) return !matches(t.slice(4, -1), value);
  const parts = t.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length > 1) return parts.some((p) => matches(p, value));
  const cmp = /^(<=|>=|<|>)\s*(.+)$/.exec(t);
  if (cmp) {
    const n = Number(value);
    const ref = Number(cmp[2]);
    if (Number.isNaN(n)) return false;
    return cmp[1] === '<' ? n < ref : cmp[1] === '<=' ? n <= ref : cmp[1] === '>' ? n > ref : n >= ref;
  }
  const range = /^([[\]])\s*(-?[\d.]+)\s*\.\.\s*(-?[\d.]+)\s*([[\]])$/.exec(t);
  if (range) {
    const n = Number(value);
    const lo = Number(range[2]);
    const hi = Number(range[3]);
    return (range[1] === '[' ? n >= lo : n > lo) && (range[4] === ']' ? n <= hi : n < hi);
  }
  return literal(t) === value;
}

export function evaluateDecision(source: string, inputs: Record<string, unknown>): EvaluationResult | null {
  const doc = parse(source);
  const decision = doc?.getElementsByTagName('decision')[0];
  const table = decision?.getElementsByTagName('decisionTable')[0];
  if (!decision || !table) return null;
  const hitPolicy = table.getAttribute('hitPolicy') ?? 'UNIQUE';
  const inputVars = Array.from(table.getElementsByTagName('input')).map(
    (i) => i.getElementsByTagName('inputExpression')[0]?.getElementsByTagName('text')[0]?.textContent?.trim() ?? '',
  );
  const outputNames = Array.from(table.getElementsByTagName('output')).map((o) => o.getAttribute('name') ?? o.getAttribute('id') ?? 'output');
  const missingInputs = inputVars.filter((v) => v && !(v in inputs));
  const matchedRules: string[] = [];
  const outputs: Record<string, unknown>[] = [];
  if (missingInputs.length === 0) {
    for (const rule of Array.from(table.getElementsByTagName('rule'))) {
      const entries = Array.from(rule.getElementsByTagName('inputEntry')).map((e) => e.getElementsByTagName('text')[0]?.textContent ?? '');
      if (entries.every((entry, i) => matches(entry, inputs[inputVars[i]]))) {
        matchedRules.push(rule.getAttribute('id') ?? `rule-${matchedRules.length + 1}`);
        const row: Record<string, unknown> = {};
        Array.from(rule.getElementsByTagName('outputEntry')).forEach((e, i) => {
          row[outputNames[i]] = literal(e.getElementsByTagName('text')[0]?.textContent ?? '');
        });
        outputs.push(row);
        if (hitPolicy === 'UNIQUE' || hitPolicy === 'FIRST') break;
      }
    }
  }
  const first = outputs[0];
  const single = first && Object.keys(first).length === 1 ? Object.values(first)[0] : first;
  return {
    decisionId: decision.getAttribute('id') ?? '',
    hitPolicy,
    matchedRules,
    missingInputs,
    outputs,
    result: outputs.length === 0 ? null : hitPolicy === 'COLLECT' ? outputs : single,
  };
}

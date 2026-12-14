/**
 * In-memory stand-in for the Admin BFF process/decision definition endpoints.
 * Seeded from src/mocks/bpmn; every command (create, save draft, lifecycle,
 * metadata) mutates this store so the prototype stays consistent while you
 * click around. A reload resets it.
 */
import { useSyncExternalStore } from 'react';
import { decisionSeeds } from '@/mocks/bpmn/decisions';
import { processSeeds } from '@/mocks/bpmn/processes';
import { decisionSourceFor, processSourceFor } from '@/mocks/bpmn/sources';
import type { Definition, DefinitionKind, DefinitionSeed, DefinitionVersion, VersionState } from '@/mocks/bpmn/types';
import { validateSource } from './xml';

export const CURRENT_USER = '0b7e4a12-5c3d-4f8e-9a61-2d7c8e9f1a34';
export const OPEN_STATES: VersionState[] = ['DRAFT', 'IN_REVIEW', 'APPROVED', 'PUBLISHING', 'FAILED'];

function hydrate(kind: DefinitionKind, seed: DefinitionSeed): Definition {
  const source = kind === 'process'
    ? processSourceFor(seed.definitionKey, seed.title, seed.description)
    : decisionSourceFor(seed.definitionKey, seed.title);
  return {
    ...seed,
    kind,
    versions: seed.versions.map((v) => ({ ...v, source, report: validateSource(kind, source, seed.definitionKey) })),
  };
}

type State = Record<DefinitionKind, Definition[]>;
let state: State | null = null;
const listeners = new Set<() => void>();

function current(): State {
  state ??= {
    process: processSeeds.map((s) => hydrate('process', s)),
    decision: decisionSeeds.map((s) => hydrate('decision', s)),
  };
  return state;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function commit(kind: DefinitionKind, next: Definition[]) {
  state = { ...current(), [kind]: next };
  listeners.forEach((l) => l());
}

function updateDefinition(kind: DefinitionKind, key: string, fn: (d: Definition) => Definition) {
  commit(kind, current()[kind].map((d) => (d.definitionKey === key ? fn(d) : d)));
}

function now() {
  const d = new Date();
  d.setSeconds(0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
}

function uuid() {
  return crypto.randomUUID();
}

async function digest(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* ---------------- selectors ---------------- */

export function latest(d: Definition): DefinitionVersion {
  return d.versions.reduce((a, b) => (b.versionNumber > a.versionNumber ? b : a));
}
export function publishedVersion(d: Definition): number | null {
  return d.versions.find((v) => v.state === 'PUBLISHED')?.versionNumber ?? null;
}
export function openVersion(d: Definition): DefinitionVersion | undefined {
  return d.versions.find((v) => OPEN_STATES.includes(v.state));
}

export function useDefinitions(kind: DefinitionKind): Definition[] {
  return useSyncExternalStore(subscribe, () => current()[kind]);
}
export function useDefinition(kind: DefinitionKind, key: string): Definition | null {
  const list = useDefinitions(kind);
  return list.find((d) => d.definitionKey === key) ?? null;
}

/* ---------------- commands ---------------- */

export function definitionExists(kind: DefinitionKind, key: string) {
  return current()[kind].some((d) => d.definitionKey === key);
}

export function createDefinition(
  kind: DefinitionKind,
  input: { key: string; title: string; description: string | null; source: string; changeNote: string | null },
) {
  const at = now();
  const definition: Definition = {
    kind,
    definitionKey: input.key,
    title: input.title,
    description: input.description,
    ownerTenant: 'agc-125',
    createdBy: CURRENT_USER,
    createdAt: at,
    updatedBy: CURRENT_USER,
    updatedAt: at,
    versions: [
      {
        versionNumber: 1,
        state: 'DRAFT',
        changeNote: input.changeNote,
        createdBy: CURRENT_USER,
        createdAt: at,
        updatedAt: at,
        deployment: null,
        source: input.source,
        report: validateSource(kind, input.source, input.key),
      },
    ],
  };
  commit(kind, [definition, ...current()[kind]]);
  return { definitionKey: input.key, versionNumber: 1 };
}

export function createVersion(
  kind: DefinitionKind,
  key: string,
  input: { baseVersion: number | null; source: string | null; changeNote: string | null },
) {
  const d = current()[kind].find((x) => x.definitionKey === key);
  if (!d) throw new Error('notFound');
  const base = input.baseVersion ? d.versions.find((v) => v.versionNumber === input.baseVersion) : latest(d);
  if (!base) throw new Error('baseVersion');
  const source = input.source ?? base.source;
  const at = now();
  const versionNumber = latest(d).versionNumber + 1;
  const version: DefinitionVersion = {
    versionNumber,
    state: 'DRAFT',
    changeNote: input.changeNote,
    createdBy: CURRENT_USER,
    createdAt: at,
    updatedAt: at,
    deployment: null,
    source,
    report: validateSource(kind, source, key),
  };
  updateDefinition(kind, key, (x) => ({ ...x, updatedAt: at, updatedBy: CURRENT_USER, versions: [...x.versions, version] }));
  return { definitionKey: key, versionNumber };
}

function patchVersion(kind: DefinitionKind, key: string, versionNumber: number, patch: (v: DefinitionVersion) => DefinitionVersion) {
  const at = now();
  updateDefinition(kind, key, (d) => ({
    ...d,
    updatedAt: at,
    updatedBy: CURRENT_USER,
    versions: d.versions.map((v) => (v.versionNumber === versionNumber ? { ...patch(v), updatedAt: at } : v)),
  }));
}

export function saveDraft(kind: DefinitionKind, key: string, versionNumber: number, input: { source: string; changeNote: string | null }) {
  const report = validateSource(kind, input.source, key);
  patchVersion(kind, key, versionNumber, (v) => ({ ...v, source: input.source, changeNote: input.changeNote, report }));
  return report;
}

export function updateMetadata(kind: DefinitionKind, key: string, input: { title: string; description: string }) {
  updateDefinition(kind, key, (d) => ({
    ...d,
    title: input.title,
    description: input.description || null,
    updatedAt: now(),
    updatedBy: CURRENT_USER,
  }));
}

export type LifecycleAction = 'submit' | 'approve' | 'return' | 'publish';

export function runLifecycle(kind: DefinitionKind, key: string, versionNumber: number, action: LifecycleAction, reason?: string) {
  if (action === 'submit') patchVersion(kind, key, versionNumber, (v) => ({ ...v, state: 'IN_REVIEW', reviewNote: null }));
  if (action === 'approve') patchVersion(kind, key, versionNumber, (v) => ({ ...v, state: 'APPROVED' }));
  if (action === 'return') patchVersion(kind, key, versionNumber, (v) => ({ ...v, state: 'DRAFT', reviewNote: reason || null }));
  if (action === 'publish') {
    patchVersion(kind, key, versionNumber, (v) => ({ ...v, state: 'PUBLISHING', deploymentError: undefined }));
    // The background worker confirms the deployment a moment later.
    window.setTimeout(() => void finishPublish(kind, key, versionNumber), 1600);
  }
}

async function finishPublish(kind: DefinitionKind, key: string, versionNumber: number) {
  const d = current()[kind].find((x) => x.definitionKey === key);
  const v = d?.versions.find((x) => x.versionNumber === versionNumber);
  if (!d || !v || v.state !== 'PUBLISHING') return;
  const at = now();
  const deploymentId = uuid();
  const sourceDigest = await digest(v.source);
  const workerContractDigest = await digest(`${key}:worker-contract`);
  updateDefinition(kind, key, (x) => ({
    ...x,
    updatedAt: at,
    versions: x.versions.map((ver): DefinitionVersion => {
      if (ver.versionNumber === versionNumber) {
        return {
          ...ver,
          state: 'PUBLISHED',
          updatedAt: at,
          deployment: {
            operationId: uuid(),
            engine: 'operaton',
            deploymentId,
            engineDefinitionId: `${key}:${versionNumber}:${uuid()}`,
            engineVersion: versionNumber,
            deployedAt: at,
            sourceDigest,
            workerContractDigest,
          },
        };
      }
      return ver.state === 'PUBLISHED' ? { ...ver, state: 'SUPERSEDED' } : ver;
    }),
  }));
}

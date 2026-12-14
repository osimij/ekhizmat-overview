import { useSyncExternalStore } from 'react';
import { documentTemplatesSeed, demoUser } from '@/mocks/templates/documentTemplates';
import { notificationTemplatesSeed } from '@/mocks/templates/notificationTemplates';
import type {
  BuilderSource, DocumentTemplate, DocumentVersion, LocalizedTexts, NotificationChannel,
  NotificationTemplate, Purpose, Scope, VersionState,
} from '@/mocks/templates/types';
import { LANGS } from '@/mocks/templates/types';
import { compileAll } from './markup';

/**
 * Section-local mock backend. Module-level state survives route changes, so a
 * template created in a dialog shows up in the registry and its card.
 */
interface State {
  notifications: NotificationTemplate[];
  documents: DocumentTemplate[];
}

let state: State = { notifications: notificationTemplatesSeed, documents: documentTemplatesSeed };
const listeners = new Set<() => void>();

function set(next: (s: State) => State) {
  state = next(state);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useTemplatesState(): State {
  return useSyncExternalStore(subscribe, () => state);
}

export function useNotification(id: string | undefined) {
  const s = useTemplatesState();
  return id ? s.notifications.find((t) => t.id === id) : undefined;
}

export function useDocument(id: string | undefined) {
  const s = useTemplatesState();
  return id ? s.documents.find((t) => t.id === id) : undefined;
}

const now = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();

/* ======================= Notification templates ======================= */

function patchNotification(id: string, fn: (t: NotificationTemplate) => NotificationTemplate) {
  set((s) => ({ ...s, notifications: s.notifications.map((t) => (t.id === id ? fn(t) : t)) }));
}

export const notificationActions = {
  create(input: { code: string; channel: NotificationChannel; description: string | null; texts: LocalizedTexts }): string {
    const id = `nt-${uuid().slice(0, 8)}`;
    const at = now();
    const template: NotificationTemplate = {
      id,
      ...input,
      agencyCode: null,
      status: 'DRAFT',
      currentVersion: 1,
      lastPublishedVersion: null,
      optLock: 0,
      updatedAt: at,
      author: demoUser.id,
      submittedBy: null,
      approvedBy: null,
      publishedBy: null,
      reviewComment: null,
      versions: [{ number: 1, status: 'DRAFT', updatedAt: at }],
    };
    set((s) => ({ ...s, notifications: [template, ...s.notifications] }));
    return id;
  },

  /** Saving texts of a published template opens a new draft version; the published one stays active. */
  save(id: string, patch: { description?: string | null; texts?: Partial<LocalizedTexts> }) {
    patchNotification(id, (t) => {
      const at = now();
      const texts = patch.texts ? { ...t.texts, ...patch.texts } : t.texts;
      if (patch.texts && t.status === 'PUBLISHED') {
        const number = t.currentVersion + 1;
        return {
          ...t, ...('description' in patch ? { description: patch.description ?? null } : {}), texts,
          status: 'DRAFT', currentVersion: number, optLock: t.optLock + 1, updatedAt: at,
          author: demoUser.id, submittedBy: null, approvedBy: null, publishedBy: null, reviewComment: null,
          versions: [...t.versions, { number, status: 'DRAFT', updatedAt: at }],
        };
      }
      return { ...t, ...('description' in patch ? { description: patch.description ?? null } : {}), texts, optLock: t.optLock + 1, updatedAt: at };
    });
  },

  lifecycle(id: string, action: 'submit' | 'approve' | 'publish' | 'return', comment?: string | null) {
    patchNotification(id, (t) => {
      const at = now();
      const status = action === 'submit' ? 'IN_REVIEW' : action === 'approve' ? 'APPROVED' : action === 'publish' ? 'PUBLISHED' : 'DRAFT';
      return {
        ...t,
        status,
        optLock: t.optLock + 1,
        updatedAt: at,
        lastPublishedVersion: action === 'publish' ? t.currentVersion : t.lastPublishedVersion,
        submittedBy: action === 'submit' ? demoUser.id : action === 'return' ? null : t.submittedBy,
        approvedBy: action === 'approve' ? demoUser.id : action === 'return' ? null : t.approvedBy,
        publishedBy: action === 'publish' ? demoUser.id : t.publishedBy,
        reviewComment: action === 'return' ? comment ?? null : t.reviewComment,
        versions: t.versions.map((v) => (v.number === t.currentVersion ? { ...v, status, updatedAt: at } : v)),
      };
    });
  },
};

/* ======================= Document templates ======================= */

function patchDocument(id: string, fn: (t: DocumentTemplate) => DocumentTemplate) {
  set((s) => ({ ...s, documents: s.documents.map((t) => (t.id === id ? fn(t) : t)) }));
}

function setCurrentState(t: DocumentTemplate, state: VersionState, patch: Partial<DocumentVersion> = {}): DocumentTemplate {
  return {
    ...t,
    currentVersionState: state,
    optLock: t.optLock + 1,
    updatedAt: now(),
    versions: t.versions.map((v) => (v.number === t.currentVersion ? { ...v, state, ...patch } : v)),
  };
}

export const currentVersionOf = (t: DocumentTemplate) => t.versions.find((v) => v.number === t.currentVersion)!;
export const currentBody = (t: DocumentTemplate): LocalizedTexts => currentVersionOf(t).body;

const localesOf = (body: LocalizedTexts) => LANGS.filter((l) => body[l]?.trim());

export interface AssignmentInput {
  purpose: Purpose | null;
  scope: Scope | null;
  serviceId: string | null;
  resultType: string | null;
  contractRef: string | null;
}

function assignmentKey(a: AssignmentInput, agency: string | null) {
  if (!a.purpose || !a.scope) return null;
  return a.scope === 'SERVICE' ? `SERVICE:${a.serviceId}:${a.purpose}` : `${a.scope}:${agency ?? 'platform'}:${a.purpose}`;
}

export const documentActions = {
  create(input: { code: string; shared: boolean; nameTg: string; nameRu: string; nameEn: string | null; body: LocalizedTexts } & AssignmentInput): string {
    const id = uuid();
    const at = now();
    const agencyCode = input.shared ? null : demoUser.agencyCode;
    const template: DocumentTemplate = {
      id,
      code: input.code,
      nameTg: input.nameTg,
      nameRu: input.nameRu,
      nameEn: input.nameEn,
      shared: input.shared,
      agencyCode,
      purpose: input.purpose,
      scope: input.scope,
      serviceId: input.serviceId,
      resultType: input.resultType,
      contractRef: input.contractRef,
      assignmentKey: assignmentKey(input, agencyCode),
      status: 'DRAFT',
      currentVersion: 1,
      currentVersionState: 'DRAFT',
      lastPublishedVersion: null,
      optLock: 0,
      createdAt: at,
      updatedAt: at,
      historicalRenderAllowed: false,
      versions: [{
        number: 1, state: 'DRAFT', author: demoUser.id, submittedBy: null, approvedBy: null, createdAt: at,
        publishedAt: null, locales: localesOf(input.body), reworkComment: null, source: null, body: input.body,
      }],
    };
    set((s) => ({ ...s, documents: [template, ...s.documents] }));
    return id;
  },

  /** Edit dialog: names, assignment and (for legacy HTML) markup. Published markup edits open a new draft. */
  update(id: string, patch: Partial<Pick<DocumentTemplate, 'nameTg' | 'nameRu' | 'nameEn'>> & Partial<AssignmentInput> & { body?: Partial<LocalizedTexts> }) {
    patchDocument(id, (t) => {
      const { body, ...meta } = patch;
      let next: DocumentTemplate = { ...t, ...meta, optLock: t.optLock + 1, updatedAt: now() };
      if ('purpose' in patch || 'scope' in patch || 'serviceId' in patch) next.assignmentKey = assignmentKey(next, next.agencyCode);
      if (body) {
        const current = currentVersionOf(t);
        const merged = { ...current.body, ...body };
        if (t.currentVersionState === 'PUBLISHED') {
          const number = t.currentVersion + 1;
          next = {
            ...next, currentVersion: number, currentVersionState: 'DRAFT',
            versions: [...t.versions, {
              number, state: 'DRAFT', author: demoUser.id, submittedBy: null, approvedBy: null, createdAt: now(),
              publishedAt: null, locales: localesOf(merged), reworkComment: null, source: current.source, body: merged,
            }],
          };
        } else {
          next.versions = t.versions.map((v) => (v.number === t.currentVersion ? { ...v, body: merged, locales: localesOf(merged) } : v));
        }
      }
      return next;
    });
  },

  submitReview: (id: string) => patchDocument(id, (t) => setCurrentState(t, 'IN_REVIEW', { submittedBy: demoUser.id, reworkComment: null })),
  approve: (id: string) => patchDocument(id, (t) => setCurrentState(t, 'APPROVED', { approvedBy: demoUser.id })),
  publish: (id: string) =>
    patchDocument(id, (t) => ({
      ...setCurrentState(t, 'PUBLISHED', { publishedAt: now() }),
      status: 'PUBLISHED',
      lastPublishedVersion: t.currentVersion,
    })),
  returnForRework: (id: string, comment: string) =>
    patchDocument(id, (t) => setCurrentState(t, 'DRAFT', { approvedBy: null, reworkComment: comment })),
  retire: (id: string) =>
    patchDocument(id, (t) => ({ ...t, status: 'ARCHIVED', assignmentKey: null, historicalRenderAllowed: true, optLock: t.optLock + 1, updatedAt: now() })),

  /** Builder save: stores the structured source and its compiled markup on that (draft) version. */
  saveSource(id: string, versionNumber: number, source: BuilderSource) {
    patchDocument(id, (t) => {
      const body = compileAll(source);
      return {
        ...t,
        optLock: t.optLock + 1,
        updatedAt: now(),
        versions: t.versions.map((v) => (v.number === versionNumber ? { ...v, source, body, locales: localesOf(body) } : v)),
      };
    });
  },

  /** «Удалить черновик бланка»: drops the current structured draft; the previous version becomes current again. */
  discardDraft(id: string, versionNumber: number) {
    patchDocument(id, (t) => {
      const versions = t.versions.filter((v) => v.number !== versionNumber);
      const prev = versions[versions.length - 1]!;
      return { ...t, versions, currentVersion: prev.number, currentVersionState: prev.state, optLock: t.optLock + 1, updatedAt: now() };
    });
  },

  /** «Создать пустой бланк» / «Создать новую редакцию из этой версии». Returns the new version number. */
  createDraft(id: string, baseVersion: number, mode: 'CREATE_EMPTY' | 'CLONE_STRUCTURED'): number {
    let created = 0;
    patchDocument(id, (t) => {
      const base = t.versions.find((v) => v.number === baseVersion)!;
      const number = Math.max(...t.versions.map((v) => v.number)) + 1;
      created = number;
      const source: BuilderSource = mode === 'CLONE_STRUCTURED' && base.source
        ? structuredClone(base.source)
        : { schemaVersion: 1, page: { size: 'A4', orientation: 'PORTRAIT', marginsMm: { top: 20, right: 15, bottom: 20, left: 15 } }, locales: { ru: { body: [] } } };
      const body = compileAll(source);
      return {
        ...t,
        currentVersion: number,
        currentVersionState: 'DRAFT',
        optLock: t.optLock + 1,
        updatedAt: now(),
        versions: [...t.versions, {
          number, state: 'DRAFT', author: demoUser.id, submittedBy: null, approvedBy: null, createdAt: now(),
          publishedAt: null, locales: localesOf(body), reworkComment: null, source, body,
        }],
      };
    });
    return created;
  },
};

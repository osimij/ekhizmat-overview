import { useCallback, useMemo, useState } from 'react';
import { createDefaultField } from '@/mocks/builder/fieldTypes';
import type {
  BuilderDraft, BuilderField, BuilderRecord, ConfirmationFieldId, FieldType, FormLifecycle, FormVersion, LocalizedText,
} from '@/mocks/builder/types';

export const MAX_COMPONENTS = 300;

type History = { past: BuilderDraft[]; present: BuilderDraft; future: BuilderDraft[]; lastKey: string | null };

/**
 * Local state of one builder session: the editable draft with undo/redo
 * ("Отменить правку" / "Повторить правку"), the saved baseline for the
 * unsaved-changes check, and the form lifecycle (draft → review → approved → published).
 */
export function useBuilder(record: BuilderRecord) {
  const [history, setHistory] = useState<History>({ past: [], present: record.draft, future: [], lastKey: null });
  const [baseline, setBaseline] = useState<BuilderDraft>(record.draft);
  const [lifecycle, setLifecycle] = useState<FormLifecycle>(record.lifecycle);
  const [savedForm, setSavedForm] = useState(record.savedForm);
  const [versions, setVersions] = useState<FormVersion[]>(record.versions);
  const [openFieldIds, setOpenFieldIds] = useState<Set<string>>(new Set());

  const draft = history.present;
  const readOnly = record.foreignAgency || lifecycle !== 'draft';
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(baseline), [draft, baseline]);

  /** Apply an edit. Consecutive edits with the same `coalesce` key (typing in one input) share one undo step. */
  const edit = useCallback((recipe: (d: BuilderDraft) => BuilderDraft, coalesce?: string) => {
    setHistory((h) => {
      const next = recipe(h.present);
      if (next === h.present) return h;
      const merge = coalesce !== undefined && coalesce === h.lastKey;
      return {
        past: merge ? h.past : [...h.past, h.present].slice(-100),
        present: next,
        future: [],
        lastKey: coalesce ?? null,
      };
    });
  }, []);

  const undo = useCallback(() => {
    setHistory((h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future], lastKey: null } : h));
  }, []);
  const redo = useCallback(() => {
    setHistory((h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), lastKey: null } : h));
  }, []);

  const updateField = useCallback((id: string, next: BuilderField, coalesce?: string) => {
    edit((d) => ({ ...d, fields: d.fields.map((x) => (x.id === id ? next : x)) }), coalesce ?? `field:${id}`);
  }, [edit]);

  const addField = useCallback((type: FieldType): BuilderField | null => {
    if (draft.fields.length >= MAX_COMPONENTS) return null;
    const field = createDefaultField(type, draft.fields.flatMap((x) => [x.id, x.key]));
    const step = draft.layout.display === 'wizard' ? draft.layout.steps[0]?.key : undefined;
    const withStep = step ? { ...field, step } : field;
    edit((d) => ({ ...d, fields: [...d.fields, withStep] }));
    setOpenFieldIds((s) => new Set(s).add(field.id));
    return withStep;
  }, [draft.fields, draft.layout, edit]);

  const deleteField = useCallback((id: string) => {
    edit((d) => {
      const { [id]: _removed, ...sources } = d.sources;
      return { ...d, fields: d.fields.filter((x) => x.id !== id), sources };
    });
  }, [edit]);

  const moveField = useCallback((id: string, dir: 'up' | 'down') => {
    edit((d) => {
      const i = d.fields.findIndex((x) => x.id === id);
      const j = dir === 'up' ? i - 1 : i + 1;
      if (i < 0 || j < 0 || j >= d.fields.length) return d;
      const fields = [...d.fields];
      [fields[i], fields[j]] = [fields[j], fields[i]];
      return { ...d, fields };
    });
  }, [edit]);

  const reorderField = useCallback((id: string, targetId: string, position: 'before' | 'after') => {
    edit((d) => {
      const moving = d.fields.find((x) => x.id === id);
      if (!moving || id === targetId) return d;
      const rest = d.fields.filter((x) => x.id !== id);
      const t = rest.findIndex((x) => x.id === targetId);
      rest.splice(position === 'before' ? t : t + 1, 0, moving);
      return { ...d, fields: rest };
    });
  }, [edit]);

  const toggleField = useCallback((id: string) => {
    setOpenFieldIds((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const setNames = useCallback((names: LocalizedText) => edit((d) => ({ ...d, names }), 'names'), [edit]);

  const setConfirmation = useCallback((id: ConfirmationFieldId, on: boolean) => {
    edit((d) => ({
      ...d,
      confirmationFields: on ? [...d.confirmationFields, id] : d.confirmationFields.filter((x) => x !== id),
    }));
  }, [edit]);

  /** Сохранить: the current draft becomes the baseline; the first save creates version 1. */
  const save = useCallback(() => {
    setBaseline(draft);
    setHistory((h) => ({ ...h, lastKey: null }));
    setVersions((v) => (v.length && v[0].status === 'draft' ? v : [{ version: (v[0]?.version ?? 0) + 1, status: 'draft', changedAt: nowLabel(), actor: 'Редактор Демо' }, ...v]));
    setSavedForm(true);
  }, [draft]);

  /** Replace the whole draft (JSON import) — becomes the new saved baseline, history cleared. */
  const replaceDraft = useCallback((next: BuilderDraft) => {
    setHistory({ past: [], present: next, future: [], lastKey: null });
    setBaseline(next);
    setSavedForm(true);
    setOpenFieldIds(new Set());
  }, []);

  /** Discard unsaved edits (back to baseline). */
  const discard = useCallback(() => {
    setHistory({ past: [], present: baseline, future: [], lastKey: null });
  }, [baseline]);

  const advanceLifecycle = useCallback((action: 'submit' | 'approve' | 'publish' | 'return' | 'reject') => {
    const statusFor: Record<typeof action, FormVersion['status']> = {
      submit: 'inReview', approve: 'approved', publish: 'published', return: 'draft', reject: 'draft',
    };
    const nextLifecycle: Record<typeof action, FormLifecycle> = {
      submit: 'review', approve: 'approved', publish: 'published', return: 'draft', reject: 'draft',
    };
    setLifecycle(nextLifecycle[action]);
    setVersions((v) => {
      const [head, ...rest] = v.length ? v : [{ version: 1, status: 'draft' as const, changedAt: nowLabel(), actor: 'Редактор Демо' }];
      return [{ ...head, status: statusFor[action], changedAt: nowLabel() }, ...rest];
    });
  }, []);

  return {
    draft, dirty, readOnly, lifecycle, savedForm, versions, openFieldIds,
    canUndo: history.past.length > 0, canRedo: history.future.length > 0,
    edit, undo, redo, updateField, addField, deleteField, moveField, reorderField, toggleField,
    setNames, setConfirmation, save, replaceDraft, discard, advanceLifecycle,
  };
}

export type BuilderApi = ReturnType<typeof useBuilder>;

function nowLabel() {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date());
}

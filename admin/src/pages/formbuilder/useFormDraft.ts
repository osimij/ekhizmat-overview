import { useCallback, useEffect, useRef, useState } from 'react';
import type { ConfirmationFieldId, FieldType, LocalizedText } from '@/mocks/builder/types';
import { type FbDraft, type FbField, type LibraryField, type StepConfig, type StepType, fromLibrary, newField, nextId, stepDefaults } from './model';

type History = { past: FbDraft[]; present: FbDraft; future: FbDraft[]; lastKey: string | null };
export type Where = { stepKey: string; index: number };
export type SaveState = 'saved' | 'saving';

/**
 * One builder session: the draft with undo/redo (typing in one input is one undo step)
 * and autosave (a short "Сохранение…" after each change, then "Сохранено").
 */
export function useFormDraft(initial: FbDraft) {
  const [h, setH] = useState<History>({ past: [], present: initial, future: [], lastKey: null });
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const timer = useRef<number | undefined>(undefined);
  const draft = h.present;

  const edit = useCallback((recipe: (d: FbDraft) => FbDraft, coalesce?: string) => {
    setH((cur) => {
      const next = recipe(cur.present);
      if (next === cur.present) return cur;
      const merge = coalesce !== undefined && coalesce === cur.lastKey;
      return { past: merge ? cur.past : [...cur.past, cur.present].slice(-100), present: next, future: [], lastKey: coalesce ?? null };
    });
  }, []);

  // Autosave indicator: any change to the draft shows "Сохранение…" for a moment.
  // Compared by reference, so StrictMode's double effect run doesn't flash it on load.
  const shown = useRef(initial);
  useEffect(() => {
    if (draft === shown.current) return;
    shown.current = draft;
    setSaveState('saving');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaveState('saved'), 700);
  }, [draft]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const undo = useCallback(() => setH((c) => (c.past.length
    ? { past: c.past.slice(0, -1), present: c.past[c.past.length - 1], future: [c.present, ...c.future], lastKey: null } : c)), []);
  const redo = useCallback(() => setH((c) => (c.future.length
    ? { past: [...c.past, c.present], present: c.future[0], future: c.future.slice(1), lastKey: null } : c)), []);

  const mapField = (d: FbDraft, id: string, fn: (f: FbField) => FbField): FbDraft => ({
    ...d, steps: d.steps.map((s) => ({ ...s, fields: s.fields.map((f) => (f.id === id ? fn(f) : f)) })),
  });

  const updateField = useCallback((id: string, patch: Partial<FbField>, coalesce?: string) => {
    edit((d) => mapField(d, id, (f) => ({ ...f, ...patch })), coalesce);
  }, [edit]);

  // New ids are made from the latest draft before the update: a state updater may run
  // later (batched), so an id assigned inside it can't be returned to the caller.
  const latest = useRef(draft);
  latest.current = draft;

  const insert = useCallback((where: Where, make: (d: FbDraft) => FbField): string => {
    const field = make(latest.current);
    edit((d) => ({
      ...d,
      steps: d.steps.map((s) => (s.key === where.stepKey
        ? { ...s, fields: [...s.fields.slice(0, where.index), field, ...s.fields.slice(where.index)] } : s)),
    }));
    return field.id;
  }, [edit]);

  const addField = useCallback((where: Where, type: FieldType) => insert(where, (d) => newField(d, type)), [insert]);
  const addFromLibrary = useCallback((where: Where, item: LibraryField) => insert(where, (d) => fromLibrary(d, item)), [insert]);

  const duplicateField = useCallback((id: string): string => {
    const newId = nextId(latest.current);
    edit((d) => ({
      ...d,
      steps: d.steps.map((s) => {
        const i = s.fields.findIndex((f) => f.id === id);
        if (i < 0) return s;
        const copy: FbField = { ...structuredClone(s.fields[i]), id: newId, key: `${s.fields[i].key}_copy` };
        return { ...s, fields: [...s.fields.slice(0, i + 1), copy, ...s.fields.slice(i + 1)] };
      }),
    }));
    return newId;
  }, [edit]);

  const deleteField = useCallback((id: string) => {
    edit((d) => ({
      ...d,
      steps: d.steps.map((s) => ({
        ...s,
        // Conditions that pointed at the deleted field are dropped with it.
        fields: s.fields.filter((f) => f.id !== id).map((f) => (f.showIf?.fieldId === id ? { ...f, showIf: undefined } : f)),
      })),
    }));
  }, [edit]);

  /** Move a field to a step and index (drag and drop, Alt+↑/↓). */
  const moveField = useCallback((id: string, to: Where) => {
    edit((d) => {
      const moving = d.steps.flatMap((s) => s.fields).find((f) => f.id === id);
      if (!moving) return d;
      const from = d.steps.find((s) => s.fields.some((f) => f.id === id))!;
      const fromIndex = from.fields.findIndex((f) => f.id === id);
      let index = to.index;
      if (from.key === to.stepKey && fromIndex < index) index -= 1;
      if (from.key === to.stepKey && fromIndex === index) return d;
      const steps = d.steps.map((s) => ({ ...s, fields: s.fields.filter((f) => f.id !== id) }));
      return {
        ...d,
        steps: steps.map((s) => (s.key === to.stepKey
          ? { ...s, fields: [...s.fields.slice(0, index), moving, ...s.fields.slice(index)] } : s)),
      };
    });
  }, [edit]);

  /** New step of a type, inserted at `at` (default: the end). */
  const addStep = useCallback((type: StepType = 'form', title?: LocalizedText, at?: number): string => {
    let n = latest.current.steps.length + 1;
    while (latest.current.steps.some((s) => s.key === `step-${n}`)) n += 1;
    const key = `step-${n}`;
    const def = structuredClone(stepDefaults[type]);
    edit((d) => {
      const steps = [...d.steps];
      steps.splice(at ?? steps.length, 0, { key, type, title: title ?? def.title, fields: [], config: def.config });
      return { ...d, steps };
    });
    return key;
  }, [edit]);

  /** Drag a step in the steps bar to a new position (index in the list before the move). */
  const reorderStep = useCallback((key: string, to: number) => {
    edit((d) => {
      const from = d.steps.findIndex((s) => s.key === key);
      const index = from < to ? to - 1 : to;
      if (from < 0 || index === from) return d;
      const steps = d.steps.filter((s) => s.key !== key);
      steps.splice(index, 0, d.steps[from]);
      return { ...d, steps };
    });
  }, [edit]);

  /** Change the type; the new type starts from its default settings. */
  const setStepType = useCallback((key: string, type: StepType) => {
    edit((d) => ({
      ...d,
      steps: d.steps.map((s) => (s.key === key && s.type !== type ? { ...s, type, config: structuredClone(stepDefaults[type].config) } : s)),
    }));
  }, [edit]);

  const setStepConfig = useCallback((key: string, patch: Partial<StepConfig>, coalesce?: string) => {
    edit((d) => ({ ...d, steps: d.steps.map((s) => (s.key === key ? { ...s, config: { ...s.config, ...patch } } : s)) }), coalesce);
  }, [edit]);

  const renameStep = useCallback((key: string, title: LocalizedText) => {
    edit((d) => ({ ...d, steps: d.steps.map((s) => (s.key === key ? { ...s, title } : s)) }), `step:${key}`);
  }, [edit]);

  /** Deleting a step keeps its fields: they move to the step above (or below for the first). */
  const deleteStep = useCallback((key: string) => {
    edit((d) => {
      if (d.steps.length < 2) return d;
      const i = d.steps.findIndex((s) => s.key === key);
      const target = d.steps[i === 0 ? 1 : i - 1];
      const moved = d.steps[i].fields;
      return {
        ...d,
        steps: d.steps.filter((s) => s.key !== key).map((s) => (s.key === target.key
          ? { ...s, fields: i === 0 ? [...moved, ...s.fields] : [...s.fields, ...moved] } : s)),
      };
    });
  }, [edit]);

  const moveStep = useCallback((key: string, dir: -1 | 1) => {
    edit((d) => {
      const i = d.steps.findIndex((s) => s.key === key);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= d.steps.length) return d;
      const steps = [...d.steps];
      [steps[i], steps[j]] = [steps[j], steps[i]];
      return { ...d, steps };
    });
  }, [edit]);

  const setNames = useCallback((names: LocalizedText) => edit((d) => ({ ...d, names }), 'names'), [edit]);
  const setPrefill = useCallback((id: ConfirmationFieldId, on: boolean) => {
    edit((d) => ({ ...d, prefill: on ? [...d.prefill, id] : d.prefill.filter((x) => x !== id) }));
  }, [edit]);
  const replace = useCallback((next: FbDraft) => edit(() => next), [edit]);

  return {
    draft, saveState, canUndo: h.past.length > 0, canRedo: h.future.length > 0,
    undo, redo, updateField, addField, addFromLibrary, duplicateField, deleteField, moveField,
    addStep, reorderStep, setStepType, setStepConfig, renameStep, deleteStep, moveStep, setNames, setPrefill, replace,
  };
}

export type FormDraftApi = ReturnType<typeof useFormDraft>;

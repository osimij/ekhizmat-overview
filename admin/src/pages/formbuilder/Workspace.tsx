/**
 * The form builder's editing area — palette, the citizen's step as the canvas, settings on the
 * right — shared by the form builder (/forms/builder) and the service builder's «Заявление» tab
 * (/services/builder). The page owns the header, the draft and the selection; this owns drag and
 * drop, keyboard shortcuts and the add-field / add-step dialogs.
 */
import { useCallback, useEffect, useState } from 'react';
import { Icon } from '@/components';
import { cn } from '@/lib/cn';
import type { Locale } from '@/mocks/builder/types';
import { AddFieldDialog } from './AddFieldDialog';
import { AddStepDialog } from './AddStepDialog';
import { Canvas, PreviewForm, type Dnd, type DragItem, type Sel } from './Canvas';
import { Inspector } from './Inspector';
import { type FbDraft, type LibraryField, fallback, stepDefaults, stepTypeOf, tx } from './model';
import { Palette } from './Palette';
import { Kbd, type ToastState } from './parts';
import { getReadyField } from './readyFields';
import { StepsBar } from './StepsBar';
import type { FormDraftApi, Where } from './useFormDraft';

/** Selection and the step on the canvas. Lives in the page so the header can point at a field. */
export function useSelection(draft: FbDraft) {
  const [sel, setSel] = useState<Sel>(null);
  const [activeKey, setActiveKey] = useState(draft.steps[0]?.key ?? '');

  /** Select and bring into view (from the outline, the translations list, after adding). */
  const select = useCallback((s: Sel, scroll = true) => {
    setSel(s);
    if (s?.kind === 'step') setActiveKey(s.key);
    if (s?.kind === 'field') {
      const owner = draft.steps.find((x) => x.fields.some((f) => f.id === s.id));
      if (owner) setActiveKey(owner.key);
    }
    if (!scroll || !s) return;
    const id = s.kind === 'field' ? `fb-field-${s.id}` : s.kind === 'step' ? `fb-step-${s.key}` : null;
    requestAnimationFrame(() => {
      const el = id && document.getElementById(id);
      if (el) el.scrollIntoView({ block: s.kind === 'field' ? 'center' : 'start', behavior: 'smooth' });
    });
  }, [draft.steps]);

  return { sel, setSel, select, activeKey, setActiveKey };
}
export type Selection = ReturnType<typeof useSelection>;

export function Workspace({
  api, lang, setLang, selection, readOnly, readOnlyNote, preview, onToast, leftInset,
}: {
  api: FormDraftApi;
  lang: Locale;
  setLang: (l: Locale) => void;
  selection: Selection;
  readOnly: boolean;
  /** Why the form can't be edited, shown over the canvas. Read-only without a note = pure viewing. */
  readOnlyNote?: string;
  preview: boolean;
  /** Room on the left for a rail the host page floats over the workspace (service sections). */
  leftInset?: boolean;
  onToast: (t: ToastState) => void;
}) {
  const { draft } = api;
  const { sel, setSel, select, activeKey, setActiveKey } = selection;
  const [adding, setAdding] = useState<Where | null>(null);
  const [addingStep, setAddingStep] = useState(false);

  // The step on the canvas. Falls back to the first if it was deleted.
  const step = draft.steps.find((x) => x.key === activeKey) ?? draft.steps[0];

  /** Where a clicked palette item goes: after the selected field of this step, else at the end. */
  const insertPoint = (): Where => {
    const i = sel?.kind === 'field' ? step.fields.findIndex((f) => f.id === sel.id) : -1;
    return { stepKey: step.key, index: i >= 0 ? i + 1 : step.fields.length };
  };

  /** After adding a field: select it and put the caret in its label, text selected. */
  const focusNew = useCallback((id: string) => {
    setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`#fb-field-${id} [role=textbox]`);
      document.getElementById(`fb-field-${id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (!el) return;
      el.focus();
      const range = document.createRange();
      range.selectNodeContents(el);
      const s = window.getSelection();
      s?.removeAllRanges();
      s?.addRange(range);
    }, 30);
  }, []);

  const stepName = (key: string) => {
    const to = draft.steps.find((x) => x.key === key);
    return to ? tx(to.title, lang) || fallback(to.title) : '';
  };

  const added = (id: string, where: Where) => {
    if (where.stepKey !== step.key) {
      onToast({ message: `Поле добавлено в шаг «${stepName(where.stepKey)}»` });
      return;
    }
    select({ kind: 'field', id }, false);
    focusNew(id);
  };
  const addType = (where: Where, type: Parameters<typeof api.addField>[1]) => added(api.addField(where, type), where);
  const addReady = (where: Where, item: LibraryField) => added(api.addFromLibrary(where, item), where);

  // Drag and drop: fields on the canvas, palette items, and fields onto another step.
  const [drag, setDrag] = useState<DragItem | null>(null);
  const [dropAt, setDropAt] = useState<Where | null>(null);
  const dnd: Dnd = {
    drag, dropAt,
    start: (item) => { setDrag(item); setAdding(null); },
    over: (at) => setDropAt((cur) => (cur?.stepKey === at?.stepKey && cur?.index === at?.index ? cur : at)),
    drop: () => {
      if (drag && dropAt) {
        if (drag.kind === 'field') {
          api.moveField(drag.id, dropAt);
          if (dropAt.stepKey !== step.key) {
            // The field left this step: don't keep its settings open on the right.
            if (sel?.kind === 'field' && sel.id === drag.id) setSel(null);
            onToast({ message: `Поле перенесено в шаг «${stepName(dropAt.stepKey)}»`, action: { label: 'Отменить', run: api.undo } });
          }
        } else if (drag.kind === 'type') addType(dropAt, drag.type);
        else { const item = getReadyField(drag.id); if (item) addReady(dropAt, item); }
      }
      setDrag(null);
      setDropAt(null);
    },
    end: () => { setDrag(null); setDropAt(null); },
  };

  const deleteField = useCallback((id: string) => {
    const f = draft.steps.flatMap((s) => s.fields).find((x) => x.id === id);
    api.deleteField(id);
    setSel(null);
    const label = f ? (tx(f.label, lang) || fallback(f.label)) : '';
    onToast({ message: label ? `Поле «${label.length > 32 ? `${label.slice(0, 32)}…` : label}» удалено` : 'Поле удалено', action: { label: 'Отменить', run: api.undo } });
  }, [api, draft.steps, lang, onToast, setSel]);

  // Keyboard: ⌘Z / ⇧⌘Z, Delete on the selected field, Esc to deselect, ⌥↑/↓ to move.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = !!t.closest('input, textarea, select, [contenteditable]:not([contenteditable=false])');
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !typing) {
        if (readOnly) return;
        e.preventDefault();
        if (e.shiftKey) api.redo(); else api.undo();
        return;
      }
      if (e.key === 'Escape' && !typing) { setSel(null); setAdding(null); }
      if (typing || readOnly || preview) return;
      if (sel?.kind !== 'field') return;
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteField(sel.id); }
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        const owner = draft.steps.find((s) => s.fields.some((f) => f.id === sel.id))!;
        const i = owner.fields.findIndex((f) => f.id === sel.id);
        const to = e.key === 'ArrowUp' ? i - 1 : i + 2;
        if (to >= 0 && to <= owner.fields.length) api.moveField(sel.id, { stepKey: owner.key, index: to });
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [api, deleteField, draft.steps, preview, readOnly, sel, setSel]);

  if (preview) {
    return (
      <main className="min-h-0 flex-1 overflow-y-auto px-6 pt-4">
        <p className="mx-auto max-w-[640px] pb-3 pt-1 text-12 text-ink-3">Так форму увидит гражданин. Условные поля появляются по ответам.</p>
        <PreviewForm draft={draft} lang={lang} />
      </main>
    );
  }

  return (
    <>
      {/* Side columns share the leftover width equally, so the form sits on the page's centre
          line whether or not the palette is shown. They only go unequal when the screen is too
          narrow to fit both panels at full width. */}
      {/* Read-only with the section tiles on the left: keep 128px free for them (tiles end at 136px,
          the canvas adds 24px of padding), so they never slide under the form card. */}
      <div data-form-workspace="" className={readOnly
        ? cn('grid min-h-0 flex-1 pt-4', leftInset ? 'grid-cols-[minmax(128px,1fr)_minmax(0,768px)_minmax(312px,1fr)]' : 'grid-cols-[minmax(0,1fr)_minmax(0,768px)_minmax(312px,1fr)]')
        : leftInset
          ? 'grid min-h-0 flex-1 grid-cols-[minmax(408px,1fr)_minmax(0,768px)_minmax(312px,1fr)] pt-4'
          : 'grid min-h-0 flex-1 grid-cols-[minmax(272px,1fr)_minmax(0,768px)_minmax(312px,1fr)] pt-4'}
      >
        {readOnly ? <div aria-hidden /> : (
          <aside className={leftInset ? 'flex min-h-0 flex-col pb-3 pl-[148px]' : 'flex min-h-0 flex-col pb-3 pl-3'}>
            <div className="flex min-h-0 w-[260px] flex-1 flex-col">
            <Palette
              lang={lang}
              dnd={dnd}
              disabled={step.type !== 'form' ? `«${stepTypeOf(step.type).label}» — шаг без полей. Откройте шаг типа «Форма», чтобы добавить поля.` : undefined}
              onPickType={(type) => addType(insertPoint(), type)}
              onPickReady={(item) => addReady(insertPoint(), item)}
            />
            </div>
          </aside>
        )}

        <div className="flex min-h-0 flex-col">
          {/* Steps sit above the form, same width as it, outside the scroll: the form scrolls
              in its own area instead of sliding under the bar. */}
          <div className="shrink-0 px-6">
            <div className="mx-auto max-w-[720px]">
              <StepsBar
                draft={draft}
                api={api}
                lang={lang}
                active={step.key}
                onOpen={(key) => { setActiveKey(key); setSel({ kind: 'step', key }); document.getElementById('fb-canvas')?.scrollTo({ top: 0 }); }}
                onAdd={() => setAddingStep(true)}
                readOnly={readOnly}
                dnd={dnd}
              />
            </div>
          </div>
        <main
          id="fb-canvas"
          // A short fade at the top edge, so scrolled-away content dissolves instead of being cut.
          className="fade-top min-h-0 flex-1 overflow-y-auto px-6 pt-2"
          onClick={() => setSel(null)}
        >
          {readOnlyNote && (
            <div className="mx-auto mb-4 flex max-w-[720px] items-center gap-3 rounded-18 bg-panel px-4 py-3 text-13 text-ink-2 shadow-card">
              <Icon name="lock" size={16} className="shrink-0 text-ink-3" />
              <span className="flex-1">{readOnlyNote}</span>
            </div>
          )}
          <Canvas
            draft={draft}
            step={step}
            api={api}
            lang={lang}
            sel={sel}
            setSel={(s) => select(s, false)}
            readOnly={readOnly}
            onAdd={() => setAdding(insertPoint())}
            onDelete={deleteField}
            dnd={dnd}
          />
        </main>
        </div>

        <aside className="min-h-0 overflow-y-auto pb-8 pr-3">
          <div className="ml-auto w-[300px] max-w-full">
          <Inspector
            draft={draft}
            api={api}
            lang={lang}
            setLang={setLang}
            sel={sel}
            setSel={(s) => select(s)}
            readOnly={readOnly}
            onDelete={deleteField}
            onToast={(message) => onToast({ message })}
          />
          {!readOnly && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1 pt-3 text-12 text-ink-3">
              <span className="flex items-center gap-1"><Kbd>⌘Z</Kbd> отменить</span>
              <span className="flex items-center gap-1"><Kbd>⌥↑</Kbd><Kbd>⌥↓</Kbd> переместить</span>
              <span className="flex items-center gap-1"><Kbd>Del</Kbd> удалить</span>
            </p>
          )}
          </div>
        </aside>
      </div>

      <AddFieldDialog
        open={!!adding}
        stepName={adding ? stepName(adding.stepKey) || undefined : undefined}
        onClose={() => setAdding(null)}
        onPickType={(type) => { if (!adding) return; setAdding(null); addType(adding, type); }}
        onPickLibrary={(item) => { if (!adding) return; setAdding(null); addReady(adding, item); }}
      />
      <AddStepDialog
        open={addingStep}
        lang={lang}
        onClose={() => setAddingStep(false)}
        onAdd={(type, title) => {
          const def = stepDefaults[type].title;
          // Default name kept → all three languages; a typed name → only this language.
          const name = title === def[lang] ? def : { tj: '', ru: '', en: '', [lang]: title };
          const at = draft.steps.findIndex((x) => x.key === step.key) + 1;
          const key = api.addStep(type, name, at);
          setAddingStep(false);
          setActiveKey(key);
          setSel({ kind: 'step', key });
        }}
      />
    </>
  );
}

// Figma 128:252 (collapsed) · Figma 137:249 (editing — "Правило DMN — редактирование метаданных")
import { useId, useState } from 'react';
import { Button, Field, Input, Textarea } from '@/components';
import type { Definition } from '@/mocks/bpmn/types';
import type { Copy } from '../model/copy';
import { updateMetadata } from '../model/store';
import { Feedback, SubSection } from './Section';

export function MetadataEditor({ definition, copy }: { definition: Definition; copy: Copy }) {
  const t = copy.detail.metadata;
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(definition.title);
  const [description, setDescription] = useState(definition.description ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const titleId = useId();
  const descriptionId = useId();

  function open() {
    setTitle(definition.title);
    setDescription(definition.description ?? '');
    setError(null);
    setSaved(false);
    setEditing(true);
  }

  function save() {
    if (!title.trim()) {
      setError(t.titleRequired);
      return;
    }
    updateMetadata(definition.kind, definition.definitionKey, { title: title.trim(), description: description.trim() });
    setEditing(false);
    setSaved(true);
  }

  return (
    <SubSection
      title={t.title}
      description={t.description}
      aside={!editing && <Button size="sm" variant="secondary" onClick={open}>{t.edit}</Button>}
    >
      {editing && (
        <div className="grid grid-cols-[2fr_3fr] gap-4 pt-4">
          <Field
            htmlFor={titleId}
            error={error}
            label={<>{t.titleLabel} <span aria-hidden="true" className="text-red-ink">*</span></>}
          >
            <Input
              id={titleId}
              autoFocus
              maxLength={256}
              aria-invalid={error ? true : undefined}
              value={title}
              onChange={(e) => { setTitle(e.target.value); setError(null); }}
            />
          </Field>
          <Field htmlFor={descriptionId} label={t.descriptionLabel}>
            <Textarea id={descriptionId} className="min-h-[104px]!" value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <div className="col-span-2 flex justify-end gap-2">
            <Button size="sm" variant="secondary" onClick={() => { setEditing(false); setError(null); }}>{t.cancel}</Button>
            <Button size="sm" disabled={!title.trim()} onClick={save}>{t.save}</Button>
          </div>
        </div>
      )}
      {saved && !editing && <Feedback tone="success">{t.saved}</Feedback>}
    </SubSection>
  );
}

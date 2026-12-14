import { useId, type ChangeEvent } from 'react';
import { Icon } from '@/components';

/**
 * Dashed "Выбрать BPMN-файл" trigger (Figma 127:191): hidden file input + label.
 * Reads the file as text and hands it back. Promotion candidate (any upload field).
 */
export function FileDrop({
  accept, title, caption, disabled, onText, onError, describedBy,
}: {
  accept: string;
  title: string;
  caption: string;
  disabled?: boolean;
  onText: (text: string, fileName: string) => void;
  onError: () => void;
  describedBy?: string;
}) {
  const id = useId();

  async function handle(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      onText(await file.text(), file.name);
    } catch {
      onError();
    }
  }

  return (
    <div>
      <input id={id} type="file" accept={accept} disabled={disabled} className="peer sr-only" aria-describedby={describedBy} onChange={(e) => void handle(e)} />
      <label
        htmlFor={id}
        className="flex cursor-pointer items-center gap-3 rounded-14 border-[1.5px] border-dashed border-control-line bg-field-on-panel px-4 py-3 transition-colors hover:border-blue peer-focus-visible:ring-2 peer-focus-visible:ring-focus"
      >
        <span aria-hidden="true" className="grid size-[42px] shrink-0 place-items-center rounded-10 bg-blue-tint text-blue-ink">
          <Icon name="upload" size={21} />
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <b className="text-14 font-medium text-ink">{title}</b>
          <small className="truncate text-12 text-ink-3">{caption}</small>
        </span>
      </label>
    </div>
  );
}

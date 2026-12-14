/** Figma 186:2 — Услуги — Форма версии услуги (ServiceVersionFormDialog.tsx) */
import { Modal } from '@/components';
import { formSnapshot } from '@/mocks/services/review';

export function ServiceVersionFormDialog({ version, onClose }: { version: number | null; onClose: () => void }) {
  return (
    <Modal
      open={version !== null}
      onClose={onClose}
      width={880}
      className="max-h-[calc(100vh-40px)] overflow-y-auto"
      title={`Форма услуги · версия ${version ?? ''}`}
      description="Снимок формы, сохранённый с этой версией услуги, в режиме только для чтения."
    >
      <ol className="overflow-hidden rounded-14 border border-line-in">
        {formSnapshot.map((f, i) => (
          <li key={i} className="border-t border-line-in px-4 py-3 first:border-t-0">
            <div className="flex items-start gap-4">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="grid size-[26px] shrink-0 place-items-center rounded-10 bg-blue-tint text-12 text-blue-ink">{i + 1}</span>
                <b className="min-w-0 text-14 font-medium text-ink">{f.label}</b>
              </div>
              <div className="flex shrink-0 items-center justify-end gap-2">
                <span className="flex min-h-6 items-center px-[9px] py-0.5 text-12 text-ink-3">{f.type}</span>
                {f.required && (
                  <span className="flex min-h-6 items-center px-[9px] py-0.5 text-12 text-red-ink">обязательно</span>
                )}
              </div>
            </div>
            {(f.options || f.source || f.hint) && (
              <div className="flex flex-col gap-3 pl-[38px] pt-3">
                {f.options && (
                  <div className="flex items-start gap-3">
                    <span className="pt-0.5 text-12 text-ink-3">Варианты</span>
                    <ul className="flex flex-wrap gap-1.5">
                      {f.options.map((o) => (
                        <li key={o} className="rounded-pill border border-line px-2.5 py-0.5 text-12 text-ink-2">{o}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {f.source && (
                  <div className="flex items-baseline gap-3">
                    <span className="text-12 text-ink-3">Источник</span>
                    <code className="font-mono text-11 text-ink">{f.source}</code>
                  </div>
                )}
                {f.hint && <p className="text-13 text-ink-3">{f.hint}</p>}
              </div>
            )}
          </li>
        ))}
      </ol>
    </Modal>
  );
}

// Figma 182:467 — Модалки / Шаблоны — Предпросмотр шаблона (Dialog)
import { useState, type FormEvent } from 'react';
import { Button, Modal, Select, Textarea } from '@/components';
import { PREVIEW_MAX_VALUE_LENGTH, PREVIEW_MAX_VALUES } from '@/mocks/templates/documentTemplates';
import { LANGS, type DocumentTemplate, type Lang } from '@/mocks/templates/types';
import { langLower } from '../lib/labels';
import { previewDocument, renderDocument } from '../lib/markup';
import { DocumentFrame } from './DocumentFrame';
import { FormField, Notice, Tokens } from './ui';

type Result = { version: number; lang: Lang; fallback: boolean; html: string; unresolved: string[] };

function validateSample(raw: string): { values: Record<string, string> } | { error: string } {
  let parsed: unknown;
  try { parsed = JSON.parse(raw.trim() || '{}'); } catch { return { error: 'Введите корректный JSON.' }; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { error: 'Корнем JSON должен быть объект.' };
  const entries = Object.entries(parsed as Record<string, unknown>);
  if (entries.some(([, v]) => typeof v !== 'string')) return { error: 'Каждое тестовое значение должно быть строкой.' };
  if (entries.length > PREVIEW_MAX_VALUES) return { error: `Тестовые данные не должны содержать более ${PREVIEW_MAX_VALUES} значений.` };
  if (entries.some(([, v]) => (v as string).length > PREVIEW_MAX_VALUE_LENGTH)) return { error: `Каждое тестовое значение не должно превышать ${PREVIEW_MAX_VALUE_LENGTH} символов.` };
  return { values: parsed as Record<string, string> };
}

export function PreviewTemplateDialog({ template, open, onClose, onEdit }: { template: DocumentTemplate; open: boolean; onClose: () => void; onEdit?: () => void }) {
  const [lang, setLang] = useState<Lang>('ru');
  const [versionNumber, setVersionNumber] = useState<number | null>(null);
  const [sample, setSample] = useState('{}');
  const [sampleError, setSampleError] = useState<string | null>(null);
  const [noMarkup, setNoMarkup] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const historical = [...template.versions].sort((a, b) => b.number - a.number).filter((v) => v.number !== template.currentVersion);
  const resetResult = () => { setResult(null); setNoMarkup(false); };

  function submit(e: FormEvent) {
    e.preventDefault();
    const checked = validateSample(sample);
    if ('error' in checked) { setSampleError(checked.error); return; }
    setSampleError(null);
    const version = template.versions.find((v) => v.number === (versionNumber ?? template.currentVersion))!;
    const actual: Lang | undefined = version.body[lang] ? lang : (['tg', 'ru', 'en'] as Lang[]).find((l) => version.body[l]);
    if (!actual) { setNoMarkup(true); setResult(null); return; }
    const rendered = renderDocument(version.body[actual]!, checked.values);
    setResult({ version: version.number, lang: actual, fallback: actual !== lang, html: rendered.html, unresolved: rendered.unresolved });
  }

  const help = `Необязательный JSON-объект: до ${PREVIEW_MAX_VALUES} строковых значений, каждое не длиннее ${PREVIEW_MAX_VALUE_LENGTH} символов.`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      width={1040}
      title="Предпросмотр документа"
      description="Отрисуйте любую редакцию с необязательными тестовыми данными. Предпросмотр не сохраняет документ и не изменяет шаблон."
      className="max-h-[calc(100vh-48px)] overflow-y-auto"
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Запрошенный язык">
            {(id) => (
              <Select id={id} value={lang} onChange={(e) => { setLang(e.target.value as Lang); resetResult(); }} className="[&>select]:font-medium">
                {LANGS.map((l) => <option key={l} value={l}>{langLower[l]}</option>)}
              </Select>
            )}
          </FormField>
          <FormField label="Редакция">
            {(id) => (
              <Select id={id} value={versionNumber ?? ''} onChange={(e) => { setVersionNumber(e.target.value ? Number(e.target.value) : null); resetResult(); }} className="[&>select]:font-medium">
                <option value="">Текущая редакция · v{template.currentVersion}</option>
                {historical.map((v) => <option key={v.number} value={v.number}>Версия {v.number}</option>)}
              </Select>
            )}
          </FormField>
        </div>
        <FormField label="Тестовые данные (JSON)" error={sampleError} hint={help}>
          {(id) => (
            <Textarea
              id={id}
              spellCheck={false}
              value={sample}
              onChange={(e) => { setSample(e.target.value); resetResult(); }}
              className="min-h-[96px] font-mono text-12 leading-5"
            />
          )}
        </FormField>

        {sampleError && <Notice tone="error">Исправьте тестовые данные перед запуском предпросмотра.</Notice>}
        {noMarkup && (
          <Notice tone="error" action={onEdit && <Button size="sm" variant="secondary" onClick={onEdit}>Изменить разметку</Button>}>
            В этой редакции нет разметки для предпросмотра. Откройте редактор и сначала добавьте разметку.
          </Notice>
        )}

        {result && (
          <section aria-labelledby="preview-result-title" className="flex flex-col gap-3 rounded-18 border border-line-in bg-bg p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="preview-result-title" className="text-14 font-medium text-ink">Результат предпросмотра</h3>
                <p className="text-13 text-ink-3">Версия {result.version} · {langLower[result.lang]}</p>
              </div>
              <span className="rounded-pill bg-field px-[11px] py-1 text-12 text-ink-2">Изолированный HTML</span>
            </div>
            {result.fallback && <Notice tone="warning">Перевод на {langLower[lang]} отсутствует. Backend вернул {langLower[result.lang]} вариант.</Notice>}
            <Notice tone={result.unresolved.length ? 'warning' : 'success'}>
              {result.unresolved.length
                ? `Незаполненных подстановок: ${result.unresolved.length}. Они подсвечены в документе.`
                : 'Все подстановки в этом предпросмотре заполнены.'}
            </Notice>
            {result.unresolved.length > 0 && <Tokens size="sm" values={result.unresolved} />}
            <DocumentFrame title={`Предпросмотр документа, версия ${result.version}, ${langLower[result.lang]}`} srcDoc={previewDocument(result.html)} />
          </section>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose}>Закрыть</Button>
          <Button type="submit">Запустить предпросмотр</Button>
        </div>
      </form>
    </Modal>
  );
}

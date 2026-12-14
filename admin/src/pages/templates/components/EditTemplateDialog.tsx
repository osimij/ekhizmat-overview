// Figma 183:467 — Модалки / Шаблоны — Изменить шаблон (Dialog)
import { useState, type FormEvent } from 'react';
import { Button, Input, Modal, Select } from '@/components';
import { MARKUP_MAX } from '@/mocks/templates/documentTemplates';
import { contextContracts, knownDocumentPlaceholders } from '@/mocks/templates/placeholders';
import { LANGS, scopesFor, type DocumentTemplate, type Lang, type LocalizedTexts, type Purpose, type Scope } from '@/mocks/templates/types';
import { langMarkup } from '../lib/labels';
import { currentVersionOf, documentActions, type AssignmentInput } from '../lib/store';
import { AssignmentFields, optionSelectClass } from './AssignmentFields';
import { MarkupEditor } from './MarkupEditor';
import { FormField, LanguageTabs, Notice } from './ui';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RESULT_TYPE = /^[A-Za-z0-9_-]{1,64}$/;

export function EditTemplateDialog({ template, open, onClose, onSaved }: { template: DocumentTemplate; open: boolean; onClose: () => void; onSaved: (message: string) => void }) {
  const version = currentVersionOf(template);
  const structured = Boolean(version.source);
  const markupLocked = template.currentVersionState === 'IN_REVIEW' || template.currentVersionState === 'APPROVED';
  const markupEditable = !structured && !markupLocked;

  const [names, setNames] = useState({ nameTg: template.nameTg, nameRu: template.nameRu, nameEn: template.nameEn ?? '' });
  const [purpose, setPurpose] = useState<Purpose | ''>(template.purpose ?? '');
  const [scope, setScope] = useState<Scope | ''>(template.scope ?? '');
  const [serviceId, setServiceId] = useState(template.serviceId ?? '');
  const [resultType, setResultType] = useState(template.resultType ?? '');
  const [contractRef, setContractRef] = useState(template.contractRef ?? '');
  const [body, setBody] = useState<Record<Lang, string>>({ tg: version.body.tg ?? '', ru: version.body.ru ?? '', en: version.body.en ?? '' });
  const [lang, setLang] = useState<Lang>('ru');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'warning'; text: string } | null>(null);

  const contracts = contextContracts.filter((c) => !resultType.trim() || c.resultType === resultType.trim().toUpperCase());

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!names.nameTg.trim()) next.nameTg = 'Это название обязательно.';
    if (!names.nameRu.trim()) next.nameRu = 'Это название обязательно.';
    (['nameTg', 'nameRu', 'nameEn'] as const).forEach((k) => { if (names[k].length > 512) next[k] = 'Название не должно превышать 512 символов.'; });
    if (purpose) {
      if (scope === 'SERVICE' && !UUID.test(serviceId.trim())) next.serviceId = serviceId.trim() ? 'Введите корректный UUID услуги.' : 'Идентификатор услуги и тип результата нужно заполнить или очистить вместе.';
      if (!RESULT_TYPE.test(resultType.trim())) next.resultType = resultType.trim() ? 'Используйте не более 64 букв, цифр, подчёркиваний или дефисов.' : 'Идентификатор услуги и тип результата нужно заполнить или очистить вместе.';
      if (!contractRef) next.contractRef = 'Заполните назначение, совместимую область и необходимый адрес услуги.';
    }
    setErrors(next);
    if (Object.keys(next).length) { setFeedback({ tone: 'error', text: 'Исправьте отмеченные поля перед сохранением.' }); return; }

    const patch: Parameters<typeof documentActions.update>[1] = {};
    if (names.nameTg.trim() !== template.nameTg) patch.nameTg = names.nameTg.trim();
    if (names.nameRu.trim() !== template.nameRu) patch.nameRu = names.nameRu.trim();
    if ((names.nameEn.trim() || null) !== template.nameEn) patch.nameEn = names.nameEn.trim() || null;
    const assignment: AssignmentInput = {
      purpose: purpose || null,
      scope: purpose ? scope || null : null,
      serviceId: purpose && scope === 'SERVICE' ? serviceId.trim() : null,
      resultType: purpose ? resultType.trim().toUpperCase() : null,
      contractRef: purpose ? contractRef : null,
    };
    if ((Object.keys(assignment) as (keyof AssignmentInput)[]).some((k) => assignment[k] !== template[k])) Object.assign(patch, assignment);
    if (markupEditable) {
      const changed: Partial<LocalizedTexts> = {};
      LANGS.forEach((l) => { if ((body[l] || null) !== version.body[l]) changed[l] = body[l] || null; });
      if (Object.keys(changed).length) patch.body = changed;
    }
    if (Object.keys(patch).length === 0) { setFeedback({ tone: 'warning', text: 'Нет изменений для сохранения.' }); return; }
    documentActions.update(template.id, patch);
    onSaved('Изменения шаблона документа сохранены.');
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      width={920}
      title="Изменить шаблон документа"
      description="Отправляются только изменённые поля. Пустой необязательный перевод удаляется явно."
      className="max-h-[calc(100vh-48px)] overflow-y-auto"
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <p className="flex items-center justify-between gap-4 rounded-14 bg-field px-4 py-3 text-13">
          <span className="text-ink-3">Неизменяемый код</span>
          <span className="font-mono text-ink-2">{template.code}</span>
        </p>

        <fieldset className="flex flex-col gap-3">
          <legend className="pb-3 text-14 font-medium text-ink">Локализованные названия</legend>
          <div className="grid grid-cols-3 gap-3">
            {([['nameTg', 'Название на таджикском *'], ['nameRu', 'Название на русском *'], ['nameEn', 'Название на английском']] as const).map(([key, label]) => (
              <FormField key={key} label={label} error={errors[key]}>
                {(id) => <Input id={id} maxLength={512} value={names[key]} onChange={(e) => setNames((n) => ({ ...n, [key]: e.target.value }))} className="font-medium" />}
              </FormField>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="text-14 font-medium text-ink">Привязка к услуге</legend>
          <p className="-mt-1 text-12 text-ink-3">Заполните назначение целиком. Выбор «Без назначения» удаляет всё назначение.</p>
          <AssignmentFields
            purpose={purpose}
            scope={scope}
            onChange={(field, value) => {
              if (field === 'purpose') {
                const scopes = scopesFor(value as Purpose | '');
                setPurpose(value as Purpose | '');
                setScope(scopes.length === 1 ? scopes[0]! : '');
              } else setScope(value as Scope);
            }}
          />
          {purpose && (
            <div className="grid grid-cols-3 gap-3">
              {scope === 'SERVICE' && (
                <FormField label="Идентификатор услуги" error={errors.serviceId}>
                  {(id) => <Input id={id} placeholder="UUID услуги" value={serviceId} onChange={(e) => setServiceId(e.target.value)} />}
                </FormField>
              )}
              <FormField label="Тип результата" error={errors.resultType}>
                {(id) => <Input id={id} placeholder="Например, PERMIT" value={resultType} onChange={(e) => setResultType(e.target.value)} />}
              </FormField>
              <FormField label="Контракт контекста документа" error={errors.contractRef} hint="Для назначенного шаблона обязателен совместимый контракт контекста. Варианты соответствуют типу результата.">
                {(id) => (
                  <Select id={id} value={contractRef} onChange={(e) => setContractRef(e.target.value)} className={optionSelectClass}>
                    <option value="">Выберите контракт контекста</option>
                    {contracts.map((c) => <option key={c.ref} value={c.ref}>{c.title} · {c.ref}</option>)}
                  </Select>
                )}
              </FormField>
            </div>
          )}
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="text-14 font-medium text-ink">Локализованная разметка</legend>
          <p className="-mt-1 text-12 text-ink-3">Очистка языка удаляет его перевод. Остальные языки не изменяются.</p>
          {template.currentVersionState === 'PUBLISHED' && markupEditable && (
            <Notice tone="warning">Изменение опубликованной разметки создаст новую черновую редакцию; опубликованная продолжит действовать.</Notice>
          )}
          {(structured || markupLocked) && (
            <Notice tone="warning">
              {structured
                ? 'Разметка управляется конструктором бланка. Здесь можно изменить метаданные шаблона.'
                : 'Разметку нельзя менять во время согласования или после одобрения. Сначала верните редакцию на доработку.'}
            </Notice>
          )}
          <div><LanguageTabs size="md" value={lang} onChange={setLang} label="Язык разметки" /></div>
          {markupEditable ? (
            <FormField label={`${langMarkup[lang]} разметка`} hint={`${body[lang].length} из ${MARKUP_MAX} символов`}>
              {(id) => (
                <MarkupEditor id={id} maxLength={MARKUP_MAX} value={body[lang]} suggestions={knownDocumentPlaceholders} onChange={(text) => setBody((b) => ({ ...b, [lang]: text }))} />
              )}
            </FormField>
          ) : (
            <div>
              <p className="pb-2 text-13 text-ink">{langMarkup[lang]} разметка</p>
              <pre className="min-h-[120px] whitespace-pre-wrap break-all font-mono text-12 leading-5 text-ink">{body[lang] || 'Для этого языка разметка не заполнена.'}</pre>
            </div>
          )}
        </fieldset>

        {feedback && <Notice tone={feedback.tone}>{feedback.text}</Notice>}

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>Отмена</Button>
          <Button type="submit">Сохранить изменения</Button>
        </div>
      </form>
    </Modal>
  );
}

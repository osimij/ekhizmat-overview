// Figma 181:1008 — Модалки / Шаблоны — Создать шаблон документа (Dialog)
import { useState, type FormEvent } from 'react';
import { Button, Input, Modal, Select } from '@/components';
import { MARKUP_MAX } from '@/mocks/templates/documentTemplates';
import { contextContracts, knownDocumentPlaceholders } from '@/mocks/templates/placeholders';
import { scopesFor, type Lang, type LocalizedTexts, type Purpose, type Scope } from '@/mocks/templates/types';
import { langMarkup } from '../lib/labels';
import { documentActions, useTemplatesState } from '../lib/store';
import { AssignmentFields, optionSelectClass } from './AssignmentFields';
import { MarkupEditor } from './MarkupEditor';
import { FormField, LanguageTabs, Notice } from './ui';

const CODE_PATTERN = /^[A-Za-z0-9_:.-]+$/;
const RESULT_TYPE_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Values = {
  code: string; nameTg: string; nameRu: string; nameEn: string;
  purpose: Purpose | ''; scope: Scope | ''; serviceId: string; resultType: string; contractRef: string;
  body: Record<Lang, string>;
};
const EMPTY: Values = {
  code: '', nameTg: '', nameRu: '', nameEn: '', purpose: '', scope: '', serviceId: '', resultType: '', contractRef: '',
  body: { tg: '', ru: '', en: '' },
};

export function CreateTemplateDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  return open ? <CreateForm onClose={onClose} onCreated={onCreated} /> : null;
}

function CreateForm({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const { documents } = useTemplatesState();
  const [values, setValues] = useState<Values>(EMPTY);
  const [lang, setLang] = useState<Lang>('ru');
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const [error, setError] = useState<string | null>(null);

  const update = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setError(null);
  };

  const contracts = contextContracts.filter((c) => !values.resultType.trim() || c.resultType === values.resultType.trim().toUpperCase());

  function submit(e: FormEvent) {
    e.preventDefault();
    const v = values;
    const next: typeof errors = {};
    if (!v.code.trim() || v.code.length > 128 || !CODE_PATTERN.test(v.code.trim())) next.code = 'Используйте до 128 букв, цифр, подчёркиваний, дефисов, двоеточий или точек.';
    if (!v.nameTg.trim() || v.nameTg.length > 512) next.nameTg = 'Введите название на таджикском длиной до 512 символов.';
    if (!v.nameRu.trim() || v.nameRu.length > 512) next.nameRu = 'Введите название на русском длиной до 512 символов.';
    if (v.nameEn.length > 512) next.nameEn = 'Название на английском не должно превышать 512 символов.';
    if (v.purpose) {
      if (!v.scope) next.scope = 'required';
      if (v.scope === 'SERVICE' && !UUID.test(v.serviceId.trim())) next.serviceId = 'Введите корректный UUID услуги и укажите вместе с ним тип результата.';
      if (!RESULT_TYPE_PATTERN.test(v.resultType.trim())) next.resultType = 'Используйте до 64 букв, цифр, подчёркиваний или дефисов и укажите вместе с ним услугу.';
      if (!v.contractRef) next.contractRef = 'Для назначенного шаблона обязателен совместимый контракт контекста. Варианты соответствуют типу результата.';
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    if (documents.some((d) => d.code === v.code.trim())) {
      setError('Код шаблона или привязка услуги и типа результата уже заняты.');
      return;
    }
    const body: LocalizedTexts = { tg: v.body.tg || null, ru: v.body.ru || null, en: v.body.en || null };
    const id = documentActions.create({
      code: v.code.trim(), shared: false, nameTg: v.nameTg.trim(), nameRu: v.nameRu.trim(), nameEn: v.nameEn.trim() || null, body,
      purpose: v.purpose || null, scope: v.scope || null,
      serviceId: v.scope === 'SERVICE' ? v.serviceId.trim() : null,
      resultType: v.purpose ? v.resultType.trim().toUpperCase() : null,
      contractRef: v.purpose ? v.contractRef : null,
    });
    onCreated(id);
  }

  return (
    <Modal
      open
      onClose={onClose}
      width={980}
      title="Создать шаблон результирующего документа"
      description="Создайте черновик шаблона. Обязательны только названия на таджикском и русском; привязку и разметку можно добавить позже."
      className="max-h-[calc(100vh-48px)] overflow-y-auto"
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-[minmax(0,0.6fr)_minmax(0,0.4fr)] gap-4">
          <FormField label="Код шаблона *" error={errors.code}>
            {(id) => <Input id={id} maxLength={128} placeholder="Например, tint-permit" value={values.code} onChange={(e) => update('code', e.target.value)} aria-invalid={Boolean(errors.code) || undefined} />}
          </FormField>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <FormField label="Название на таджикском *" error={errors.nameTg}>
            {(id) => <Input id={id} maxLength={512} placeholder="Введите название на таджикском" value={values.nameTg} onChange={(e) => update('nameTg', e.target.value)} />}
          </FormField>
          <FormField label="Название на русском *" error={errors.nameRu}>
            {(id) => <Input id={id} maxLength={512} placeholder="Введите название на русском" value={values.nameRu} onChange={(e) => update('nameRu', e.target.value)} />}
          </FormField>
          <FormField label="Название на английском" error={errors.nameEn}>
            {(id) => <Input id={id} maxLength={512} placeholder="Введите название на английском" value={values.nameEn} onChange={(e) => update('nameEn', e.target.value)} />}
          </FormField>
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="text-14 font-medium text-ink">Привязка к услуге</legend>
          <p className="-mt-1 text-12 text-ink-3">Заполните назначение целиком или оставьте шаблон без назначения.</p>
          <AssignmentFields
            purpose={values.purpose}
            scope={values.scope}
            invalid={Boolean(errors.scope)}
            onChange={(field, value) => {
              if (field === 'purpose') {
                const scopes = scopesFor(value as Purpose | '');
                setValues((v) => ({ ...v, purpose: value as Purpose | '', scope: scopes.length === 1 ? scopes[0]! : '' }));
              } else update('scope', value as Scope);
            }}
          />
          {values.purpose && (
            <div className="grid grid-cols-3 gap-3">
              {values.scope === 'SERVICE' && (
                <FormField label="Идентификатор услуги" error={errors.serviceId}>
                  {(id) => <Input id={id} placeholder="UUID услуги" value={values.serviceId} onChange={(e) => update('serviceId', e.target.value)} />}
                </FormField>
              )}
              <FormField label="Тип результата" error={errors.resultType}>
                {(id) => <Input id={id} maxLength={64} placeholder="Например, PERMIT" value={values.resultType} onChange={(e) => update('resultType', e.target.value)} />}
              </FormField>
              <FormField
                label="Контракт контекста документа"
                error={errors.contractRef}
                hint="Для назначенного шаблона обязателен совместимый контракт контекста. Варианты соответствуют типу результата."
              >
                {(id) => (
                  <Select id={id} value={values.contractRef} disabled={!values.resultType.trim()} onChange={(e) => update('contractRef', e.target.value)} className={optionSelectClass}>
                    <option value="">Выберите контракт контекста</option>
                    {contracts.map((c) => <option key={c.ref} value={c.ref}>{c.title} · {c.ref}</option>)}
                  </Select>
                )}
              </FormField>
            </div>
          )}
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="pb-3 text-14 font-medium text-ink">Локализованная разметка</legend>
          <div><LanguageTabs size="md" value={lang} onChange={setLang} label="Язык разметки" /></div>
          <FormField label={`${langMarkup[lang]} разметка`} hint={`${values.body[lang].length} из ${MARKUP_MAX} символов`}>
            {(id) => (
              <MarkupEditor
                id={id}
                maxLength={MARKUP_MAX}
                value={values.body[lang]}
                suggestions={knownDocumentPlaceholders}
                onChange={(text) => setValues((v) => ({ ...v, body: { ...v.body, [lang]: text } }))}
              />
            )}
          </FormField>
        </fieldset>

        {error && <Notice tone="error">{error}</Notice>}

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>Отмена</Button>
          <Button type="submit">Создать черновик</Button>
        </div>
      </form>
    </Modal>
  );
}

/**
 * Form builder (redesign) model. A form is a list of steps; one step = a single-page form,
 * so there is no separate "Вид формы" switch. Registry pre-fill is its own section above the steps.
 * Converts from / to the shared BuilderRecord mocks (src/mocks/builder).
 */
import type { IconName } from '@/components';
import { L, createDefaultField, empty } from '@/mocks/builder/fieldTypes';
import type {
  BuilderField, BuilderRecord, ConfirmationFieldId, FieldType, Locale, LocalizedText,
} from '@/mocks/builder/types';

export type ShowIf = { fieldId: string; value: string };
export type FbField = BuilderField & {
  /** Show the field only when another field has this value. */
  showIf?: ShowIf;
  /** Dictionary code for choice fields ('' or undefined = options typed by hand). */
  dictionary?: string;
  /** Just added, label still the default text in every language. */
  fresh?: boolean;
  /** Half: two fields share a row (Позиция: Половина / Полный). Default full. */
  width?: 'half';
};

/** What a step is (Тип действия): a page of fields, or a fixed screen with a few settings. */
export type StepType = 'form' | 'status' | 'payment' | 'specialization' | 'requirements' | 'confirmation';
/** Settings of non-form steps; each type uses its own subset. */
export type StepConfig = {
  /** status: message to the citizen · confirmation: consent text */
  message?: LocalizedText;
  /** status: review time in working days */
  days?: number;
  /** payment: amount in TJS */
  amount?: number;
  /** payment: назначение платежа */
  purpose?: LocalizedText;
  /** specialization: dictionary with the activity types */
  dictionary?: string;
  /** specialization: several can be chosen */
  multiple?: boolean;
  /** requirements: conditions the citizen confirms */
  items?: LocalizedText[];
};
export type FbStep = { key: string; type: StepType; title: LocalizedText; fields: FbField[]; config: StepConfig };
export type FbDraft = { names: LocalizedText; prefill: ConfirmationFieldId[]; steps: FbStep[] };

export const locales: { id: Locale; label: string; name: string }[] = [
  { id: 'tj', label: 'TJ', name: 'таджикский' },
  { id: 'ru', label: 'RU', name: 'русский' },
  { id: 'en', label: 'EN', name: 'английский' },
];

/** Text in a language, falling back to RU / TJ (the fallback is shown faint in the editor). */
export function tx(l: LocalizedText, loc: Locale) {
  return (l[loc] || '').trim();
}
export function fallback(l: LocalizedText) {
  return (l.ru || l.tj || l.en || '').trim();
}

/* ───────────── Field kinds shown in the add popover ───────────── */

export type Kind = { type: FieldType; icon: IconName; label: string; hint: string };
export type KindGroup = { id: string; label: string; kinds: Kind[] };

export const kindGroups: KindGroup[] = [
  {
    id: 'basic', label: 'Основные', kinds: [
      { type: 'text', icon: 'edit', label: 'Текст', hint: 'Одна строка' },
      { type: 'textarea', icon: 'doc', label: 'Длинный текст', hint: 'Несколько строк' },
      { type: 'number', icon: 'edit', label: 'Число', hint: 'С границами' },
      { type: 'date', icon: 'calendar', label: 'Дата', hint: 'Календарь' },
      { type: 'time', icon: 'clock', label: 'Время', hint: 'Без даты' },
      { type: 'phone', icon: 'call', label: 'Телефон', hint: 'С маской' },
      { type: 'email', icon: 'mail', label: 'Эл. почта', hint: 'Проверка формата' },
      { type: 'address', icon: 'pin', label: 'Адрес', hint: 'Из реестра адресов' },
    ],
  },
  {
    id: 'choice', label: 'Выбор', kinds: [
      { type: 'select', icon: 'chev-d', label: 'Список', hint: 'Один вариант' },
      { type: 'multi-select', icon: 'chev-d', label: 'Несколько из списка', hint: 'Выпадающий список' },
      { type: 'checkboxes', icon: 'check', label: 'Флажки', hint: 'Несколько вариантов' },
      { type: 'segment', icon: 'filter', label: 'Переключатель', hint: '2–4 варианта рядом' },
    ],
  },
  {
    id: 'docs', label: 'Документы и согласие', kinds: [
      { type: 'file', icon: 'upload', label: 'Загрузка файла', hint: 'PDF, JPG до 10 МБ' },
      { type: 'consent', icon: 'shield-check', label: 'Согласие', hint: 'Флажок подтверждения' },
    ],
  },
  {
    id: 'layout', label: 'Оформление', kinds: [
      { type: 'static-text', icon: 'info', label: 'Текстовый блок', hint: 'Пояснение без ввода' },
      { type: 'divider', icon: 'dots', label: 'Разделитель', hint: 'Отступ между блоками' },
      { type: 'repeat-group', icon: 'users', label: 'Повторяемая группа', hint: 'Несколько записей' },
      { type: 'input-table', icon: 'dash', label: 'Таблица ввода', hint: 'Строки и колонки' },
    ],
  },
];

const allKinds = kindGroups.flatMap((g) => g.kinds);
export function kindOf(type: FieldType): Kind {
  return allKinds.find((k) => k.type === type)
    ?? (type === 'source' ? { type, icon: 'shield', label: 'Данные реестра', hint: '' } : allKinds[0]);
}

/* ───────────── Step types ───────────── */

export const stepTypes: { type: StepType; icon: IconName; label: string; hint: string }[] = [
  { type: 'form', icon: 'doc', label: 'Форма', hint: 'Поля, которые заполняет гражданин' },
  { type: 'specialization', icon: 'cat-license', label: 'Специализация', hint: 'Выбор видов деятельности' },
  { type: 'requirements', icon: 'cat-accred', label: 'Требования', hint: 'Гражданин подтверждает условия' },
  { type: 'payment', icon: 'wallet', label: 'Оплата', hint: 'Счёт на пошлину с суммой' },
  { type: 'confirmation', icon: 'sign', label: 'Подтверждение', hint: 'Проверка ответов и согласие' },
  { type: 'status', icon: 'clock', label: 'Статус', hint: 'Сообщение о ходе рассмотрения' },
];
export const stepTypeOf = (t: StepType) => stepTypes.find((x) => x.type === t)!;

export const stepDefaults: Record<StepType, { title: LocalizedText; config: StepConfig }> = {
  form: { title: L('Маълумот', 'Сведения', 'Details'), config: {} },
  specialization: {
    title: L('Ихтисос', 'Специализация', 'Specialization'),
    config: { dictionary: 'activity-types', multiple: true },
  },
  requirements: {
    title: L('Талабот', 'Требования', 'Requirements'),
    config: {
      items: [
        L('Ман ба талаботи иҷозатнома мувофиқат мекунам.', 'Я соответствую лицензионным требованиям.', 'I meet the licence requirements.'),
        L('Маълумоти пешниҳодшуда дуруст аст.', 'Предоставленные сведения достоверны.', 'The information provided is accurate.'),
      ],
    },
  },
  payment: {
    title: L('Пардохт', 'Оплата', 'Payment'),
    config: { amount: 50, purpose: L('Боҷи давлатӣ', 'Государственная пошлина', 'State fee') },
  },
  confirmation: {
    title: L('Тасдиқ', 'Подтверждение', 'Confirmation'),
    config: { message: L('Тасдиқ мекунам, ки маълумот дуруст аст.', 'Подтверждаю, что все сведения верны.', 'I confirm that all the information is correct.') },
  },
  status: {
    title: L('Ҳолати ариза', 'Статус заявления', 'Application status'),
    config: {
      message: L('Аризаи шумо қабул шуд ва баррасӣ мешавад.', 'Ваше заявление принято и рассматривается.', 'Your application has been received and is under review.'),
      days: 10,
    },
  },
};

/** Fields that always take the full row (wide controls, blocks). */
export const fullOnlyTypes: FieldType[] = ['textarea', 'checkboxes', 'consent', 'static-text', 'divider', 'repeat-group', 'input-table', 'address'];

export const choiceTypes: FieldType[] = ['select', 'multi-select', 'checkboxes', 'segment', 'conditional-select'];
export const placeholderTypes: FieldType[] = ['text', 'textarea', 'number', 'email', 'phone', 'select', 'multi-select'];
/** Blocks with no input: no "required", no key, no placeholder. */
export const staticTypes: FieldType[] = ['static-text', 'divider'];

/** Ready-made fields (Готовые поля): saved once with all translations, reused across forms. */
export type LibraryField = { id: string; field: Omit<FbField, 'id'>; updatedAt: string };
const lib = (id: string, type: FieldType, label: LocalizedText, placeholder: LocalizedText, help: LocalizedText, required = true): LibraryField => ({
  id, updatedAt: '2026-11-02', field: { key: id, type, label, placeholder, help, required, options: [] },
});
export const seedLibrary: LibraryField[] = [
  lib('id_name', 'text', L('Ном', 'Имя', 'First name'), L('Масалан, Фарид', 'Например, Фарид', 'e.g. Farid'), L('Мувофиқи шиноснома.', 'Как в паспорте.', 'As shown in your passport.')),
  lib('id_surname', 'text', L('Насаб', 'Фамилия', 'Surname'), L('Масалан, Саидов', 'Например, Саидов', 'e.g. Saidov'), L('Мувофиқи шиноснома.', 'Как в паспорте.', 'As shown in your passport.')),
  lib('id_phone', 'phone', L('Рақами телефон', 'Номер телефона', 'Phone number'), L('+992 00 000 0000', '+992 00 000 0000', '+992 00 000 0000'), L('Барои тамос бо шумо.', 'Для связи с вами.', 'We will contact you on this number.')),
  lib('id_email', 'email', L('Почтаи электронӣ', 'Электронная почта', 'Email'), L('name@example.com', 'name@example.com', 'name@example.com'), L('Огоҳинома ба ин суроға меояд.', 'Сюда придёт уведомление о решении.', 'The decision notice is sent here.'), false),
  lib('id_address_fact', 'text', L('Суроғаи истиқомати воқеӣ', 'Адрес фактического проживания', 'Actual address'), L('Шаҳр, кӯча, хона', 'Город, улица, дом', 'City, street, house'), empty()),
  lib('id_workplace', 'text', L('Ҷои кор ва вазифа', 'Место работы и должность', 'Workplace and position'), empty(), empty(), false),
  lib('id_inn', 'number', L('РМА', 'ИНН', 'Tax ID'), L('9 рақам', '9 цифр', '9 digits'), empty()),
  lib('id_passport_scan', 'file', L('Нусхаи шиноснома', 'Скан паспорта', 'Passport scan'), empty(), L('PDF, JPG, PNG · то 10 МБ', 'PDF, JPG, PNG · до 10 МБ', 'PDF, JPG, PNG · up to 10 MB')),
  lib('id_consent_pd', 'consent', L('Ба коркарди маълумоти шахсӣ розӣ ҳастам.', 'Я даю согласие на обработку персональных данных.', 'I consent to the processing of my personal data.'), empty(), empty()),
];

/** Dictionaries a choice field can take its options from (НСИ). */
export const dictionaries = [
  { code: 'certificate-purposes', name: 'Цели справок' },
  { code: 'regions', name: 'Регионы' },
  { code: 'districts', name: 'Районы и города' },
  { code: 'agencies', name: 'Государственные ведомства' },
  { code: 'activity-types', name: 'Виды деятельности' },
];

/** A few entries per dictionary, for the citizen preview of a specialization step. */
export const dictionaryItems: Record<string, LocalizedText[]> = {
  'activity-types': [
    L('Аудити ташкилотҳои қарзӣ', 'Аудит кредитных организаций', 'Audit of credit institutions'),
    L('Аудити ташкилотҳои суғурта', 'Аудит страховых организаций', 'Audit of insurers'),
    L('Аудити умумӣ', 'Общий аудит', 'General audit'),
    L('Машваратҳои андозӣ', 'Налоговое консультирование', 'Tax advisory'),
  ],
  regions: [L('Душанбе'), L('Вилояти Суғд', 'Согдийская область', 'Sughd'), L('Вилояти Хатлон', 'Хатлонская область', 'Khatlon'), L('ВМКБ', 'ГБАО', 'GBAO')],
};

/** Registry pre-fill blocks (принцип «один раз»). */
export const prefillBlocks: { id: ConfirmationFieldId; label: string; detail: string }[] = [
  { id: 'applicant', label: 'Заявитель', detail: 'ФИО, дата рождения, ИНН' },
  { id: 'passport', label: 'Паспорт', detail: 'Серия, номер, кем выдан' },
  { id: 'registeredAddress', label: 'Адрес регистрации', detail: 'Из реестра адресов' },
  { id: 'family', label: 'Состав семьи', detail: 'Из реестра ЗАГС' },
  { id: 'income', label: 'Сведения о доходах', detail: 'Из налоговой' },
  { id: 'organization', label: 'Организация', detail: 'Название, ИНН, юр. адрес, руководитель' },
];

/* ───────────── Ids ───────────── */

export function nextId(draft: FbDraft, prefix = 'field') {
  const taken = new Set(draft.steps.flatMap((s) => s.fields.flatMap((f) => [f.id, f.key])));
  let n = 1;
  while (taken.has(`${prefix}-${n}`)) n += 1;
  return `${prefix}-${n}`;
}

export function newField(draft: FbDraft, type: FieldType): FbField {
  const ids = draft.steps.flatMap((s) => s.fields.flatMap((f) => [f.id, f.key]));
  const base = createDefaultField(type, ids);
  // A valid snake_case key from the start (field_1, field_2…), so a new field never blocks submission.
  let n = 1;
  while (ids.includes(`field_${n}`)) n += 1;
  const f = { ...base, key: staticTypes.includes(type) ? base.key : `field_${n}` };
  // Friendlier defaults than the original "Введите свое имя" for every text field.
  if (type === 'text') return { ...f, label: L('Саволи нав', 'Новый вопрос', 'New question'), placeholder: empty(), fresh: true };
  return { ...f, fresh: true };
}

/* ───────────── Machine keys ───────────── */

/** Typed text → a key: lowercase latin, digits and "_" (spaces and dashes become "_"). */
export function cleanKey(v: string) {
  return v.toLowerCase().replace(/[\s-]+/g, '_').replace(/[^a-z0-9_]/g, '');
}

/**
 * Why a field's machine key can't work, or null. The process reads every answer by its key,
 * so an empty, malformed or repeated key breaks the service.
 */
export function keyProblem(draft: FbDraft, field: FbField): { short: string; long: string } | null {
  if (staticTypes.includes(field.type)) return null;
  if (!field.key) return { short: 'Нет ключа', long: 'Ключ обязателен — без него процесс не получит ответ.' };
  if (!/^[a-z][a-z0-9_]*$/.test(field.key)) return { short: 'Неверный ключ', long: 'Только латиница, цифры и «_», первая — буква.' };
  const twin = draft.steps.flatMap((s) => s.fields).find((f) => f.id !== field.id && f.key === field.key);
  if (twin) return { short: 'Ключ повторяется', long: `Такой же ключ у поля «${fallback(twin.label) || kindOf(twin.type).label}». Ключи в форме должны быть разными.` };
  return null;
}

export function keyProblems(draft: FbDraft) {
  return draft.steps.flatMap((s) => s.fields).filter((f) => keyProblem(draft, f));
}

/**
 * Label edit in one language. A new field starts with default text in all three; the first
 * real edit clears the other two, so they show up as "нет перевода" instead of keeping
 * "New question" next to a Russian label.
 */
export function labelPatch(field: FbField, lang: Locale, value: string): Partial<FbField> {
  if (!field.fresh) return { label: { ...field.label, [lang]: value } };
  return { label: { ...empty(), [lang]: value }, placeholder: field.type === 'text' ? empty() : field.placeholder, fresh: undefined };
}

/** Missing translations of a ready field (label only — that's what the citizen must see). */
export function libraryMissing(item: LibraryField): Locale[] {
  return locales.map((l) => l.id).filter((l) => !tx(item.field.label, l));
}

export function fromLibrary(draft: FbDraft, item: LibraryField): FbField {
  const taken = new Set(draft.steps.flatMap((s) => s.fields.map((f) => f.key)));
  const key = taken.has(item.field.key) ? `${item.field.key}_${taken.size + 1}` : item.field.key;
  return { ...structuredClone(item.field), id: nextId(draft), key };
}

/* ───────────── Translations ───────────── */

/** Texts that need a translation in `loc`: form name, step titles, labels, options. */
export function missingIn(draft: FbDraft, loc: Locale): { stepKey?: string; fieldId?: string; what: string }[] {
  const out: { stepKey?: string; fieldId?: string; what: string }[] = [];
  if (fallback(draft.names) && !tx(draft.names, loc)) out.push({ what: 'Название формы' });
  for (const s of draft.steps) {
    if (draft.steps.length > 1 && !tx(s.title, loc)) out.push({ stepKey: s.key, what: 'Название шага' });
    const c = s.config;
    if ([c.message, c.purpose, ...(c.items ?? [])].some((t) => t && fallback(t) && !tx(t, loc))) out.push({ stepKey: s.key, what: 'Тексты шага' });
    for (const f of s.fields) {
      if (f.type === 'divider') continue;
      if (!tx(f.label, loc)) out.push({ stepKey: s.key, fieldId: f.id, what: 'Название поля' });
      else if (f.options.some((o) => !tx(o.label, loc))) out.push({ stepKey: s.key, fieldId: f.id, what: 'Варианты' });
      else if (fallback(f.help) && !tx(f.help, loc)) out.push({ stepKey: s.key, fieldId: f.id, what: 'Пояснение' });
    }
  }
  return out;
}

/* ───────────── From the shared mocks ───────────── */

export function toDraft(record: BuilderRecord): FbDraft {
  const { draft } = record;
  const layoutSteps = draft.layout.display === 'wizard' ? draft.layout.steps : draft.layout.steps.slice(0, 1);
  const first = layoutSteps[0]?.key ?? 'step-1';
  const steps: FbStep[] = (layoutSteps.length ? layoutSteps : [{ key: first, title: L('Қадами 1', 'Шаг 1', 'Step 1') }])
    .map((s) => ({ key: s.key, type: 'form' as const, title: s.title, fields: [], config: {} }));
  for (const f of draft.fields) {
    const key = draft.layout.display === 'wizard' ? f.step ?? first : first;
    const step = steps.find((s) => s.key === key) ?? steps[0];
    step.fields.push({ ...f, dictionary: draft.sources[f.id] || undefined });
  }
  return { names: draft.names, prefill: draft.confirmationFields, steps };
}

export function flatFields(draft: FbDraft): BuilderField[] {
  return draft.steps.flatMap((s) => s.fields.map((f) => ({ ...f, step: s.key })));
}

/* ───────────── Demo draft (default /forms/builder) ───────────── */

const opt = (value: string, tj: string, ru: string, en: string) => ({ value, label: L(tj, ru, en) });

/** An editable draft of the criminal-record certificate form, split into three steps. */
export function demoDraft(): FbDraft {
  return {
    names: L(
      'Маълумотнома оид ба доштан ё надоштани доғи судӣ',
      'Справка о наличии или отсутствии судимости',
      'Certificate of criminal record',
    ),
    prefill: ['applicant', 'passport', 'registeredAddress'],
    steps: [
      {
        key: 'purpose',
        type: 'form',
        config: {},
        title: L('Мақсади маълумотнома', 'Цель справки', 'Purpose'),
        fields: [
          {
            id: 'purpose', key: 'purpose', type: 'select', required: true, dictionary: 'certificate-purposes',
            label: L('Маълумотнома барои чӣ лозим аст?', 'Для чего нужна справка?', 'What is the certificate for?'),
            placeholder: L('Интихоб кунед', 'Выберите цель', 'Choose a purpose'),
            help: empty(),
            options: [
              opt('work', 'Барои кор', 'Для трудоустройства', 'Employment'),
              opt('visa', 'Барои раводид', 'Для визы', 'Visa'),
              opt('adoption', 'Барои фарзандхонӣ', 'Для усыновления', 'Adoption'),
              opt('other', 'Дигар', 'Другое', 'Other'),
            ],
          },
          {
            id: 'purpose-other', key: 'purpose_other', type: 'text', required: true,
            showIf: { fieldId: 'purpose', value: 'other' },
            label: L('Мақсадро нависед', 'Укажите цель', ''),
            placeholder: L('Масалан, барои суд', 'Например, для суда', ''),
            help: empty(), options: [],
          },
          {
            id: 'receiver', key: 'receiver', type: 'text', required: false,
            label: L('Ташкилоти қабулкунанда', 'Принимающая организация', 'Receiving organisation'),
            placeholder: L('Номи ташкилот', 'Название организации', 'Organisation name'),
            help: L('Агар маълум бошад.', 'Если известна.', 'If known.'), options: [],
          },
          {
            id: 'language', key: 'language', type: 'segment', required: true,
            label: L('Забони маълумотнома', 'Язык справки', 'Certificate language'),
            placeholder: empty(), help: empty(),
            options: [opt('tj', 'Тоҷикӣ', 'Таджикский', 'Tajik'), opt('ru', 'Русӣ', 'Русский', 'Russian'), opt('en', 'Англисӣ', 'Английский', '')],
          },
        ],
      },
      {
        key: 'contacts',
        type: 'form',
        config: {},
        title: L('Тамос', 'Контакты', 'Contacts'),
        fields: [
          { ...seedLibrary[2].field, id: 'phone', key: 'id_phone', width: 'half' },
          { ...seedLibrary[3].field, id: 'email', key: 'id_email', width: 'half' },
          { ...seedLibrary[4].field, id: 'address', key: 'id_address_fact' },
        ],
      },
      {
        key: 'documents',
        type: 'form',
        config: {},
        title: L('Ҳуҷҷатҳо ва тасдиқ', 'Документы и подтверждение', ''),
        fields: [
          {
            id: 'note', key: 'note', type: 'static-text', required: false,
            label: L('Нусхаи шиноснома лозим нест — мо онро аз феҳрист мегирем.', 'Скан паспорта не нужен — мы получим его из реестра.', ''),
            placeholder: empty(), help: empty(), options: [],
          },
          {
            id: 'power-of-attorney', key: 'power_of_attorney', type: 'file', required: false,
            label: L('Ваколатнома', 'Доверенность', 'Power of attorney'),
            placeholder: empty(), help: L('Агар барои шахси дигар дархост кунед.', 'Если подаёте за другого человека.', ''), options: [],
          },
          { ...seedLibrary[8].field, id: 'consent', key: 'id_consent_pd' },
        ],
      },
      { key: 'payment', type: 'payment', fields: [], title: stepDefaults.payment.title, config: { amount: 30, purpose: stepDefaults.payment.config.purpose } },
      { key: 'confirm', type: 'confirmation', fields: [], ...structuredClone(stepDefaults.confirmation) },
    ],
  };
}

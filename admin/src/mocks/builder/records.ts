/**
 * Builder records (services and standalone forms) with the real text from Figma:
 * 113:2–121:2, 170:2 (services), 112:2 (new service), 124:2/125:2 (Low-Code forms),
 * 187:2–190:2 (draft form "Проверка конструктора 1105-113140").
 */
import { findService } from '../services/services';
import { formStore } from '@/pages/lowcode/store';
import { L, createDefaultField, empty, options } from './fieldTypes';
import type { BuilderDraft, BuilderField, BuilderRecord, FieldType, FormLayout, ServiceDetails } from './types';

let seq = 0;

/** Compact field factory: RU label, Figma type, required flag. */
function f(type: FieldType, ru: string, required = true, extra: Partial<BuilderField> = {}): BuilderField {
  seq += 1;
  const id = `field-${seq}`;
  const key = `field_${seq}`;
  const lower = /^.\p{Ll}/u.test(ru) ? ru.charAt(0).toLowerCase() + ru.slice(1) : ru;
  const withPlaceholder: FieldType[] = ['text', 'source', 'phone', 'number', 'email', 'textarea'];
  return {
    id,
    key,
    type,
    label: L(ru, ru, ru),
    placeholder: withPlaceholder.includes(type) ? L(`Введите ${lower}`, `Введите ${lower}`, `Enter ${lower}`) : empty(),
    help: empty(),
    required: type === 'source' ? true : required,
    options: [],
    ...(type === 'source' ? { source: 'из государственного реестра' } : {}),
    ...extra,
  };
}

function resetSeq() {
  seq = 0;
}

const singlePage: FormLayout = { display: 'single', steps: [{ key: 'step-1', title: L('Қадами 1', 'Шаг 1', 'Step 1') }] };

/* ───────────────────────── Государственная регистрация брака (113:2) ───────────────────────── */

resetSeq();
const marriageFields: BuilderField[] = [
  // Шаг 1 — данные жениха. Паспорт, ФИО, ИНН, пол, дата и место рождения, адрес приходят из
  // реестров («Подтверждение данных», confirmationFields) — гражданин их не вводит.
  ...[
    f('text', 'Гражданство'),
    f('text', 'Национальность'),
    f('text', 'Семейное положение'),
    f('text', 'Образование'),
    f('phone', 'Номер телефона'),
    f('text', 'Место работы и должность (источник дохода)', false),
    f('text', 'Фамилия, которая выбирается'),
    f('input-table', 'Общие дети', false),
    f('text', 'Фамилия, Имя и Отчество ребенка', false),
    f('date', 'Дата рождения ребенка', false),
    f('textarea', 'Приложение:', false),
    f('consent', 'Просим зарегистрировать наш брак в установленном порядке. Мы предоставляем достоверные сведения о себе.'),
  ].map((x) => ({ ...x, step: 'groom' })),
  // Шаг 2 — данные невесты
  ...[
    f('text', 'Серия и номер паспорта'),
    f('text', 'ИНН'),
    f('text', 'Имя'),
    f('text', 'Фамилия'),
    f('text', 'Отчество', false),
    f('select', 'Пол', true, { options: options(['Мард', 'Зан'], ['Мужской', 'Женский'], ['Male', 'Female']), placeholder: L('Интихоб кунед', 'Выберите', 'Select') }),
    f('date', 'Дата рождения'),
    f('text', 'Место жительства'),
    f('text', 'Место рождения'),
    f('text', 'Гражданство'),
    f('text', 'Национальность'),
    f('text', 'Семейное положение'),
    f('text', 'Образование'),
    f('phone', 'Номер телефона'),
    f('text', 'Место работы и должность (источник дохода)', false),
    f('text', 'Фамилия, которая выбирается'),
  ].map((x) => ({ ...x, step: 'bride' })),
  // Шаг 3 — место и дата регистрации
  ...[
    f('select', 'Регион', true, {
      options: options(
        ['Душанбе', 'Вилояти Суғд', 'Вилояти Хатлон', 'ВМКБ', 'НТМ'],
        ['Душанбе', 'Согдийская область', 'Хатлонская область', 'ГБАО', 'РРП'],
        ['Dushanbe', 'Sughd region', 'Khatlon region', 'GBAO', 'DRS'],
      ),
      placeholder: L('Интихоб кунед', 'Выберите регион', 'Select a region'),
    }),
    f('text', 'Район / Город'),
    f('date', 'Дата проведения торжества'),
  ].map((x) => ({ ...x, step: 'ceremony' })),
  // Шаг 4 — документы
  ...[
    f('file', 'Документ, удостоверяющий личность мужа (лицевая сторона паспорта);'),
    f('file', 'Документ, удостоверяющий личность мужа (обратная сторона паспорта);'),
    f('file', 'Документ, удостоверяющий личность жены (лицевая сторона паспорта);'),
    f('file', 'Документ, удостоверяющий личность жены (обратная сторона паспорта);'),
    f('file', 'Свидетельство о рождении лиц, вступающих в брак (Мужчина);'),
    f('file', 'Свидетельство о рождении лиц, вступающих в брак (Женщина);'),
    f('file', 'Документ, подтверждающий обязательное медицинское обследование лиц, вступающих в брак (Мужчина);'),
    f('file', 'Документ, подтверждающий обязательное медицинское обследование лиц, вступающих в брак (Женщина);'),
    f('file', 'Документ, подтверждающий признание недействительным или свидетельство о расторжении предыдущего брака;', false),
    f('file', 'Решение суда о снижении брачного возраста, если лица, вступающие в брак, не достигли брачного возраста;', false),
    f('file', 'Копии свидетельств о рождении или справка о наличии записи акта о рождении общих детей;', false),
    f('file', 'Документ, подтверждающий проживание на территории Республики Таджикистан (для иностранных граждан);', false),
    f('file', 'Прилагаемый документ', false),
  ].map((x) => ({ ...x, step: 'documents' })),
  // Шаг 5 — согласие
  ...[
    f('consent', 'Мы согласны на заключение брака и подтверждаем, что препятствий к заключению брака нет.'),
    f('consent', 'Я даю согласие на обработку персональных данных.'),
    f('consent', 'Я подтверждаю, что предоставленные мной данные и загруженные документы достоверны.'),
  ].map((x) => ({ ...x, step: 'consent' })),
];

const marriageLayout: FormLayout = {
  display: 'wizard',
  steps: [
    { key: 'groom', title: L('Маълумоти домод', 'Данные жениха', 'Groom details') },
    { key: 'bride', title: L('Маълумоти арӯс', 'Данные невесты', 'Bride details') },
    { key: 'ceremony', title: L('Ҷой ва санаи бақайдгирӣ', 'Место и дата регистрации', 'Place and date') },
    { key: 'documents', title: L('Ҳуҷҷатҳо', 'Документы', 'Documents') },
    { key: 'consent', title: L('Тасдиқ', 'Подтверждение', 'Confirmation') },
  ],
};

const marriageDetails: ServiceDetails = {
  agencyCode: 'agc-104',
  category: 'Семья и дети',
  portalCategory: 'civil',
  audience: 'Физические лица',
  processRef: 'регистрация брака (Свидетельство о заключении брака)',
  typicality: 'Типовая',
  rollout: 100,
  description: L(
    'Барои бақайдгирии расмии никоҳ ва додани шаҳодатномаи ақди никоҳ пешбинӣ шудааст.',
    'Предназначена для официальной регистрации брака и выдачи свидетельства о заключении брака.',
    'Official registration of marriage and issuance of a marriage certificate.',
  ),
  requirements: L(
    'Ман розигӣ медиҳам ба коркарди маълумоти шахсӣ.\nМан тасдиқ мекунам, ки маълумоти пешниҳодкардаи ман ва ҳуҷҷатҳои зеркашишуда дуруст ва дурустанд.',
    'Я даю согласие на обработку персональных данных.\nЯ подтверждаю, что предоставленные мной данные и загруженные документы достоверны.',
    '',
  ),
  documents: L(
    [
      'Ҳуҷҷати тасдиққунандаи шахсияти шавҳар (тарафи пеши шиноснома)',
      'Ҳуҷҷати тасдиққунандаи шахсияти шавҳар (тарафи қафои шиноснома)',
      'Ҳуҷҷати тасдиққунандаи шахсияти зан (тарафи пеши шиноснома)',
      'Ҳуҷҷати тасдиққунандаи шахсияти зан (тарафи қафои шиноснома)',
      'Шаҳодатномаи таваллуди никоҳшавандагон (Мард)',
      'Шаҳодатномаи таваллуди никоҳшавандагон (Зан)',
      'Ҳуҷҷати тасдиққунандаи муоинаи тиббии ҳатмии шахсони никоҳшаванда (Мард)',
      'Ҳуҷҷати тасдиққунандаи муоинаи тиббии ҳатмии шахсони никоҳшаванда (Зан)',
    ].join('\n'),
    [
      'Документ, удостоверяющий личность мужа (лицевая сторона паспорта)',
      'Документ, удостоверяющий личность мужа (обратная сторона паспорта)',
      'Документ, удостоверяющий личность жены (лицевая сторона паспорта)',
      'Документ, удостоверяющий личность жены (обратная сторона паспорта)',
      'Свидетельство о рождении лиц, вступающих в брак (Мужчина)',
      'Свидетельство о рождении лиц, вступающих в брак (Женщина)',
    ].join('\n'),
    '',
  ),
  instructions: L(
    'Мо барои бастани ақди никоҳ розӣ буда, монеаҳои ақди никоҳ, ки дар моддаи 14 Кодекси оилаи Ҷумҳурии Тоҷикистон пешбинӣ шудааст, мавҷуд намебошад.\nБо тартиб ва шартҳои бақайдгирии давлатии ақди никоҳ, ҳуқуқ ва ӯҳдадориҳоямон ҳамчун ҳамсарони оянда шинос гардида, оид ба оқибатҳои пинҳонкунии маълумоте, ки барои бақайдгирии давлатии ақди никоҳ монеа мегарданд, огоҳ шудем.',
    'Мы согласны на заключение брака, и препятствия к заключению брака, предусмотренные статьёй 14 Семейного кодекса Республики Таджикистан, отсутствуют.\nМы ознакомлены с порядком и условиями государственной регистрации брака, нашими правами и обязанностями как будущих супругов и предупреждены о последствиях сокрытия сведений, препятствующих регистрации брака.',
    '',
  ),
  tariff: {
    amount: 312,
    currency: 'TJS',
    model: 'Фиксированная сумма',
    paymentDays: 7,
    version: 1,
    createdAt: '23 окт. 2026 г., 17:24',
    author: '8e7a6485-1d8b-48d7-94c4-53602d7a9e80',
    comment:
      'Перенос со старого портала: оплата при подаче заявления 312 сомони; при участии иностранного гражданина или лица без гражданства пошлина по паспорту услуги 1092 сомони - не различается тарифом',
  },
  regulation: {
    termDays: 30,
    documents: {
      tg: 'Ҳуҷҷати тасдиққунандаи шахсияти шавҳар (тарафи пеши шиноснома)\nҲуҷҷати тасдиққунандаи шахсияти шавҳар (тарафи қафои шиноснома)\nҲуҷҷати тасдиққунандаи шахсияти зан',
      ru: 'Документ, удостоверяющий личность мужа (лицевая сторона паспорта)\nДокумент, удостоверяющий личность мужа (обратная сторона паспорта)\nДокумент, удостоверяющий личность жены (лицевая сторона паспорта)',
    },
    refusalGrounds: {
      tg: 'Пешниҳоди маҷмӯи нопурраи ҳуҷҷатҳо\nҲуҷҷатҳо маълумоти нодуруст доранд',
      ru: 'Представлен неполный комплект документов\nДокументы содержат недостоверные или противоречивые сведения\nЗаявитель не относится к кругу лиц, имеющих право на получение услуги',
    },
  },
  route: {
    slaHours: 720,
    routingJson: '{\n  "steps": [\n    {\n      "role": "specialist"\n    },\n    {\n      "role": "specialist-signer"\n    }\n  ]\n}',
    fourEyes: true,
    batchOps: { distribute: true, claim: true, export: false, requeue: true },
  },
  nsiCheckedAt: '13 нояб. 2026 г., 18:04',
};

/* ───────────── Лицензия на телематические услуги (121:2 — «Другая услуга — маршрут») ───────────── */

resetSeq();
// Название, ИНН, юридический адрес и руководитель приходят из реестра юрлиц («Подтверждение данных»).
const telematicsFields: BuilderField[] = [
  f('phone', 'Контактный телефон'),
  f('email', 'Электронная почта'),
  f('select', 'Вид телематических услуг', true, {
    options: options(['Интернет', 'Контент-провайдер', 'Хостинг'], ['Доступ в интернет', 'Услуги контент-провайдера', 'Хостинг'], ['Internet access', 'Content provider', 'Hosting']),
    placeholder: L('Интихоб кунед', 'Выберите вид услуг', 'Select'),
  }),
  f('text', 'Территория оказания услуг'),
  f('date', 'Планируемая дата начала деятельности'),
  f('textarea', 'Описание технических средств', false),
  f('file', 'Устав организации;'),
  f('file', 'Свидетельство о государственной регистрации;'),
  f('file', 'Схема сети связи;'),
  f('file', 'Сведения о технических средствах и оборудовании;'),
  f('file', 'Документ об оплате государственной пошлины;'),
  f('file', 'Прилагаемый документ', false),
  f('consent', 'Я даю согласие на обработку персональных данных.'),
  f('consent', 'Я подтверждаю, что предоставленные мной данные и загруженные документы достоверны.'),
];

/* ───────────────────────── Новая форма — стартовый набор (112:2 / 124:2) ───────────────────────── */

function initialFields(): BuilderField[] {
  return [
    {
      id: 'field-1',
      key: 'purpose',
      type: 'select',
      label: L('Мақсади маълумотнома', 'Цель справки', 'Purpose of certificate'),
      placeholder: L('Мақсадро интихоб кунед', 'Выберите цель', 'Select purpose'),
      required: true,
      help: L('то ҳуҷҷат дуруст таҳия шавад', 'чтобы документ был подготовлен правильно', 'so the document is prepared correctly'),
      options: options(
        ['Барои бонк (қарз/суратҳисоб)', 'Барои мактаб ё боғча', 'Барои субсидия', 'Барои суд', 'Дигар'],
        ['Для банка (кредит/счёт)', 'Для школы или детского сада', 'Для субсидии', 'Для суда', 'Другое'],
        ['For a bank (loan/account)', 'For a school or kindergarten', 'For a subsidy', 'For court', 'Other'],
      ),
    },
    {
      id: 'field-2',
      key: 'receiver',
      type: 'text',
      label: L('Ташкилоти қабулкунанда', 'Принимающая организация', 'Receiving organization'),
      placeholder: L('Ҷавоби кӯтоҳ', 'Короткий ответ', 'Short answer'),
      required: false,
      help: L('ихтиёрӣ — ба кадом ташкилот пешниҳод мешавад', 'необязательно — в какую организацию подается', 'optional — which organization receives it'),
      options: [],
    },
  ];
}

/* ───────────────────────── Справка о наличии или отсутствии судимости (125:2) ───────────────────────── */

resetSeq();
// ФИО, дата и место рождения, паспорт, ИНН и адрес приходят из реестров («Подтверждение данных»).
const criminalRecordFields: BuilderField[] = [
  f('text', 'Прежние фамилии, имена, отчества', false),
  f('text', 'Гражданство'),
  f('phone', 'Номер телефона'),
  f('email', 'Электронная почта', false),
  f('select', 'Цель получения справки', true, {
    options: options(
      ['Барои кор', 'Барои сафар ба хориҷа', 'Барои суд', 'Дигар'],
      ['Для трудоустройства', 'Для выезда за границу', 'Для предоставления в суд', 'Другое'],
      ['Employment', 'Travel abroad', 'Court', 'Other'],
    ),
    placeholder: L('Интихоб кунед', 'Выберите цель', 'Select purpose'),
  }),
  f('text', 'Организация, в которую предоставляется справка', false),
  f('select', 'Язык справки', true, {
    options: options(['Тоҷикӣ', 'Русӣ', 'Англисӣ'], ['Таджикский', 'Русский', 'Английский'], ['Tajik', 'Russian', 'English']),
    placeholder: L('Интихоб кунед', 'Выберите язык', 'Select language'),
  }),
  f('segment', 'Справка нужна с апостилем', false, { options: options(['Ҳа', 'Не'], ['Да', 'Нет'], ['Yes', 'No']) }),
  f('text', 'Место проживания за пределами Республики Таджикистан', false),
  f('date', 'Дата выезда за пределы Республики Таджикистан', false),
  f('textarea', 'Дополнительные сведения', false),
  f('file', 'Документ, удостоверяющий личность (лицевая сторона паспорта);'),
  f('file', 'Документ, удостоверяющий личность (обратная сторона паспорта);'),
  f('file', 'Доверенность (если заявление подаёт представитель);', false),
  f('consent', 'Я даю согласие на обработку персональных данных.'),
  f('consent', 'Я подтверждаю, что предоставленные мной данные и загруженные документы достоверны.'),
];

/* ───────────────────────── Records ───────────────────────── */

function draftOf(partial: Partial<BuilderDraft> & Pick<BuilderDraft, 'names' | 'fields'>): BuilderDraft {
  return {
    layout: singlePage,
    confirmationFields: ['applicant', 'registeredAddress', 'family'],
    rules: [],
    sources: {},
    ...partial,
  };
}

export const DEFAULT_SERVICE_ID = 'marriage-registration';
export const DEFAULT_FORM_ID = 'criminal-record-certificate';

const serviceRecords: BuilderRecord[] = [
  {
    id: DEFAULT_SERVICE_ID,
    kind: 'service',
    isNew: false,
    status: 'active',
    lifecycle: 'published',
    foreignAgency: true,
    unsupportedForm: true,
    savedForm: false,
    draft: draftOf({
      names: L(
        'Бақайдгирии давлатии ақди никоҳ (Шаҳодатномаи ақди никоҳ)',
        'Государственная регистрация брака (Свидетельство о заключении брака)',
        '',
      ),
      fields: marriageFields,
      layout: marriageLayout,
      confirmationFields: ['applicant', 'passport', 'registeredAddress', 'family'],
    }),
    versions: [],
    service: marriageDetails,
  },
  {
    // The demo agency's own service, in draft: opens editable (marriage registration is a foreign one).
    id: 'telematics-license',
    kind: 'service',
    isNew: false,
    status: 'draft',
    lifecycle: 'draft',
    foreignAgency: false,
    unsupportedForm: false,
    savedForm: false,
    draft: draftOf({
      names: L(
        'Иҷозатнома барои фаъолият вобаста ба хизматрасониҳои телематикӣ, аз ҷумла хизматҳои контент-провайдер (ба истиснои IP-телефония)',
        'Лицензия на деятельность, связанная с телематическими услугами, включая услуги контент-провайдера (кроме ИК-телефонии)',
        '',
      ),
      fields: telematicsFields,
      confirmationFields: ['organization', 'applicant'],
    }),
    versions: [],
    service: {
      ...marriageDetails,
      agencyCode: 'agc-211',
      category: 'Связь и телекоммуникации',
      portalCategory: 'telecom',
      audience: 'Юридические лица',
      processRef: 'лицензия на телематические услуги',
      tariff: { ...marriageDetails.tariff, amount: 1500, comment: 'Перенос со старого портала: лицензионный сбор 1500 сомони.' },
    },
  },
];

const formRecords: BuilderRecord[] = [
  {
    id: DEFAULT_FORM_ID,
    kind: 'form',
    isNew: false,
    status: 'active',
    lifecycle: 'published',
    foreignAgency: false,
    unsupportedForm: true,
    savedForm: true,
    draft: draftOf({
      names: L('Маълумотнома оид ба доштан ё надоштани доғи судӣ', 'Справка о наличии или отсутствии судимости', ''),
      fields: criminalRecordFields,
      confirmationFields: ['applicant', 'passport', 'registeredAddress'],
    }),
    versions: [
      { version: 3, status: 'published', changedAt: '12 нояб. 2026 г., 10:42', actor: '3f1d2c9a-77b0-4e5e-9b3a-0c8f1e2d4a61' },
      { version: 2, status: 'archived', changedAt: '28 окт. 2026 г., 16:05', actor: '3f1d2c9a-77b0-4e5e-9b3a-0c8f1e2d4a61', note: 'Добавлено поле «Язык справки».' },
      { version: 1, status: 'archived', changedAt: '14 окт. 2026 г., 09:18', actor: 'ca8ca1de-3135-4148-8630-78c547250e09' },
    ],
  },
  {
    id: 'builder-check-1105',
    kind: 'form',
    isNew: false,
    status: 'draft',
    lifecycle: 'draft',
    foreignAgency: false,
    unsupportedForm: false,
    savedForm: true,
    draft: draftOf({
      names: L('Проверка конструктора 1105-113140', 'Проверка конструктора 1105-113140', ''),
      fields: initialFields(),
    }),
    versions: [{ version: 1, status: 'draft', changedAt: '5 нояб. 2026 г., 13:31', actor: 'ca8ca1de-3135-4148-8630-78c547250e09' }],
  },
];

function newRecord(kind: 'service' | 'form'): BuilderRecord {
  return {
    id: kind === 'service' ? 'new-service' : 'new-form',
    kind,
    isNew: true,
    status: 'draft',
    lifecycle: 'draft',
    foreignAgency: false,
    unsupportedForm: false,
    savedForm: false,
    draft: draftOf({ names: L('', '', ''), fields: initialFields() }),
    versions: [],
  };
}

export const builderServiceIds = serviceRecords.map((r) => r.id);
export const builderFormIds = formRecords.map((r) => r.id);

/** Resolve the record for `/services/builder?serviceId=…` / `/forms/builder?formId=…` (`new=1` → empty builder). */
export function getBuilderRecord(kind: 'service' | 'form', id: string | null, isNew: boolean): BuilderRecord {
  if (isNew) return newRecord(kind);
  const list = kind === 'service' ? serviceRecords : formRecords;
  const fallback = kind === 'service' ? DEFAULT_SERVICE_ID : DEFAULT_FORM_ID;
  const examples: Record<string, string> = {
    'svc-000046': DEFAULT_SERVICE_ID,
    'svc-000710': 'telematics-license',
    '16d8252e-01ff-4c9d-9df5-d2e429251da4': DEFAULT_FORM_ID,
  };
  const example = list.find(r => r.id === (id ? examples[id] ?? id : fallback));
  if (example) return structuredClone(example);

  // The redesign includes full schemas for just a few records. Other rows should
  // open their own metadata and an empty schema, never the unrelated default.
  const service = kind === 'service' ? findService(id ?? undefined) : undefined;
  const form = kind === 'form' ? formStore.get().find(f => f.id === id) : undefined;
  const state = service?.status ?? form?.status ?? 'draft';
  const active = state === 'published' || state === 'archived' || state === 'retired';
  return {
    ...newRecord(kind),
    id: id ?? fallback,
    isNew: false,
    status: active ? 'active' : 'draft',
    lifecycle: active ? 'published' : state === 'approved' ? 'approved' : state === 'draft' ? 'draft' : 'review',
    foreignAgency: state === 'archived' || state === 'retired' || (kind === 'service' && active),
    savedForm: Boolean(form),
    draft: draftOf({ names: L('', service?.title ?? form?.title ?? '', ''), fields: [] }),
  };
}

export { createDefaultField };

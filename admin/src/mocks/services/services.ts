/**
 * Service registry mock (Figma 104:2). Page 1 (first 20 rows) is copied 1:1
 * from the capture; page 2 continues the registry so totals match the summary
 * (40 services · 38 typical · 0 atypical · 2 undetermined).
 */

export type Typicality = 'TYPICAL' | 'ATYPICAL' | 'UNDETERMINED';
export type NsiSyncStatus =
  | 'IN_SYNC'
  | 'PENDING_REVIEW'
  | 'REFERENCE_ADVANCED'
  | 'SOURCE_MISSING'
  | 'AGENCY_CONFLICT'
  | 'INVALID_REFERENCE';
export type PublicationStatus = 'published' | 'draft' | 'review' | 'approved' | 'retired';
export type Audience = 'individual' | 'legal' | 'both';
export type Payment = 'free' | 'paid';

export type Service = {
  id: string;
  code: string;
  title: string;
  agency: string;
  agencyCode: string;
  category: string;
  audience: Audience;
  version: number;
  payment: Payment;
  typicality: Typicality;
  syncStatus: NsiSyncStatus;
  status: PublicationStatus;
};

const CIVIL = 'Секторы актов гражданского состояния в городах и районах';
const COMM = 'Служба связи при Правительстве Республики Таджикистан';
const TAX = 'Налоговый комитет при Правительстве Республики Таджикистан';
const GAI = 'Служба государственной автомобильной инспекции МВД Республики Таджикистан';
const HEALTH = 'Министерство здравоохранения и социальной защиты населения Республики Таджикистан';
const JAMOAT = 'Джамоаты поселков и сел';

type Row = [code: string, title: string, agency: string, agencyCode: string, category: string, audience: Audience, payment: Payment, extra?: Partial<Service>];

const rows: Row[] = [
  // ── Page 1: exactly as captured ──────────────────────────────────────────
  ['000046', 'Государственная регистрация брака (Свидетельство о заключении брака)', 'Отделы-дома бракосочетания городов Душанбе и Худжанд, секторы актов гражданского состояния в городах и районах, джамоаты поселков и сел, консульские учреждения', 'agc-104', 'family', 'individual', 'paid'],
  ['000047', 'Государственная регистрация расторжения брака (Свидетельство о росторжении брака)', `${CIVIL}, консульские учреждения`, 'agc-104', 'family', 'individual', 'paid'],
  ['000045', 'Государственная регистрация рождения (Свидетельство о рождении)', `${CIVIL}, джамоаты поселков и сел, консульские учреждения`, 'agc-104', 'family', 'individual', 'free'],
  ['000051', 'Государственная регистрация смерти (Свидетельство о смерте)', `${CIVIL}, джамоаты поселков и сел, консульские учреждения`, 'agc-104', 'family', 'individual', 'free'],
  ['000730', 'Заключение для получения акцизных марок', 'Таможенная служба при Правительстве Республики Таджикистан', 'agc-211', 'tax', 'legal', 'free'],
  ['000532', 'Информация из Единого государственного реестра', 'Секторы по государственной регистрации юридических лиц и индивидуальных предпринимателей по городам и районам', 'agc-120', 'business', 'legal', 'free'],
  ['000001', 'Лицензия на деятельность деятельность по разведке, оценке и геологическому изучению недр', 'Правительство Республики Таджикистан', 'agc-001', 'license', 'legal', 'free', { version: 1, typicality: 'UNDETERMINED', syncStatus: 'PENDING_REVIEW', status: 'draft' }],
  ['000690', 'Лицензия на деятельность международной курьерской службы', COMM, 'agc-305', 'license', 'legal', 'paid'],
  ['000691', 'Лицензия на деятельность по изготовлению и продаже государственных знаков почтовой оплаты связи', COMM, 'agc-305', 'license', 'legal', 'paid'],
  ['000704', 'Лицензия на деятельность по оказанию услуг междугородной телефонной связи', COMM, 'agc-305', 'license', 'legal', 'paid'],
  ['000695', 'Лицензия на деятельность по оказанию услуг международной телефонной связи через сеть операторов', COMM, 'agc-305', 'license', 'legal', 'paid'],
  ['000709', 'Лицензия на деятельность по оказанию услуг по использованию сетей телерадиовещания', COMM, 'agc-305', 'license', 'legal', 'paid'],
  ['000698', 'Лицензия на деятельность по оказанию услуг по передаче данных (в том числе телеграфная связь и IP-телефония) через сеть операторов', COMM, 'agc-305', 'license', 'legal', 'paid'],
  ['000699', 'Лицензия на деятельность по оказанию услуг по производству, изготовлению и установке сетей, систем и устройств электрической связи, радиосвязи, радио и телевидения', COMM, 'agc-305', 'license', 'legal', 'paid'],
  ['000702', 'Лицензия на деятельность по планированию, строительству, эксплуатации сетей, средств связи (включая ввод в эксплуатацию каналов связи)', COMM, 'agc-305', 'license', 'legal', 'paid'],
  ['000700', 'Лицензия на деятельность по подключению, вводу в эксплуатацию и техническому обслуживанию мини-АТС', COMM, 'agc-305', 'license', 'legal', 'paid'],
  ['000701', 'Лицензия на деятельность по подключению, вводу в эксплуатацию и техническому обслуживанию радиоэлектронных средств (радиостанции, спутниковые и радиотелефоны, земные станции, радиомодемы и т.д.)', COMM, 'agc-305', 'license', 'legal', 'paid'],
  ['000625', 'Лицензия на деятельность по получению и реализации веществ, разрушающих озоновый слой, гидрофторуглеродов, включенных в Приложения А, В, С, Е, F Монреальского протокола и продуктов их содержащих, веществ, используемых в качестве хладагентов, являющихся легковоспламеняющимися по своему физическому и химическому составу и ядовитого действия', 'Комитет по охране окружающей среды при Правительстве Республики Таджикистан', 'agc-410', 'license', 'legal', 'paid'],
  ['000705', 'Лицензия на деятельность по предоставлению услуг международной телефонной связи', COMM, 'agc-305', 'license', 'legal', 'paid'],
  ['000703', 'Лицензия на деятельность по предоставлению услуг местной телефонной связи', COMM, 'agc-305', 'license', 'legal', 'paid'],
  // ── Page 2: continuation of the registry ────────────────────────────────
  ['000706', 'Лицензия на деятельность по предоставлению услуг подвижной (мобильной) связи', COMM, 'agc-305', 'license', 'legal', 'paid'],
  ['000710', 'Лицензия на деятельность, связанная с телематическими услугами, включая услуги контент-провайдера (кроме ИК-телефонии)', COMM, 'agc-305', 'license', 'legal', 'paid'],
  ['000312', 'Лицензия на медицинскую деятельность', HEALTH, 'agc-150', 'health', 'legal', 'paid'],
  ['000415', 'Лицензия на образовательную деятельность', 'Служба по надзору в сфере образования и науки при Министерстве образования и науки Республики Таджикистан', 'agc-160', 'edu', 'legal', 'paid'],
  ['000318', 'Лицензия на фармацевтическую деятельность', 'Служба государственного надзора за здравоохранением и социальной защитой населения', 'agc-151', 'health', 'legal', 'paid', { status: 'review' }],
  ['000180', 'Получение водительского удостоверения', GAI, 'agc-130', 'transport', 'individual', 'paid'],
  ['000120', 'Получение справки об отсутствии судимости', 'Министерство внутренних дел Республики Таджикистан', 'agc-131', 'justice', 'individual', 'paid'],
  ['000640', 'Разрешение на строительство', 'Комитет по архитектуре и строительству при Правительстве Республики Таджикистан', 'agc-220', 'land', 'legal', 'paid', { status: 'approved' }],
  ['000530', 'Регистрация индивидуального предпринимателя', TAX, 'agc-120', 'business', 'individual', 'free'],
  ['000185', 'Регистрация транспортного средства', GAI, 'agc-130', 'transport', 'individual', 'paid'],
  ['000531', 'Регистрация юридического лица', TAX, 'agc-120', 'business', 'legal', 'free'],
  ['000270', 'Свидетельство о праве собственности на недвижимое имущество', 'Государственный комитет по земельному управлению и геодезии Республики Таджикистан', 'agc-240', 'land', 'both', 'paid'],
  ['000140', 'Справка о месте жительства', JAMOAT, 'agc-104', 'other', 'individual', 'free'],
  ['000141', 'Справка о составе семьи', JAMOAT, 'agc-104', 'family', 'individual', 'free'],
  ['000188', 'Талон (листовка) технического осмотра', GAI, 'agc-130', 'transport', 'individual', 'paid'],
  ['000155', 'Удостоверение многодетной семьи', HEALTH, 'agc-150', 'family', 'individual', 'free', { version: 1, typicality: 'UNDETERMINED', syncStatus: 'REFERENCE_ADVANCED', status: 'draft' }],
  ['000160', 'Установление пенсии по возрасту', 'Агентство социального страхования и пенсий при Правительстве Республики Таджикистан', 'agc-170', 'other', 'individual', 'free', { syncStatus: 'AGENCY_CONFLICT' }],
  ['000533', 'Учётная карточка налогоплательщика (ИНН)', TAX, 'agc-120', 'tax', 'both', 'free'],
  ['000645', 'Экспертиза проектно-сметной документации', 'Комитет по архитектуре и строительству при Правительстве Республики Таджикистан', 'agc-220', 'land', 'legal', 'paid'],
  ['000560', 'Электронная цифровая подпись (выдача сертификата ключа)', 'Государственное унитарное предприятие «Центр электронного правительства»', 'agc-260', 'other', 'both', 'paid'],
];

export const services: Service[] = rows.map(([code, title, agency, agencyCode, category, audience, payment, extra]) => ({
  id: `svc-${code}`,
  code,
  title,
  agency,
  agencyCode,
  category,
  audience,
  payment,
  version: 2,
  typicality: 'TYPICAL',
  syncStatus: 'IN_SYNC',
  status: 'published',
  ...extra,
}));

/** Drafts created in the "Новая услуга" flow during this session (newest first). */
export const createdServices: Service[] = [];

export function allServices(): Service[] {
  return [...createdServices, ...services];
}

export function findService(id: string | undefined): Service | undefined {
  return allServices().find((s) => s.id === id || s.code === id);
}

export const typicalitySummary = { headAgencies: 54, agencies: 154 };

/* ── Labels (ru.json → admin.serviceRegistry) ─────────────────────────────── */

export const typicalityFilterLabels: Record<'all' | Typicality, string> = {
  all: 'Все типы услуг',
  TYPICAL: 'Типовая',
  ATYPICAL: 'Нетиповая',
  UNDETERMINED: 'Не определено',
};

export const typicalityLabels: Record<Typicality, string> = {
  TYPICAL: 'типовая',
  ATYPICAL: 'нетиповая',
  UNDETERMINED: 'тип не определён',
};

export const nsiFilterLabels: Record<'all' | NsiSyncStatus, string> = {
  all: 'Все состояния НСИ',
  IN_SYNC: 'Синхронизировано',
  PENDING_REVIEW: 'Ожидает проверки',
  REFERENCE_ADVANCED: 'Справочник обновлён',
  SOURCE_MISSING: 'Элемент источника отсутствует',
  AGENCY_CONFLICT: 'Конфликт ведомства',
  INVALID_REFERENCE: 'Некорректная ссылка',
};

export const nsiStatusLabels: Record<NsiSyncStatus, string> = {
  IN_SYNC: 'НСИ синхронизировано',
  PENDING_REVIEW: 'Изменение НСИ ожидает проверки',
  REFERENCE_ADVANCED: 'В НСИ есть новая версия',
  SOURCE_MISSING: 'Элемент НСИ отсутствует',
  AGENCY_CONFLICT: 'Конфликт ведомства НСИ',
  INVALID_REFERENCE: 'Некорректная ссылка НСИ',
};

export const statusLabels: Record<PublicationStatus, string> = {
  published: 'активна',
  draft: 'черновик',
  review: 'на проверке',
  approved: 'согласована',
  retired: 'выведена из эксплуатации',
};

export const audienceLabels: Record<Audience, string> = {
  individual: 'физическое лицо',
  legal: 'юридическое лицо',
  both: 'оба типа',
};

/** Template picker uses plural audience labels (admin.newService.templates.audiences). */
export const templateAudienceLabels: Record<Audience, string> = {
  individual: 'физические лица',
  legal: 'юридические лица',
  both: 'физические и юридические лица',
};

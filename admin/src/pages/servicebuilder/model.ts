/**
 * Service builder (redesign) — everything about a service except its application form:
 * portal texts, tariff, processing and the issued document. The form itself is the form
 * builder's draft (src/pages/formbuilder/model.ts). Values come from the shared builder mocks.
 */
import { L, empty } from '@/mocks/builder/fieldTypes';
import type { BuilderRecord, LocalizedText, ServiceDetails } from '@/mocks/builder/types';

export type TabId = 'form' | 'about' | 'payment' | 'process' | 'result';

export const tabs: { value: TabId; label: string }[] = [
  { value: 'form', label: 'Заявление' },
  { value: 'about', label: 'Сведения' },
  { value: 'payment', label: 'Оплата' },
  { value: 'process', label: 'Обработка' },
  { value: 'result', label: 'Результат' },
];

/** `?tab=` wins; the original `?stage=` links (e.g. «Конфигурации услуг» → stage=route) still land in the right tab. */
export function tabFromParams(params: URLSearchParams): TabId {
  const tab = params.get('tab') as TabId | null;
  if (tab && tabs.some((t) => t.value === tab)) return tab;
  const stage = params.get('stage');
  if (stage === 'route' || stage === 'checks') return 'process';
  if (stage === 'issue' || stage === 'delivery') return 'result';
  return 'form';
}

export type Toggle = { id: string; label: string; hint?: string; on: boolean };

export type ServiceSettings = {
  details: ServiceDetails;
  typicality: 'Типовая' | 'Нетиповая' | 'Не определена';
  /** Form keys that identify an existing draft of this service, one per line. */
  draftKeys: string;
  lowcodeJson: string;
  checks: Toggle[];
  batch: Toggle[];
  delivery: Toggle[];
  priority: string[];
  issueFee: { amount: string; days: string; recipient: string; payers: string };
  recipient: string;
  /** Comment for the next tariff revision. */
  tariffComment: string;
};

export const typicalities: ServiceSettings['typicality'][] = ['Типовая', 'Нетиповая', 'Не определена'];
export const categories = ['Семья и дети', 'Связь и телекоммуникации', 'Документы и справки', 'Транспорт'];
export const audiences = ['Физические лица', 'Юридические лица', 'Физические и юридические лица'];
export const tariffModels = ['Фиксированная сумма', 'Расчётная сумма', 'Показатели × нормативное значение', 'Бесплатная услуга'];
export const priorityCategories = ['Ветераны войны', 'Лица с инвалидностью I группы', 'Многодетные семьи', 'Пенсионеры'];

/** A new service has no details yet: start from empty values. */
function blankDetails(): ServiceDetails {
  return {
    agencyCode: '', category: categories[0], portalCategory: '', audience: audiences[0], processRef: '', typicality: 'Не определена',
    rollout: 0, description: empty(), requirements: empty(), documents: empty(), instructions: empty(),
    tariff: { amount: 0, currency: 'TJS', model: 'Бесплатная услуга', paymentDays: 0, version: 0, createdAt: '', author: '', comment: '' },
    regulation: { termDays: 0, documents: { tg: '', ru: '' }, refusalGrounds: { tg: '', ru: '' } },
    route: { slaHours: 0, routingJson: '', fourEyes: true, batchOps: { distribute: false, claim: false, export: false, requeue: false } },
    nsiCheckedAt: '',
  };
}

export function settingsOf(record: BuilderRecord): ServiceSettings {
  const details = structuredClone(record.service ?? blankDetails());
  const ops = details.route.batchOps;
  return {
    details,
    typicality: (typicalities as string[]).includes(details.typicality) ? details.typicality as ServiceSettings['typicality'] : 'Не определена',
    draftKeys: '',
    lowcodeJson: '',
    checks: [
      { id: 'population', label: 'Сверка с реестром населения', on: true },
      { id: 'debts', label: 'Отсутствие задолженности', on: true },
      { id: 'duplicates', label: 'Проверка дубликатов', hint: 'Нет ли уже поданного заявления по этой услуге', on: true },
      { id: 'attachment', label: 'Действительность приложенного документа', on: false },
    ],
    batch: [
      { id: 'distribute', label: 'Распределить', hint: 'Между ответственными специалистами', on: ops.distribute },
      { id: 'claim', label: 'Взять в работу', hint: 'Забрать из общей очереди', on: ops.claim },
      { id: 'export', label: 'Экспортировать', hint: 'Выгрузить выбранные записи', on: ops.export },
      { id: 'requeue', label: 'Вернуть в очередь', hint: 'Вернуть в общую очередь', on: ops.requeue },
    ],
    delivery: [
      { id: 'wallet', label: 'Цифровой документ', hint: 'Приходит в кошелёк гражданина в eKhizmat', on: true },
      { id: 'paper', label: 'Бумажный документ', hint: 'Гражданин получает его в центре обслуживания', on: true },
    ],
    priority: [],
    issueFee: { amount: '', days: '', recipient: '', payers: '' },
    recipient: '',
    tariffComment: '',
  };
}

/** Regulation lists are kept in TJ and RU only; EN has none. */
export function regulationText(v: { tg: string; ru: string }): LocalizedText {
  return L(v.tg, v.ru, '');
}

export function money(amount: number, currency: string) {
  return `${new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2 }).format(amount)} ${currency}`;
}

export function plural(n: number, forms: [string, string, string]) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return forms[0];
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1];
  return forms[2];
}

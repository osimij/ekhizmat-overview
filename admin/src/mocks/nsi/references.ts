/**
 * Figma 146:2 (НСИ / Справочники), 148:2 (Карточка справочника),
 * 149:2 (Версия справочника), 147:2 (Очередь справочников).
 * Directory names/codes/statuses/versions are exactly as captured; version
 * history dates and approvers other than `activity-types` v1 are mock values.
 */
import { activityTypesEntries } from './entries-activity-types';
import { agenciesEntries } from './entries-agencies';

export type ReferenceStatus = 'draft' | 'review' | 'approved' | 'published' | 'inactive';

export interface ReferenceEntry {
  code: string;
  nameTg: string | null;
  nameRu: string | null;
  nameEn: string | null;
  parentCode: string | null;
  active: boolean;
}

export interface ReferenceVersion {
  version: number;
  status: ReferenceStatus;
  changeReason: string | null;
  updatedAt: string; // ISO date
  approvedBy: string | null;
  approvedAt: string | null;
}

export type QualityBlocker = { code: string; label: string; detail: string };

export interface ReferenceDirectory {
  code: string;
  title: string;
  /** Status + number of the newest (working) version, as shown in the registry. */
  status: ReferenceStatus;
  currentVersion: number;
  itemCount: number | null;
  /** Shared (central NSI) directories show the central-management notice. */
  centrallyManaged: boolean;
  versions: ReferenceVersion[];
  /** Entries per version number. Versions without data render the empty state. */
  entries: Record<number, ReferenceEntry[]>;
  /** Quality blockers shown on non-published versions. */
  blockers?: QualityBlocker[];
  /** Change-request registry starts in the captured "service unavailable" state. */
  changeRequestsUnavailable?: boolean;
}

const v = (
  version: number,
  status: ReferenceStatus,
  updatedAt: string,
  approvedBy: string | null = null,
  approvedAt: string | null = null,
  changeReason: string | null = null,
): ReferenceVersion => ({ version, status, updatedAt, approvedBy, approvedAt, changeReason });

const centralBlockers: QualityBlocker[] = [
  { code: 'TENANT', label: 'Справочник другого ведомства', detail: 'Справочник платформы не ведётся из кабинета ведомства: его состав поставляется миграцией' },
  { code: 'CHANGE_REQUEST', label: 'Ожидающие ведомственные заявки', detail: 'Общую версию справочника выпускает только центральный публикатор НСИ' },
  { code: 'LINK', label: 'Некорректные связи', detail: 'Связи версии ведут на отсутствующие или недействующие элементы целевых справочников' },
];

const publishedAug = v(1, 'published', '2026-08-01', 'nsi-delivery', '2026-08-01');

export const referenceDirectories: ReferenceDirectory[] = [
  {
    code: '001000', title: 'Справка 90', status: 'draft', currentVersion: 1, itemCount: null, centrallyManaged: false,
    versions: [v(1, 'draft', '2026-10-28')], entries: {},
  },
  {
    code: 'activity-types', title: 'Виды деятельности, подлежащие лицензированию', status: 'published', currentVersion: 1, itemCount: null,
    centrallyManaged: true, versions: [publishedAug], entries: { 1: activityTypesEntries }, changeRequestsUnavailable: true,
  },
  {
    code: 'agc-110', title: 'Лицензия на деятельность деятельность по разведке, оценке и геологическому изучению недр', status: 'draft',
    currentVersion: 1, itemCount: null, centrallyManaged: false, versions: [v(1, 'draft', '2026-10-30')], entries: {},
  },
  {
    code: 'agencies', title: 'Государственные ведомства', status: 'approved', currentVersion: 2, itemCount: null, centrallyManaged: true,
    versions: [v(2, 'approved', '2026-11-03', 'nsi-approver', '2026-11-04', 'Актуализация перечня ведомств'), publishedAug],
    entries: { 1: agenciesEntries.filter((e) => e.code !== 'test'), 2: agenciesEntries },
    blockers: centralBlockers, changeRequestsUnavailable: true,
  },
  {
    code: 'benefit-categories', title: 'Льготные категории заявителей', status: 'published', currentVersion: 1, itemCount: null,
    centrallyManaged: true, versions: [publishedAug], entries: {},
  },
  {
    code: 'categories', title: 'Категории услуг', status: 'published', currentVersion: 1, itemCount: null, centrallyManaged: true,
    versions: [publishedAug], entries: {},
  },
  {
    code: 'consent-purposes', title: 'Цели согласий на обработку персональных данных', status: 'published', currentVersion: 1, itemCount: null,
    centrallyManaged: true, versions: [publishedAug], entries: {},
  },
  {
    code: 'districts', title: 'Города и районы Республики Таджикистан', status: 'published', currentVersion: 1, itemCount: null,
    centrallyManaged: true, versions: [publishedAug], entries: {},
  },
  {
    code: 'error-codes', title: 'Каталог кодов ошибок платформы', status: 'published', currentVersion: 1, itemCount: null,
    centrallyManaged: true, versions: [publishedAug], entries: {},
  },
  {
    code: 'production-calendar-tj', title: 'Производственный календарь Республики Таджикистан', status: 'published', currentVersion: 2026,
    itemCount: null, centrallyManaged: true, versions: [v(2026, 'published', '2026-01-02', 'nsi-delivery', '2026-01-02')], entries: {},
  },
  {
    code: 'regions', title: 'Области и города Республики Таджикистан', status: 'published', currentVersion: 1, itemCount: null,
    centrallyManaged: true, versions: [publishedAug], entries: {},
  },
  {
    code: 'registration-offices', title: 'Органы записи актов гражданского состояния', status: 'published', currentVersion: 1,
    itemCount: null, centrallyManaged: true, versions: [publishedAug], entries: {},
  },
  {
    code: 'rejection-reasons', title: 'Причины отказа в оказании услуги', status: 'published', currentVersion: 1, itemCount: null,
    centrallyManaged: true, versions: [publishedAug], entries: {},
  },
  {
    code: 'service-names', title: 'Наименования государственных услуг', status: 'approved', currentVersion: 2, itemCount: null,
    centrallyManaged: true,
    versions: [v(2, 'approved', '2026-11-05', 'nsi-approver', '2026-11-06', 'Новые наименования услуг'), publishedAug],
    entries: {}, blockers: centralBlockers.slice(0, 2),
  },
  {
    code: 'test', title: 'rus', status: 'review', currentVersion: 1, itemCount: null, centrallyManaged: false,
    versions: [v(1, 'review', '2026-11-10', null, null, 'Тестовая версия')], entries: {},
  },
  {
    code: 'test22', title: 'rus', status: 'review', currentVersion: 1, itemCount: null, centrallyManaged: false,
    versions: [v(1, 'review', '2026-11-11', null, null, 'Тестовая версия')], entries: {},
  },
  {
    code: 'ПРАВИТЕЛЬСТВО РЕСПУБЛИКИ ТАДЖИКИСТАН',
    title: 'Лицензия на деятельность деятельность по разведке, оценке и геологическому изучению недр', status: 'draft',
    currentVersion: 1, itemCount: null, centrallyManaged: false, versions: [v(1, 'draft', '2026-11-12')], entries: {},
  },
];

export const referenceSource = 'reference';

/** Queue = working versions (draft / review / approved), newest first. */
export interface ReferenceQueueItem {
  code: string;
  title: string;
  version: number;
  status: 'draft' | 'review' | 'approved';
  updatedAt: string;
  approvedBy: string | null;
  changeReason: string | null;
}

export function buildReferenceQueue(dirs: ReferenceDirectory[]): ReferenceQueueItem[] {
  return dirs
    .flatMap((d) =>
      d.versions
        .filter((ver): ver is ReferenceVersion & { status: ReferenceQueueItem['status'] } =>
          ver.status === 'draft' || ver.status === 'review' || ver.status === 'approved')
        .map((ver) => ({
          code: d.code, title: d.title, version: ver.version, status: ver.status,
          updatedAt: ver.updatedAt, approvedBy: ver.approvedBy, changeReason: ver.changeReason,
        })),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

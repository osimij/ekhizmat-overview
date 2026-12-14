import type { Tone } from '@/components';
import type {
  DocumentStatus, Lang, NotificationChannel, NotificationStatus, Purpose, Scope, VersionState,
} from '@/mocks/templates/types';

/* Russian strings come from web-dev/packages/i18n/messages/ru.json (admin.notificationTemplates / admin.documentTemplates). */

export const notificationStatusLabel: Record<NotificationStatus, string> = {
  DRAFT: 'Черновик', IN_REVIEW: 'На проверке', APPROVED: 'Одобрено', PUBLISHED: 'Опубликовано',
};

export const channelLabel: Record<NotificationChannel, string> = {
  REALTIME: 'В реальном времени', EMAIL: 'Эл. почта', SMS: 'SMS', PUSH: 'Push',
};

export function notificationTone(status: NotificationStatus): Tone {
  if (status === 'PUBLISHED') return 'green';
  if (status === 'IN_REVIEW' || status === 'APPROVED') return 'blue';
  return 'amber';
}

export const documentStatusLabel: Record<DocumentStatus, string> = {
  DRAFT: 'Черновик', PUBLISHED: 'Опубликован', ARCHIVED: 'Выведен из эксплуатации',
};

export const versionStateLabel: Record<VersionState, string> = {
  DRAFT: 'Черновая редакция', IN_REVIEW: 'На согласовании', APPROVED: 'Согласован', PUBLISHED: 'Опубликованная редакция',
};

/** Lifecycle dialogs use the feminine / short forms. */
export const lifecycleStateLabel: Record<VersionState, string> = {
  DRAFT: 'Черновик', IN_REVIEW: 'На согласовании', APPROVED: 'Согласована', PUBLISHED: 'Опубликована',
};

export function documentStatusTone(status: DocumentStatus): Tone {
  if (status === 'PUBLISHED') return 'green';
  if (status === 'ARCHIVED') return 'gray';
  return 'amber';
}

export function versionStateTone(state: VersionState | null): Tone {
  if (state === 'PUBLISHED') return 'green';
  if (state === 'DRAFT' || state === null) return 'amber';
  return 'blue';
}

export const purposeLabel: Record<Purpose, string> = {
  SERVICE_RESULT: 'Результат услуги',
  DECISION_APPROVED: 'Положительное решение',
  DECISION_REJECTED: 'Отрицательное решение',
  PAYMENT_RECEIPT: 'Квитанция об оплате',
  PACKAGE_RECEIPT: 'Расписка о приёме документов',
};

export const scopeLabel: Record<Scope, string> = { SERVICE: 'Услуга', AGENCY: 'Ведомство', PLATFORM: 'Платформа' };

export const UNASSIGNED_HELP =
  'У шаблона нет текущего назначения, и он не участвует в новом подборе. Существующие релизы сохраняют снимки опубликованных версий.';
export const ASSIGNED_HELP =
  'Для назначения нужны цель, совместимая область, тип результата и контракт данных. Владелец не меняется.';

/** «Таджикский» — detail page headings. */
export const langTitle: Record<Lang, string> = { tg: 'Таджикский', ru: 'Русский', en: 'Английский' };
/** «таджикский» — preview / resolve selects. */
export const langLower: Record<Lang, string> = { tg: 'таджикский', ru: 'русский', en: 'английский' };
/** «таджикская разметка» — create / edit dialogs. */
export const langMarkup: Record<Lang, string> = { tg: 'таджикская', ru: 'русская', en: 'английская' };

const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dushanbe' });

/** «2 нояб. 2026 г., 05:00» (Asia/Dushanbe, as captured). */
export function formatDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : dateFormat.format(date);
}

import type { LocalizedTexts, NotificationChannel, NotificationTemplate } from './types';

/** Codes the platform already delivers (create form offers only these). */
export const DELIVERED_NOTIFICATION_CODES = [
  'application.status-changed',
  'payment.confirmed',
  'application.sla-warning',
  'application.sla-breached',
  'application.tint-permit.issued',
] as const;

type Seed = [code: string, channel: NotificationChannel, description: string, updatedAt: string, texts: LocalizedTexts];

const t = (ru: string, tg: string, en: string | null = null): LocalizedTexts => ({ ru, tg, en });

// Figma 138:2 — 19 rows, newest first.
const seeds: Seed[] = [
  ['application.sla-warning.auto-approval', 'REALTIME', 'Приближение срока рассмотрения у дела с автоодобрением по сроку - исполнителю и руководителям', '2026-11-02T00:00:00Z',
    t('Заявление {applicationId}: срок рассмотрения истекает {dueAt}. Если решение не будет подписано, заявление будет одобрено автоматически.',
      'Ариза {applicationId}: мӯҳлати баррасӣ {dueAt} ба охир мерасад. Агар қарор имзо нашавад, ариза худкор тасдиқ мегардад.',
      'Application {applicationId}: review deadline {dueAt}. If no decision is signed, it will be approved automatically.')],
  ['workflow.tint-no-permit-required', 'REALTIME', 'Разрешение на тонировку не требуется (льготный период временного освобождения) - лента личного кабинета', '2026-09-09T00:00:00Z',
    t('По заявлению {applicationId} разрешение на тонировку не требуется: действует льготный период.', 'Барои аризаи {applicationId} иҷозати тонировка лозим нест.')],
  ['workflow.tint-no-permit-required', 'SMS', 'Разрешение на тонировку не требуется (льготный период временного освобождения) - нейтральное SMS', '2026-09-09T00:00:00Z',
    t('eKhizmat: по заявлению {applicationId} разрешение на тонировку не требуется.', 'eKhizmat: барои аризаи {applicationId} иҷозат лозим нест.')],
  ['workflow.result-ready', 'REALTIME', 'Результат услуги готов', '2026-08-25T11:42:00Z',
    t('Результат услуги «{serviceName}» по заявлению {applicationId} готов.', 'Натиҷаи хизматрасонии «{serviceName}» омода аст.')],
  ['workflow.application-rejected', 'REALTIME', 'По заявлению принято решение об отказе', '2026-08-25T11:42:00Z',
    t('По заявлению {applicationId} принято решение об отказе.', 'Оид ба аризаи {applicationId} қарори радкунӣ қабул шуд.')],
  ['workflow.proactive-offer', 'REALTIME', 'Предложение проактивной услуги', '2026-08-25T11:42:00Z',
    t('Вам доступна услуга «{serviceName}». Оформите её в личном кабинете.', 'Хизматрасонии «{serviceName}» барои шумо дастрас аст.')],
  ['workflow.review-reminder', 'REALTIME', 'Напоминание исполнителю', '2026-08-25T11:42:00Z',
    t('{assigneeName}, заявление {applicationId} ожидает рассмотрения до {dueAt}.', '{assigneeName}, ариза {applicationId} то {dueAt} баррасиро интизор аст.')],
  ['workflow.review-escalation', 'REALTIME', 'Эскалация рассмотрения руководителю', '2026-08-25T11:42:00Z',
    t('Заявление {applicationId} не рассмотрено в срок и передано руководителю.', 'Ариза {applicationId} ба роҳбар супорида шуд.')],
  ['workflow.sla-breach', 'REALTIME', 'Нарушение срока рассмотрения', '2026-08-25T11:42:00Z',
    t('Срок рассмотрения заявления {applicationId} нарушен.', 'Мӯҳлати баррасии аризаи {applicationId} вайрон шуд.')],
  ['workflow.tint-permit-ready', 'REALTIME', 'Талон на тонировку оформлен (шаг процесса) - лента личного кабинета', '2026-08-25T00:00:00Z',
    t('Талон на тонировку по заявлению {applicationId} оформлен. Документ: {documentUrl}', 'Талони тонировка барои аризаи {applicationId} омода шуд.')],
  ['workflow.tint-permit-ready', 'SMS', 'Талон на тонировку оформлен (шаг процесса) - нейтральное SMS', '2026-08-25T00:00:00Z',
    t('eKhizmat: талон на тонировку по заявлению {applicationId} оформлен.', 'eKhizmat: талон барои аризаи {applicationId} омода шуд.')],
  ['payment.failed', 'REALTIME', 'Неуспешная оплата - лента личного кабинета плательщика', '2026-08-17T00:00:00Z',
    t('Оплата {amount} по заявлению {applicationId} не прошла. Повторите попытку.', 'Пардохти {amount} барои аризаи {applicationId} анҷом наёфт.')],
  ['application.payment-timeout-warning', 'REALTIME', 'Приближение срока оплаты - предупреждение заявителю о закрытии заявления', '2026-08-17T00:00:00Z',
    t('Оплатите заявление {applicationId} до {dueAt}, иначе оно будет закрыто.', 'Аризаи {applicationId}-ро то {dueAt} пардохт кунед.')],
  ['application.tint-permit.issued', 'REALTIME', 'Талон на тонировку выдан - лента личного кабинета заявителя', '2026-08-03T00:00:00Z',
    t('Талон на тонировку выдан. Скачать: {documentUrl}', 'Талони тонировка дода шуд. Боргирӣ: {documentUrl}', 'Tint permit issued. Download: {documentUrl}')],
  ['application.tint-permit.issued', 'SMS', 'Талон на тонировку выдан - SMS со ссылкой на документ', '2026-08-03T00:00:00Z',
    t('eKhizmat: талон на тонировку выдан. {documentUrl}', 'eKhizmat: талони тонировка дода шуд. {documentUrl}')],
  ['application.status-changed', 'REALTIME', 'Смена статуса заявления - лента личного кабинета заявителя', '2026-01-01T00:00:00Z',
    t('Статус заявления {applicationId} изменён: {status}.', 'Ҳолати аризаи {applicationId} иваз шуд: {status}.', 'Application {applicationId} status changed: {status}.')],
  ['payment.confirmed', 'REALTIME', 'Подтверждение оплаты - лента личного кабинета плательщика', '2026-01-01T00:00:00Z',
    t('Оплата {amount} по заявлению {applicationId} подтверждена.', 'Пардохти {amount} барои аризаи {applicationId} тасдиқ шуд.', 'Payment of {amount} for {applicationId} confirmed.')],
  ['application.sla-warning', 'REALTIME', 'Приближение срока рассмотрения - напоминание исполнителю', '2026-01-01T00:00:00Z',
    t('Срок рассмотрения заявления {applicationId} истекает {dueAt}.', 'Мӯҳлати баррасии аризаи {applicationId} {dueAt} ба охир мерасад.')],
  ['application.sla-breached', 'REALTIME', 'Нарушение срока рассмотрения - эскалация по ведомству', '2026-01-01T00:00:00Z',
    t('Срок рассмотрения заявления {applicationId} в ведомстве {agencyName} нарушен.', 'Мӯҳлати баррасии аризаи {applicationId} вайрон шуд.')],
];

export const notificationTemplatesSeed: NotificationTemplate[] = seeds.map(([code, channel, description, updatedAt, texts], i) => ({
  id: `nt-${String(i + 1).padStart(3, '0')}`,
  code,
  channel,
  agencyCode: null,
  description,
  status: 'PUBLISHED',
  currentVersion: 1,
  lastPublishedVersion: 1,
  optLock: 0,
  updatedAt,
  texts,
  author: 'system-bootstrap',
  submittedBy: null,
  approvedBy: null,
  publishedBy: null,
  reviewComment: null,
  versions: [{ number: 1, status: 'PUBLISHED', updatedAt }],
}));

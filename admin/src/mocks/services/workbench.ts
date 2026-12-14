/** Agency workbench profile (Figma 107:2) — capabilities from the server and i18n block titles. */

export type Localized = { tg: string; ru: string; en: string };
export type BlockId = 'applicant' | 'application' | 'documents' | 'checks' | 'history' | 'decision' | 'actions';

export const blockDefaults: Record<BlockId, { label: string } & Localized> = {
  applicant: { label: 'Заявитель', ru: 'Заявитель', en: 'Applicant', tg: 'Аризадиҳанда' },
  application: { label: 'Заявление', ru: 'Заявление', en: 'Application', tg: 'Ариза' },
  documents: { label: 'Документы', ru: 'Документы', en: 'Documents', tg: 'Ҳуҷҷатҳо' },
  checks: { label: 'Проверки', ru: 'Проверки', en: 'Checks', tg: 'Санҷишҳо' },
  history: { label: 'История', ru: 'История', en: 'History', tg: 'Таърих' },
  decision: { label: 'Решение', ru: 'Решение', en: 'Decision', tg: 'Қарор' },
  actions: { label: 'Действия', ru: 'Действия', en: 'Actions', tg: 'Амалҳо' },
};

export const workbenchCapabilities = {
  blocks: ['applicant', 'application', 'documents', 'checks', 'history', 'decision', 'actions'] as BlockId[],
  mandatoryBlocks: ['applicant', 'application', 'actions'] as BlockId[],
  actions: [
    { id: 'claim', label: 'Взять в работу', restrictable: true },
    { id: 'release', label: 'Освободить заявление', restrictable: false },
    { id: 'assign', label: 'Назначить исполнителя', restrictable: true },
    { id: 'request-clarification', label: 'Запросить уточнение', restrictable: true },
    { id: 'request-info', label: 'Запросить сведения', restrictable: true },
    { id: 'info-received', label: 'Подтвердить получение сведений', restrictable: false },
    { id: 'resume', label: 'Возобновить обработку', restrictable: false },
    { id: 'prepare', label: 'Подготовить решение', restrictable: true },
    { id: 'edit', label: 'Редактировать решение', restrictable: true },
    { id: 'submit-for-signature', label: 'Отправить на подпись', restrictable: true },
    { id: 'withdraw-decision', label: 'Отозвать решение', restrictable: true },
    { id: 'approve', label: 'Согласовать решение', restrictable: true },
    { id: 'return', label: 'Вернуть на доработку', restrictable: true },
  ],
  limits: { maxAllowedFields: 20, maxReasonTemplates: 5 },
};

/** Published decision forms (DecisionFormSelect). */
export const decisionForms = [
  { id: '0b6a1f3e-4c2d-4e8b-9a71-5d3f2c8e1a40', name: 'Решение о регистрации акта гражданского состояния', version: 3 },
  { id: '7e2c9d14-8a5b-4f06-b3e2-1c9a6d0f4b28', name: 'Решение об отказе в предоставлении услуги', version: 2 },
  { id: 'c41f8a2b-6d3e-4970-8b15-2e7a9c0d5f63', name: 'Решение о выдаче лицензии', version: 1 },
];

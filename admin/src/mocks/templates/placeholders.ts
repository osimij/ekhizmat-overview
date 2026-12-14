import type { ContextContract, NotificationPlaceholder } from './types';

/** Figma 142:272 — «Каталог поддерживаемых подстановок · 39» (backend catalog). */
export const knownDocumentPlaceholders: string[] = [
  'agency.address', 'agency.head', 'agency.name',
  'applicant.address', 'applicant.birthDate', 'applicant.email', 'applicant.firstName', 'applicant.fullName',
  'applicant.lastName', 'applicant.middleName', 'applicant.phone', 'applicant.taxId',
  'application.decisionAt', 'application.number', 'application.serviceName', 'application.status', 'application.submittedAt',
  'decision.date', 'decision.number', 'decision.outcome', 'decision.reason',
  'document.issuedAt', 'document.number', 'document.qrCode', 'document.signerName', 'document.signerPosition', 'document.validUntil',
  'form.*',
  'organization.address', 'organization.name', 'organization.taxId',
  'payment.amount', 'payment.paidAt', 'payment.receipt',
  'service.code', 'service.nameEn', 'service.nameRu', 'service.nameTg',
  'today',
];

/** Server-owned values in the catalog (shown as a hint under the token). */
export const serverOwnedPlaceholders = ['document.number', 'document.issuedAt', 'document.qrCode', 'today'];

export const contextContracts: ContextContract[] = [
  {
    ref: 'decision-approved/v2', title: 'Положительное решение', resultType: 'DECISION',
    placeholders: ['applicant.fullName', 'application.number', 'application.serviceName', 'decision.date', 'decision.number', 'document.qrCode', 'document.signerName', 'document.signerPosition', 'agency.name', 'today'],
    verificationPathTemplate: '/verify/{documentId}',
  },
  {
    ref: 'decision-rejected/v2', title: 'Отрицательное решение', resultType: 'DECISION',
    placeholders: ['applicant.fullName', 'application.number', 'application.serviceName', 'decision.date', 'decision.number', 'decision.reason', 'document.signerName', 'agency.name', 'today'],
    verificationPathTemplate: '/verify/{documentId}',
  },
  {
    ref: 'uc-a-certificate/v1', title: 'Справка услуги', resultType: 'CERTIFICATE',
    placeholders: ['applicant.fullName', 'applicant.birthDate', 'applicant.address', 'application.number', 'document.number', 'document.issuedAt', 'document.validUntil', 'document.qrCode', 'agency.name', 'agency.head'],
    verificationPathTemplate: '/verify/{documentId}',
  },
  {
    ref: 'tint-permit/v1', title: 'Талон на тонировку', resultType: 'PERMIT',
    placeholders: ['applicant.fullName', 'applicant.taxId', 'application.number', 'document.number', 'document.issuedAt', 'document.validUntil', 'document.qrCode', 'agency.name'],
    verificationPathTemplate: '/verify/{documentId}',
  },
  {
    ref: 'payment-receipt/v1', title: 'Квитанция об оплате', resultType: 'RECEIPT',
    placeholders: ['applicant.fullName', 'payment.amount', 'payment.paidAt', 'payment.receipt', 'service.nameRu', 'organization.name', 'organization.taxId'],
    verificationPathTemplate: null,
  },
];

/** Builder fixture sets (Figma 143:293 — «Набор тестовых данных»). */
export const fixtureSets: { id: string; values: Record<string, string> }[] = [
  {
    id: 'contract-example',
    values: {
      'agency.name': 'Министерство внутренних дел Республики Таджикистан',
      'agency.address': 'г. Душанбе, ул. Тельмана, 29',
      'agency.head': 'Р. Х. Рахимзода',
      'applicant.fullName': 'Саидов Фаррух Рустамович',
      'applicant.firstName': 'Фаррух',
      'applicant.lastName': 'Саидов',
      'applicant.middleName': 'Рустамович',
      'applicant.birthDate': '14.03.1991',
      'applicant.address': 'г. Душанбе, пр. Рудаки, 84, кв. 12',
      'applicant.taxId': '510012345',
      'applicant.phone': '+992 93 555 12 34',
      'applicant.email': 'f.saidov@example.tj',
      'application.number': 'A-2026-000176',
      'application.serviceName': 'Справка с места жительства',
      'application.submittedAt': '10.11.2026',
      'application.decisionAt': '12.11.2026',
      'application.status': 'Исполнено',
      'decision.date': '12.11.2026',
      'decision.number': 'Р-0412',
      'decision.outcome': 'Положительное',
      'decision.reason': 'Представлен неполный пакет документов',
      'document.number': 'D-2026-004512',
      'document.issuedAt': '12.11.2026',
      'document.validUntil': '12.11.2027',
      'document.signerName': 'А. К. Каримов',
      'document.signerPosition': 'Начальник отдела',
      'organization.name': 'ООО «Пример»',
      'organization.address': 'г. Худжанд, ул. Ленина, 3',
      'organization.taxId': '020045678',
      'payment.amount': '120,00 сомони',
      'payment.paidAt': '10.11.2026 14:32',
      'payment.receipt': 'QR-778812',
      'service.code': '000176',
      'service.nameRu': 'Справка с места жительства',
      'service.nameTg': 'Маълумотнома аз ҷои истиқомат',
      'service.nameEn': 'Residence certificate',
      today: '15.11.2026',
    },
  },
  { id: 'minimal', values: { 'applicant.fullName': 'Иванов Иван', today: '15.11.2026' } },
];

/** Placeholders the notification service fills per delivered event. */
export const notificationPlaceholders: NotificationPlaceholder[] = [
  { name: 'applicationId', description: 'Номер заявления', personal: false },
  { name: 'serviceName', description: 'Название услуги', personal: false },
  { name: 'status', description: 'Новый статус заявления', personal: false },
  { name: 'dueAt', description: 'Срок рассмотрения', personal: false },
  { name: 'amount', description: 'Сумма платежа', personal: false },
  { name: 'documentUrl', description: 'Ссылка на документ', personal: false },
  { name: 'agencyName', description: 'Ведомство', personal: false },
  { name: 'applicantName', description: 'ФИО заявителя', personal: true },
  { name: 'applicantPhone', description: 'Телефон заявителя', personal: true },
  { name: 'assigneeName', description: 'Исполнитель', personal: true },
];

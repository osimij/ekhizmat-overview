import type { BuilderSource, DocumentTemplate, DocumentVersion, LocalizedTexts, Purpose, Scope, VersionState } from './types';

/** Demo session user (agency «mvd», editor + approver + publisher). Matches the author id shown in Figma 142:2. */
export const demoUser = {
  id: '6b8691ec-aaa1-4175-80d4-1f589b044e0d',
  agencyCode: 'mvd',
};

export const PREVIEW_MAX_VALUES = 200;
export const PREVIEW_MAX_VALUE_LENGTH = 4096;
export const REWORK_COMMENT_MAX = 1024;
export const MARKUP_MAX = 262_144;

const printStyle = (o = 'portrait', m = '20mm 15mm 20mm 15mm') => `<style>/*ekh-print:2*/@page{size:A4 ${o};margin:${m}}</style>`;

function version(
  number: number,
  state: VersionState,
  body: LocalizedTexts,
  extra: Partial<DocumentVersion> & { createdAt: string },
): DocumentVersion {
  return {
    number,
    state,
    author: extra.author ?? 'a.karimov',
    submittedBy: extra.submittedBy ?? null,
    approvedBy: extra.approvedBy ?? null,
    createdAt: extra.createdAt,
    publishedAt: extra.publishedAt ?? null,
    locales: (Object.keys(body) as (keyof LocalizedTexts)[]).filter((l) => body[l]),
    reworkComment: extra.reworkComment ?? null,
    source: extra.source ?? null,
    body,
  };
}

function base(p: Partial<DocumentTemplate> & Pick<DocumentTemplate, 'id' | 'code' | 'nameRu' | 'versions' | 'createdAt' | 'updatedAt'>): DocumentTemplate {
  const current = p.versions[p.versions.length - 1]!;
  const published = [...p.versions].reverse().find((v) => v.state === 'PUBLISHED');
  return {
    nameTg: p.nameRu,
    nameEn: null,
    shared: false,
    agencyCode: 'mvd',
    purpose: null,
    scope: null,
    assignmentKey: null,
    resultType: null,
    serviceId: null,
    contractRef: null,
    status: published ? 'PUBLISHED' : 'DRAFT',
    currentVersion: current.number,
    currentVersionState: current.state,
    lastPublishedVersion: published?.number ?? null,
    optLock: 1,
    historicalRenderAllowed: false,
    ...p,
  };
}

function assignment(purpose: Purpose, scope: Scope, serviceId: string | null, resultType: string, contractRef: string, agency?: string) {
  return {
    purpose, scope, serviceId, resultType, contractRef,
    assignmentKey: scope === 'SERVICE' ? `SERVICE:${serviceId}:${purpose}` : `${scope}:${agency ?? 'platform'}:${purpose}`,
  };
}

const serviceUuid = (n: number) => `3fa85f64-5717-4562-b3fc-${String(n).padStart(12, '0')}`;

/* ---------- Structured sources ---------- */

const qaSource: BuilderSource = {
  schemaVersion: 1,
  page: { size: 'A4', orientation: 'PORTRAIT', marginsMm: { top: 20, right: 15, bottom: 20, left: 15 } },
  locales: { ru: { body: [{ id: 'n-qa-1', kind: 'heading', level: 1, text: 'QA-615 Проверка компилятора' }] } },
};

const builderCheckSource: BuilderSource = {
  schemaVersion: 1,
  page: { size: 'A4', orientation: 'PORTRAIT', marginsMm: { top: 20, right: 15, bottom: 20, left: 15 } },
  locales: {
    ru: {
      header: [{ id: 'n-bc-0', kind: 'data', path: 'agency.name', formatter: 'text', required: true }],
      body: [
        { id: 'n-bc-1', kind: 'heading', level: 1, text: 'Справка' },
        { id: 'n-bc-2', kind: 'paragraph', text: 'Настоящая справка выдана заявителю:' },
        { id: 'n-bc-3', kind: 'data', path: 'applicant.fullName', formatter: 'text', required: true },
        { id: 'n-bc-4', kind: 'signature', title: 'Начальник отдела', namePath: 'document.signerName' },
      ],
      footer: [{ id: 'n-bc-5', kind: 'pageNumber', align: 'center', format: 'PAGE_OF_TOTAL' }],
    },
  },
};

const tintSource: BuilderSource = {
  schemaVersion: 1,
  page: { size: 'A4', orientation: 'PORTRAIT', marginsMm: { top: 20, right: 15, bottom: 20, left: 15 } },
  locales: {
    ru: {
      body: [
        { id: 'n-tp-1', kind: 'heading', level: 1, text: 'Талон на тонировку' },
        { id: 'n-tp-2', kind: 'paragraph', text: 'Владелец транспортного средства:' },
        { id: 'n-tp-3', kind: 'data', path: 'applicant.fullName', formatter: 'text', required: true },
        { id: 'n-tp-4', kind: 'paragraph', text: 'Действителен до {{document.validUntil}}' },
        { id: 'n-tp-5', kind: 'verificationQr' },
      ],
    },
    tg: {
      body: [
        { id: 'n-tp-6', kind: 'heading', level: 1, text: 'Талони тонировка' },
        { id: 'n-tp-7', kind: 'data', path: 'applicant.fullName', formatter: 'text', required: true },
      ],
    },
  },
};

/* ---------- Legacy HTML bodies ---------- */

const rejectedBody = (code: string): LocalizedTexts => ({
  tg: `${printStyle()}\n<h1>Қарори радкунӣ</h1>\n<p>Ариза № {{application.number}} оид ба хизматрасонии ${code} рад карда шуд.</p>\n<p>Сабаб: {{decision.reason}}</p>`,
  ru: `${printStyle()}\n<h1>Решение об отказе</h1>\n<p>Заявитель: {{applicant.fullName}}</p>\n<p>Заявление № {{application.number}} по услуге ${code} отклонено.</p>\n<p>Причина: {{decision.reason}}</p>\n<p>Дата решения: {{decision.date}}</p>`,
  en: null,
});

const approvedBody = (code: string): LocalizedTexts => ({
  tg: `${printStyle()}\n<h1>Қарори мусбат</h1>\n<p>Ариза № {{application.number}} оид ба хизматрасонии ${code} қабул шуд.</p>`,
  ru: `${printStyle()}\n<h1>Положительное решение</h1>\n<p>Заявитель: {{applicant.fullName}}</p>\n<p>По заявлению № {{application.number}} по услуге ${code} принято положительное решение.</p>\n<p>Номер решения: {{decision.number}} от {{decision.date}}</p>\n<p>{{document.signerPosition}} {{document.signerName}}</p>`,
  en: null,
});

function decision(n: number, kind: 'rejected' | 'approved', agency: string, at: string): DocumentTemplate {
  const code = String(n).padStart(6, '0');
  const rejected = kind === 'rejected';
  const body = rejected ? rejectedBody(code) : approvedBody(code);
  return base({
    id: `dt-${code}-${kind}`,
    code: `${code}-decision-${kind}`,
    nameRu: rejected ? `Отказ по услуге ${code}` : `Положительное решение по услуге ${code}`,
    nameTg: rejected ? `Радкунӣ оид ба хизматрасонии ${code}` : `Қарори мусбат оид ба хизматрасонии ${code}`,
    agencyCode: agency,
    ...assignment(rejected ? 'DECISION_REJECTED' : 'DECISION_APPROVED', 'SERVICE', serviceUuid(n), 'DECISION', rejected ? 'decision-rejected/v2' : 'decision-approved/v2'),
    createdAt: at,
    updatedAt: at,
    versions: [version(1, 'PUBLISHED', body, { createdAt: at, publishedAt: at, author: 'service-bootstrap', submittedBy: 'service-bootstrap', approvedBy: 'b.nazarov' })],
  });
}

/* ---------- Seed (Figma 141:2, newest first) ---------- */

const head: DocumentTemplate[] = [
  base({
    id: 'e1761117-308c-4f96-b051-bbaf67120764',
    code: 'qa-615-ub-be-08',
    nameTg: 'QA-615 санҷиши компилятор',
    nameRu: 'QA-615 проверка компилятора',
    nameEn: 'QA-615 compiler check',
    optLock: 3,
    createdAt: '2026-11-11T10:12:00Z',
    updatedAt: '2026-11-11T10:15:00Z',
    versions: [
      version(1, 'DRAFT', { tg: null, ru: `${printStyle()}\n<h1>QA-615 Проверка компилятора</h1>`, en: null }, {
        createdAt: '2026-11-11T10:12:00Z', author: demoUser.id, source: qaSource,
      }),
    ],
  }),
  base({
    id: 'b7c1e5d0-1105-4848-9a40-104840000001',
    code: 'builder-check-1105-104840',
    nameTg: 'Санҷиши конструктор 1105-104840',
    nameRu: 'Проверка конструктора 1105-104840',
    agencyCode: 'agc-091',
    ...assignment('SERVICE_RESULT', 'SERVICE', serviceUuid(1105), 'CERTIFICATE', 'uc-a-certificate/v1'),
    createdAt: '2026-11-05T18:40:00Z',
    updatedAt: '2026-11-05T18:45:00Z',
    versions: [
      version(1, 'PUBLISHED', {
        tg: null,
        ru: `${printStyle()}\n<header><p>{{agency.name}}</p></header>\n<h1>Справка</h1>\n<p>Настоящая справка выдана заявителю:</p>\n<p>{{applicant.fullName}}</p>\n<div class="signature"><p>Начальник отдела</p><p>{{document.signerName}}</p></div>`,
        en: null,
      }, { createdAt: '2026-11-05T18:40:00Z', publishedAt: '2026-11-05T18:45:00Z', author: 'b.nazarov', approvedBy: 's.alieva', source: builderCheckSource }),
    ],
  }),
  base({
    id: 'c0a8e176-0000-4176-8000-000000000176',
    code: '000176-residence-certificate',
    nameTg: 'Маълумотнома аз ҷои истиқомат',
    nameRu: 'Справка с места жительства',
    nameEn: 'Residence certificate',
    createdAt: '2026-11-02T05:50:00Z',
    updatedAt: '2026-11-02T05:54:00Z',
    versions: [
      version(1, 'DRAFT', {
        tg: `${printStyle()}\n<h1>Маълумотнома аз ҷои истиқомат</h1>\n<p>{{applicant.fullName}} дар суроғаи {{applicant.address}} истиқомат мекунад.</p>`,
        ru: `${printStyle()}\n<h1>Справка с места жительства</h1>\n<p>Дана {{applicant.fullName}}, {{applicant.birthDate}} г. р., в том, что он(а) зарегистрирован(а) по адресу: {{applicant.address}}.</p>\n<p>Справка выдана {{document.issuedAt}} для предъявления по месту требования.</p>\n<p>{{agency.head}}</p>`,
        en: null,
      }, { createdAt: '2026-11-02T05:50:00Z', author: demoUser.id }),
    ],
  }),
  decision(46, 'rejected', 'agc-104', '2026-10-23T12:24:00Z'),
  decision(46, 'approved', 'agc-104', '2026-10-23T12:24:00Z'),
];

const tail: DocumentTemplate[] = [];
for (let n = 710; tail.length < 15; n--) {
  tail.push(decision(n, 'rejected', 'agc-125', '2026-10-23T12:23:00Z'));
  if (tail.length < 15) tail.push(decision(n, 'approved', 'agc-125', '2026-10-23T12:23:00Z'));
}

/* Lifecycle examples (mvd-owned so the demo user can act on them). */
const lifecycle: DocumentTemplate[] = [
  base({
    id: 'd4f0a177-0000-4177-8000-000000000177',
    code: '000177-tint-permit',
    nameTg: 'Талони тонировка',
    nameRu: 'Талон на тонировку',
    nameEn: 'Tint permit',
    ...assignment('SERVICE_RESULT', 'SERVICE', serviceUuid(177), 'PERMIT', 'tint-permit/v1'),
    createdAt: '2026-10-20T06:00:00Z',
    updatedAt: '2026-10-22T09:30:00Z',
    optLock: 5,
    versions: [
      version(1, 'IN_REVIEW', {
        tg: `${printStyle()}\n<h1>Талони тонировка</h1>\n<p>{{applicant.fullName}}</p>`,
        ru: `${printStyle()}\n<h1>Талон на тонировку</h1>\n<p>Владелец транспортного средства:</p>\n<p>{{applicant.fullName}}</p>\n<p>Действителен до {{document.validUntil}}</p>`,
        en: null,
      }, { createdAt: '2026-10-20T06:00:00Z', author: 'a.karimov', submittedBy: 'a.karimov', source: tintSource }),
    ],
  }),
  base({
    id: 'a9b2c178-0000-4178-8000-000000000178',
    code: 'mvd-payment-receipt',
    nameTg: 'Квитансияи пардохт',
    nameRu: 'Квитанция об оплате МВД',
    ...assignment('PAYMENT_RECEIPT', 'AGENCY', null, 'RECEIPT', 'payment-receipt/v1', 'mvd'),
    createdAt: '2026-10-18T04:00:00Z',
    updatedAt: '2026-10-21T07:10:00Z',
    optLock: 7,
    versions: [
      version(1, 'APPROVED', {
        tg: `${printStyle()}\n<h1>Квитансия</h1>\n<p>Маблағ: {{payment.amount}}</p>`,
        ru: `${printStyle()}\n<h1>Квитанция об оплате</h1>\n<p>Плательщик: {{applicant.fullName}}</p>\n<p>Сумма: {{payment.amount}}</p>\n<p>Дата оплаты: {{payment.paidAt}}</p>\n<p>Номер квитанции: {{payment.receipt}}</p>`,
        en: null,
      }, { createdAt: '2026-10-18T04:00:00Z', author: 'a.karimov', submittedBy: 'a.karimov', approvedBy: 's.alieva' }),
    ],
  }),
  base({
    id: 'f150c150-0000-4150-8000-000000000150',
    code: '000150-tint-permit-issued',
    nameTg: 'Талони тонировка (додашуда)',
    nameRu: 'Талон на тонировку (выданный)',
    ...assignment('SERVICE_RESULT', 'SERVICE', serviceUuid(150), 'PERMIT', 'tint-permit/v1'),
    createdAt: '2026-08-01T05:00:00Z',
    updatedAt: '2026-08-03T00:00:00Z',
    optLock: 4,
    versions: [
      version(1, 'PUBLISHED', {
        tg: `${printStyle()}\n<h1>Талони тонировка</h1>\n<p>{{applicant.fullName}}</p>`,
        ru: `${printStyle()}\n<h1>Талон на тонировку</h1>\n<p>Владелец транспортного средства:</p>\n<p>{{applicant.fullName}}</p>\n<p>Действителен до {{document.validUntil}}</p>\n<p>{{document.qrCode}}</p>`,
        en: null,
      }, { createdAt: '2026-08-01T05:00:00Z', publishedAt: '2026-08-03T00:00:00Z', author: 'a.karimov', approvedBy: 's.alieva', source: tintSource }),
    ],
  }),
  base({
    id: 'e0e0a001-0000-4001-8000-0000000000aa',
    code: 'platform-package-receipt',
    nameTg: 'Расиди қабули ҳуҷҷатҳо',
    nameRu: 'Расписка о приёме документов',
    nameEn: 'Package receipt',
    shared: true,
    agencyCode: null,
    ...assignment('PACKAGE_RECEIPT', 'PLATFORM', null, 'RECEIPT', 'payment-receipt/v1'),
    createdAt: '2026-06-01T05:00:00Z',
    updatedAt: '2026-06-02T05:00:00Z',
    versions: [
      version(1, 'PUBLISHED', {
        tg: `${printStyle()}\n<h1>Расид</h1>\n<p>{{applicant.fullName}}</p>`,
        ru: `${printStyle()}\n<h1>Расписка о приёме документов</h1>\n<p>Заявитель: {{applicant.fullName}}</p>\n<p>Заявление № {{application.number}} от {{application.submittedAt}}</p>`,
        en: `${printStyle()}\n<h1>Package receipt</h1>\n<p>{{applicant.fullName}}</p>`,
      }, { createdAt: '2026-06-01T05:00:00Z', publishedAt: '2026-06-02T05:00:00Z', author: 'platform-admin', approvedBy: 'platform-admin' }),
    ],
  }),
  {
    ...base({
      id: 'a7c00099-0000-4099-8000-000000000099',
      code: '000099-old-certificate',
      nameRu: 'Справка (устаревший шаблон)',
      nameTg: 'Маълумотнома (кӯҳна)',
      createdAt: '2025-12-01T05:00:00Z',
      updatedAt: '2026-03-10T05:00:00Z',
      versions: [
        version(1, 'PUBLISHED', { tg: `${printStyle()}\n<h1>Маълумотнома</h1>`, ru: `${printStyle()}\n<h1>Справка</h1>\n<p>{{applicant.fullName}}</p>`, en: null }, {
          createdAt: '2025-12-01T05:00:00Z', publishedAt: '2025-12-02T05:00:00Z', author: 'a.karimov', approvedBy: 's.alieva',
        }),
      ],
    }),
    status: 'ARCHIVED',
    historicalRenderAllowed: true,
  },
];

const rest: DocumentTemplate[] = [decision(703, 'approved', 'agc-125', '2026-10-23T12:23:00Z')];
const total = 80 - head.length - tail.length - lifecycle.length;
for (let n = 702; rest.length < total; n--) {
  rest.push(decision(n, 'rejected', 'agc-125', '2026-10-23T12:22:00Z'));
  if (rest.length < total) rest.push(decision(n, 'approved', 'agc-125', '2026-10-23T12:22:00Z'));
}

export const documentTemplatesSeed: DocumentTemplate[] = [...head, ...tail, ...lifecycle, ...rest];

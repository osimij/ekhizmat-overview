/** Shared types for the «Шаблоны» section (notification + document templates). */

export type Lang = 'tg' | 'ru' | 'en';
export const LANGS: Lang[] = ['tg', 'ru', 'en'];

/* ---------- Notification templates ---------- */

export type NotificationStatus = 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'PUBLISHED';
export type NotificationChannel = 'REALTIME' | 'EMAIL' | 'SMS' | 'PUSH';

export const NOTIFICATION_STATUSES: NotificationStatus[] = ['DRAFT', 'IN_REVIEW', 'APPROVED', 'PUBLISHED'];
export const NOTIFICATION_CHANNELS: NotificationChannel[] = ['REALTIME', 'EMAIL', 'SMS', 'PUSH'];

export type LocalizedTexts = Record<Lang, string | null>;

export interface NotificationVersion {
  number: number;
  status: NotificationStatus;
  updatedAt: string | null;
}

export interface NotificationTemplate {
  id: string;
  code: string;
  channel: NotificationChannel;
  /** null → platform template */
  agencyCode: string | null;
  description: string | null;
  status: NotificationStatus;
  currentVersion: number;
  lastPublishedVersion: number | null;
  optLock: number;
  updatedAt: string;
  texts: LocalizedTexts;
  author: string | null;
  submittedBy: string | null;
  approvedBy: string | null;
  publishedBy: string | null;
  reviewComment: string | null;
  versions: NotificationVersion[];
}

export interface NotificationPlaceholder {
  name: string;
  description: string;
  /** Personal data — blocked for SMS / PUSH. */
  personal: boolean;
}

/* ---------- Document templates ---------- */

export type DocumentStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type VersionState = 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'PUBLISHED';
export type Purpose = 'SERVICE_RESULT' | 'DECISION_APPROVED' | 'DECISION_REJECTED' | 'PAYMENT_RECEIPT' | 'PACKAGE_RECEIPT';
export type Scope = 'SERVICE' | 'AGENCY' | 'PLATFORM';

export const DOCUMENT_STATUSES: DocumentStatus[] = ['DRAFT', 'PUBLISHED', 'ARCHIVED'];
export const VERSION_STATES: VersionState[] = ['DRAFT', 'IN_REVIEW', 'APPROVED', 'PUBLISHED'];
export const PURPOSES: Purpose[] = ['SERVICE_RESULT', 'DECISION_APPROVED', 'DECISION_REJECTED', 'PAYMENT_RECEIPT', 'PACKAGE_RECEIPT'];

export function scopesFor(purpose: Purpose | '' | null): Scope[] {
  if (!purpose) return [];
  return purpose === 'PAYMENT_RECEIPT' || purpose === 'PACKAGE_RECEIPT' ? ['AGENCY', 'PLATFORM'] : ['SERVICE'];
}

export interface DocumentVersion {
  number: number;
  state: VersionState;
  author: string;
  submittedBy: string | null;
  approvedBy: string | null;
  createdAt: string;
  publishedAt: string | null;
  locales: Lang[];
  reworkComment: string | null;
  /** Structured builder source of this version (null → legacy HTML). */
  source: BuilderSource | null;
  body: LocalizedTexts;
}

export interface DocumentTemplate {
  id: string;
  code: string;
  nameTg: string;
  nameRu: string;
  nameEn: string | null;
  shared: boolean;
  agencyCode: string | null;
  purpose: Purpose | null;
  scope: Scope | null;
  assignmentKey: string | null;
  resultType: string | null;
  serviceId: string | null;
  contractRef: string | null;
  status: DocumentStatus;
  currentVersion: number;
  currentVersionState: VersionState;
  lastPublishedVersion: number | null;
  optLock: number;
  createdAt: string;
  updatedAt: string;
  historicalRenderAllowed: boolean;
  versions: DocumentVersion[];
}

/* ---------- Document builder (STRUCTURED_V1) ---------- */

export type NodeKind = 'paragraph' | 'heading' | 'data' | 'pageBreak' | 'pageNumber' | 'signature' | 'verificationQr';
export const NODE_KINDS: NodeKind[] = ['paragraph', 'heading', 'data', 'pageBreak', 'pageNumber', 'signature', 'verificationQr'];

export type Formatter = 'text' | 'date' | 'number' | 'money';
export type Align = 'left' | 'center' | 'right';

export interface BuilderNode {
  id: string;
  kind: NodeKind;
  text?: string;
  level?: number;
  path?: string;
  formatter?: Formatter;
  required?: boolean;
  title?: string;
  namePath?: string;
  align?: Align;
  format?: 'PAGE' | 'PAGE_OF_TOTAL';
}

export type Section = 'header' | 'body' | 'footer';

export interface BuilderSource {
  schemaVersion: 1;
  page: { size: 'A4'; orientation: 'PORTRAIT' | 'LANDSCAPE'; marginsMm: { top?: number; right?: number; bottom?: number; left?: number } };
  locales: Partial<Record<Lang, Partial<Record<Section, BuilderNode[]>>>>;
}

export interface ContextContract {
  ref: string;
  title: string;
  resultType: string;
  placeholders: string[];
  verificationPathTemplate: string | null;
}

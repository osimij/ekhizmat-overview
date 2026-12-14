/** Types for the service / form builder (Конструктор) prototype. Mirrors web-dev service-builder/types.ts. */

export type BuilderKind = 'service' | 'form';
export type StageId = 'confirm' | 'fields' | 'delivery' | 'review' | 'checks' | 'route' | 'issue';
export type Locale = 'tj' | 'ru' | 'en';
export type LocalizedText = { tj: string; ru: string; en: string };

export type FieldType =
  | 'text' | 'textarea' | 'number' | 'email' | 'phone' | 'time'
  | 'select' | 'multi-select' | 'checkboxes' | 'conditional-select' | 'segment'
  | 'date' | 'file' | 'address' | 'source' | 'consent' | 'fragment'
  | 'static-text' | 'divider' | 'group' | 'columns' | 'tabs' | 'repeat-group' | 'input-table';

export type FieldOption = { value: string; label: LocalizedText };

export type BuilderField = {
  id: string;
  key: string;
  type: FieldType;
  label: LocalizedText;
  placeholder: LocalizedText;
  help: LocalizedText;
  required: boolean;
  options: FieldOption[];
  /** Registry source for `source` fields. */
  source?: string;
  /** Wizard step key the field sits on. */
  step?: string;
};

export type ConfirmationFieldId = 'applicant' | 'registeredAddress' | 'family' | 'passport' | 'income' | 'organization';

export type FormStep = { key: string; title: LocalizedText };
export type FormLayout = { display: 'single' | 'wizard'; steps: FormStep[] };

/** Form lifecycle (formLifecycle.* in the original): draft → review → approved → published. */
export type FormLifecycle = 'draft' | 'review' | 'approved' | 'published';

export type ServerRule = { id: string; kind: 'requiredWhen' | 'compareFields'; field: string };

export type FormVersion = {
  version: number;
  status: 'draft' | 'inReview' | 'approved' | 'published' | 'archived';
  changedAt: string;
  actor: string;
  note?: string;
};

/** The editable "document" of the builder: everything undo/redo and the dirty check cover. */
export type BuilderDraft = {
  names: LocalizedText;
  fields: BuilderField[];
  layout: FormLayout;
  confirmationFields: ConfirmationFieldId[];
  rules: ServerRule[];
  /** fieldId → dictionary code ('' = manual options) for select fields. */
  sources: Record<string, string>;
};

export type ServiceDetails = {
  agencyCode: string;
  category: string;
  portalCategory: string;
  audience: string;
  processRef: string;
  typicality: string;
  rollout: number;
  description: LocalizedText;
  requirements: LocalizedText;
  documents: LocalizedText;
  instructions: LocalizedText;
  tariff: {
    amount: number;
    currency: string;
    model: string;
    paymentDays: number;
    version: number;
    createdAt: string;
    author: string;
    comment: string;
  };
  regulation: {
    termDays: number;
    documents: { tg: string; ru: string };
    refusalGrounds: { tg: string; ru: string };
  };
  route: {
    slaHours: number;
    routingJson: string;
    fourEyes: boolean;
    batchOps: { distribute: boolean; claim: boolean; export: boolean; requeue: boolean };
  };
  nsiCheckedAt: string;
};

export type BuilderRecord = {
  id: string;
  kind: BuilderKind;
  /** True for "new" records (empty builder, 112:2 / 124:2). */
  isNew: boolean;
  status: 'active' | 'draft';
  lifecycle: FormLifecycle;
  /** Published service owned by another agency (foreign-agency projection) → read-only. */
  foreignAgency: boolean;
  /** "Форма загружена, но её структура не поддерживается…" */
  unsupportedForm: boolean;
  /** The form has been saved at least once (enables the more-actions menu). */
  savedForm: boolean;
  draft: BuilderDraft;
  versions: FormVersion[];
  service?: ServiceDetails;
};

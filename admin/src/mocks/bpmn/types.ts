/** Shared shapes for low-code process (BPMN) and decision (DMN) definitions. */
export type DefinitionKind = 'process' | 'decision';

export type VersionState =
  | 'DRAFT'
  | 'IN_REVIEW'
  | 'APPROVED'
  | 'PUBLISHING'
  | 'PUBLISHED'
  | 'FAILED'
  | 'SUPERSEDED';

export type ValidationIssue = {
  severity: 'ERROR' | 'WARNING';
  code: string;
  message: string;
  nodeId?: string | null;
  nodeName?: string | null;
};

export type ValidationReport = { valid: boolean; storable: boolean; issues: ValidationIssue[] };

export type Deployment = {
  operationId: string;
  engine: string;
  deploymentId: string;
  engineDefinitionId: string;
  engineVersion: number;
  deployedAt: string;
  sourceDigest: string;
  workerContractDigest: string;
};

export type VersionSeed = {
  versionNumber: number;
  state: VersionState;
  changeNote: string | null;
  reviewNote?: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  deployment: Deployment | null;
  deploymentError?: string;
};

export type DefinitionSeed = {
  definitionKey: string;
  title: string;
  description: string | null;
  ownerTenant: string | null;
  createdBy: string;
  createdAt: string;
  updatedBy: string;
  updatedAt: string;
  versions: VersionSeed[];
};

export type DefinitionVersion = VersionSeed & { source: string; report: ValidationReport };

export type Definition = Omit<DefinitionSeed, 'versions'> & {
  kind: DefinitionKind;
  versions: DefinitionVersion[];
};

import { useState } from 'react';
import { Button, Modal, StatusPill, Textarea } from '@/components';
import type { Definition, DefinitionVersion, ValidationReport as Report } from '@/mocks/bpmn/types';
import type { Copy } from '../model/copy';
import { formatDateTime } from '../model/format';
import { runLifecycle, type LifecycleAction } from '../model/store';
import { Fold, KeyValues, Notice, SubSection } from './Section';

/** Figma 129:231 — "Отчёт проверки". */
export function ValidationReportSection({ report, copy }: { report: Report; copy: Copy }) {
  const t = copy.versionDetail.report;
  return (
    <SubSection
      title={t.title}
      description={copy.versionDetail.reportDescription}
      aside={
        <StatusPill tone={report.valid ? 'green' : report.storable ? 'amber' : 'gray'}>
          {report.valid ? t.valid : report.storable ? t.invalid : t.notStorable}
        </StatusPill>
      }
    >
      <ReportIssues report={report} copy={copy} />
    </SubSection>
  );
}

export function ReportIssues({ report, copy }: { report: Report; copy: Copy }) {
  const t = copy.versionDetail.report;
  if (report.issues.length === 0) return <p className="pt-1 text-13 text-ink-3">{t.noIssues}</p>;
  return (
    <ul className="flex flex-col gap-2 pt-3">
      {report.issues.map((issue, i) => (
        <li key={`${issue.code}:${i}`} className="flex flex-col gap-0.5 rounded-14 bg-field-on-panel px-4 py-3">
          <b className={issue.severity === 'ERROR' ? 'text-13 font-medium text-red-ink' : 'text-13 font-medium text-amber'}>
            {issue.severity}: {issue.code}
          </b>
          <span className="text-13 text-ink">{issue.message}</span>
          {issue.nodeId && <small className="text-12 text-ink-3">{t.node(issue.nodeName ?? issue.nodeId)}</small>}
        </li>
      ))}
    </ul>
  );
}

/**
 * Figma 129:244 — "Развёртывание процесса". Hidden while a version was never deployed; folded
 * unless something is happening (publishing) or went wrong (failed).
 */
export function DeploymentSection({ version, copy }: { version: DefinitionVersion; copy: Copy }) {
  const t = copy.versionDetail.deployment;
  const publishing = version.state === 'PUBLISHING';
  const failed = version.state === 'FAILED';
  const dep = version.deployment;
  if (!publishing && !failed && !dep) return null;
  const val = (v: string | number | undefined) => (v === undefined || v === '' ? t.unknown : String(v));

  return (
    <Fold
      title={copy.versionDetail.deploymentTitle}
      hint={publishing || failed ? undefined : `${val(dep?.engine)} · ${formatDateTime(dep?.deployedAt) ?? t.unknown}`}
      defaultOpen={publishing || failed}
      aside={publishing ? <StatusPill tone="blue">{t.publishing}</StatusPill> : failed ? <StatusPill tone="red">{t.failed}</StatusPill> : null}
    >
      <div aria-live={publishing ? 'polite' : undefined}>
        {publishing && <p className="px-5 pt-4 text-13 text-ink-2">{t.publishingDescription}</p>}
        {failed && <div className="px-5 pt-4"><Notice tone="red" role="alert">{version.deploymentError ?? t.errorUnknown}</Notice></div>}
        <KeyValues
          rows={[
            { label: t.engine, value: val(dep?.engine) },
            { label: t.deployedAt, value: formatDateTime(dep?.deployedAt) ?? t.unknown },
            { label: t.version, value: val(dep?.engineVersion) },
            { label: t.operationId, value: val(dep?.operationId), mono: true },
            { label: t.id, value: val(dep?.deploymentId), mono: true },
            { label: t.definitionId, value: val(dep?.engineDefinitionId), mono: true },
            { label: t.sourceDigest, value: val(dep?.sourceDigest), mono: true },
            { label: t.workerContractDigest, value: val(dep?.workerContractDigest), mono: true },
          ]}
        />
      </div>
    </Fold>
  );
}

/**
 * Submit → approve → publish, or return to draft (live app: *LifecycleActions), as header buttons.
 * The prototype user holds every role, so the four-eyes rule is not simulated.
 */
export function LifecycleActions({
  definition, version, copy, onDone,
}: { definition: Definition; version: DefinitionVersion; copy: Copy; onDone: (message: string) => void }) {
  const t = copy.versionDetail.lifecycle;
  const [action, setAction] = useState<LifecycleAction | null>(null);
  const [reason, setReason] = useState('');
  const s = version.state;
  const canSubmit = s === 'DRAFT';
  const canApprove = s === 'IN_REVIEW';
  const canReturn = s === 'IN_REVIEW' || s === 'APPROVED';
  const canPublish = s === 'APPROVED' || s === 'FAILED';
  if (!canSubmit && !canApprove && !canReturn && !canPublish) return null;
  const blocked = !version.report.valid ? t.validationBlocked : undefined;

  function confirm() {
    if (!action) return;
    runLifecycle(definition.kind, definition.definitionKey, version.versionNumber, action, reason.trim());
    onDone(t.success[action]);
    setAction(null);
    setReason('');
  }

  return (
    <>
      {canReturn && <Button size="sm" variant="secondary" onClick={() => setAction('return')}>{t.returnLabel}</Button>}
      {canSubmit && <Button size="sm" disabled={!!blocked} title={blocked} onClick={() => setAction('submit')}>{t.submitLabel}</Button>}
      {canApprove && <Button size="sm" onClick={() => setAction('approve')}>{t.approveLabel}</Button>}
      {canPublish && (
        <Button size="sm" disabled={!!blocked} title={blocked} onClick={() => setAction('publish')}>
          {s === 'FAILED' ? t.retryLabel : t.publishLabel}
        </Button>
      )}

      <Modal
        open={action !== null}
        onClose={() => { setAction(null); setReason(''); }}
        width={560}
        title={action ? t.confirmTitle[action] : t.title}
        description={action ? t.confirmDescription[action] : undefined}
        footer={
          <>
            <Button size="sm" variant="secondary" onClick={() => setAction(null)}>{t.cancel}</Button>
            <Button size="sm" onClick={confirm}>{t.confirm}</Button>
          </>
        }
      >
        {action === 'return' && (
          <label className="flex flex-col">
            <span className="pb-2 text-13 font-medium text-ink">{t.reasonLabel}</span>
            <Textarea className="min-h-[104px]!" value={reason} onChange={(e) => setReason(e.target.value)} />
            <span className="pt-2 text-13 text-ink-3">{t.reasonHelp}</span>
          </label>
        )}
      </Modal>
    </>
  );
}

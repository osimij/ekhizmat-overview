import { demoUser } from '@/mocks/templates/documentTemplates';
import type { DocumentTemplate } from '@/mocks/templates/types';
import { currentVersionOf } from './store';

/*
 * Simplified port of features/document-template-management/model/document-template-lifecycle.ts
 * for the demo user (service editor + approver + publisher of agency «mvd», not service-admin).
 */

const ownsAgency = (t: DocumentTemplate) => !t.shared && t.agencyCode === demoUser.agencyCode;

export function canEditDocument(t: DocumentTemplate): boolean {
  return t.status !== 'ARCHIVED' && (t.currentVersionState === 'DRAFT' || t.currentVersionState === 'PUBLISHED') && ownsAgency(t);
}

export const canSubmitReview = (t: DocumentTemplate) => canEditDocument(t) && t.currentVersionState === 'DRAFT';

/** Visible on IN_REVIEW; blocked (four-eyes) when the demo user authored the revision. */
export function approvalAvailability(t: DocumentTemplate) {
  const visible = t.status !== 'ARCHIVED' && t.currentVersionState === 'IN_REVIEW' && ownsAgency(t);
  return { visible, blocked: visible && currentVersionOf(t).author === demoUser.id };
}

export function publicationAvailability(t: DocumentTemplate) {
  const visible = t.status !== 'ARCHIVED' && t.currentVersionState === 'APPROVED' && ownsAgency(t);
  const v = currentVersionOf(t);
  return { visible, blocked: visible && (v.author === demoUser.id || v.approvedBy === demoUser.id) };
}

export const canReturnForRework = (t: DocumentTemplate) =>
  t.status !== 'ARCHIVED' && (t.currentVersionState === 'IN_REVIEW' || t.currentVersionState === 'APPROVED') && ownsAgency(t);

/**
 * The original shows «Вывести из эксплуатации» to any publisher; Figma 142:2 (a draft) has no such
 * button, so the prototype offers it only once the template has been published.
 */
export const canRetire = (t: DocumentTemplate) => t.status === 'PUBLISHED' && ownsAgency(t);

export const canRender = (t: DocumentTemplate) =>
  (t.shared || ownsAgency(t)) && (t.status === 'PUBLISHED' || (t.status === 'ARCHIVED' && t.historicalRenderAllowed));

export const canCreateShared = false;

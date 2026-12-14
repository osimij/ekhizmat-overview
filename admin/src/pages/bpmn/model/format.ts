import type { Tone } from '@/components';
import type { VersionState } from '@/mocks/bpmn/types';

const dateTime = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' });

/** "2 нояб. 2026 г., 20:03" — same as formatProcessDefinitionDate in the live app. */
export function formatDateTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : dateTime.format(d);
}

/** done → green, review → blue, warn → amber, danger → red, muted → gray. */
export function stateTone(state: VersionState | null): Tone {
  if (state === 'PUBLISHED') return 'green';
  if (state === 'IN_REVIEW' || state === 'APPROVED' || state === 'PUBLISHING') return 'blue';
  if (state === 'FAILED') return 'red';
  if (state === 'DRAFT') return 'amber';
  return 'gray';
}

export function parseRouteVersion(value: string | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 1 ? n : null;
}

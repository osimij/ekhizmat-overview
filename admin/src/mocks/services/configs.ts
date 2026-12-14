/**
 * Service configuration registry (Figma 106:2). The first 20 rows are copied
 * from the capture; the second page is generated deterministically so the
 * total matches "Всего: 38".
 */

export type ServiceConfigStatus = 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'PUBLISHED';

export type ServiceConfig = {
  id: string;
  serviceId: string;
  slaHours: number;
  updatedAt: string; // ISO
  status: ServiceConfigStatus;
};

const captured: [serviceId: string, id: string, updatedAt: string][] = [
  ['b1671c5a-d516-4de3-91f9-8d035c7e6322', 'c433e268-8f34-4028-9d04-4a5022b3f339', '2026-11-02T20:36'],
  ['75d892e7-92f5-44c1-a23b-dc2302dd547f', 'c6904b9b-87e7-464f-b8e7-50190fa96acf', '2026-11-02T20:35'],
  ['91d196e4-23e2-40dd-9928-72669bd92f5d', 'e6f30c33-a089-4fbd-9f8d-093498ff4802', '2026-11-02T20:35'],
  ['2d016fa9-ec20-492c-9188-d55819ee9438', '3b483ff7-a9f8-429d-9bc9-4cd82f223202', '2026-11-02T20:35'],
  ['b25760d5-972a-44b7-98c0-711d33f975a3', 'addb69c7-a8af-4097-88b2-495b527d986e', '2026-11-02T20:34'],
  ['3a2dbbda-574f-43ce-94ca-93938ce4b1f2', 'cf53fa46-1431-4221-bf89-0ed32e1eb6ca', '2026-11-02T20:34'],
  ['0bf15b72-bf30-4b84-896e-2d86cd4a3a20', 'd0b7607a-edf3-4a71-b499-ca2f09aaf1b1', '2026-11-02T20:34'],
  ['855901be-0a59-4cf8-ae95-76dadde3a160', '3a7daaca-1e49-4d5b-9da5-970b49c82f5f', '2026-11-02T20:33'],
  ['c820e104-62ea-4746-ba0c-4b6d0528b42f', 'e0d95df2-52a3-4188-94e5-50006f3647e8', '2026-11-02T20:33'],
  ['492b763e-19da-4850-98fe-64171043b2c2', '3cab7b51-9e2a-4530-b5e1-673c0e6c7549', '2026-11-02T20:33'],
  ['5c49a6d5-854a-4d8a-9243-c17ef6294d66', '983ea03e-e004-49de-a9f4-28ada4d49e7e', '2026-11-02T20:33'],
  ['1cd4bbd1-18f7-419e-a0d4-1ca0b250d01f', '50f75cc8-4ec4-4526-8e42-8c4a9229e875', '2026-11-02T20:32'],
  ['64d3a894-67d2-4887-a41b-099fb2df4006', '6b34388b-56ed-4c6f-a20b-90ca4e1bdb0f', '2026-11-02T20:32'],
  ['2e12b9d5-1435-4c3c-b950-cde45a8e6a38', '639f6223-6ac6-48e7-b3dd-478eefe2d188', '2026-11-02T20:32'],
  ['a970c2c7-5ce1-4122-a4b4-9b5dffd85ecc', '2a5350a4-a845-436f-9a09-014a94471e4f', '2026-11-02T20:31'],
  ['14e18783-5ca5-41ed-9845-41a169f5d6c3', 'e5a0ce48-2cc5-4845-b9ec-e66abc3fe60b', '2026-11-02T20:31'],
  ['8854b3e1-7f5b-49a5-a368-6f43b1a3ef17', 'f7610d52-f39f-4088-b8cf-7865cb76e1e1', '2026-11-02T20:31'],
  ['c2998339-0603-472b-a6a1-3653a6a1f5d7', '85cb4ffa-1b4e-4182-8071-429afef53aa1', '2026-11-02T20:30'],
  ['51aa6db7-1ebb-4a2e-8a0d-5eb7e7dda22b', 'eb6820b1-4985-410d-991e-eb728c8e615d', '2026-11-02T20:30'],
  ['5372bca3-dcee-4159-a44c-fee88f91647f', '42fe52a0-5a8c-4956-9d14-70f7fe13f8e8', '2026-11-02T20:30'],
];

/** Small deterministic PRNG so page 2 is stable across reloads. */
function uuid(seed: number): string {
  let x = seed * 2654435761;
  const hex = () => {
    x = (x ^ (x << 13)) >>> 0;
    x = (x ^ (x >>> 17)) >>> 0;
    x = (x ^ (x << 5)) >>> 0;
    return x.toString(16).padStart(8, '0');
  };
  const h = hex() + hex() + hex() + hex();
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${'89ab'[seed % 4]}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const page2Status: ServiceConfigStatus[] = ['PUBLISHED', 'PUBLISHED', 'IN_REVIEW', 'PUBLISHED', 'APPROVED', 'PUBLISHED', 'DRAFT', 'PUBLISHED', 'PUBLISHED'];

const generated: ServiceConfig[] = Array.from({ length: 18 }, (_, i) => {
  const minute = 29 - Math.floor(i / 3);
  return {
    serviceId: uuid(101 + i),
    id: uuid(301 + i),
    slaHours: i === 4 ? 360 : i === 11 ? 240 : 720,
    updatedAt: `2026-11-02T20:${String(minute).padStart(2, '0')}`,
    status: page2Status[i % page2Status.length]!,
  };
});

export const serviceConfigs: ServiceConfig[] = [
  ...captured.map(([serviceId, id, updatedAt]) => ({ serviceId, id, updatedAt, slaHours: 720, status: 'PUBLISHED' as const })),
  ...generated,
];

export const configStatusLabels: Record<ServiceConfigStatus, string> = {
  DRAFT: 'черновик',
  IN_REVIEW: 'на проверке',
  APPROVED: 'согласована',
  PUBLISHED: 'опубликована',
};

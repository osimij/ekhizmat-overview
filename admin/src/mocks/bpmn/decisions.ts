// Figma 131:2 (registry rows), 134:2 / 135:2 (svc_000047_fee card + version 1).
import type { DefinitionSeed, Deployment } from './types';

const PUBLISHED_AT = '2026-10-23T17:20:00';

function deployment(key: string, partial: Partial<Deployment>): Deployment {
  return {
    operationId: '00000000-0000-4000-8000-000000000000',
    engine: 'operaton',
    deploymentId: '00000000-0000-4000-8000-000000000000',
    engineDefinitionId: `${key}:1:00000000-0000-4000-8000-000000000000`,
    engineVersion: 1,
    deployedAt: PUBLISHED_AT,
    sourceDigest: '',
    workerContractDigest: '',
    ...partial,
  };
}

function published(
  key: string,
  createdAt: string,
  changeNote: string,
  createdBy: string,
  dep: Partial<Deployment>,
): DefinitionSeed['versions'] {
  return [
    {
      versionNumber: 1,
      state: 'PUBLISHED',
      changeNote,
      createdBy,
      createdAt,
      updatedAt: createdAt,
      deployment: deployment(key, { deployedAt: createdAt, ...dep }),
    },
  ];
}

export const decisionSeeds: DefinitionSeed[] = [
  {
    definitionKey: 'svc_000047_fee',
    title: 'Тариф услуги 000047 по варианту',
    description: null,
    ownerTenant: 'agc-116',
    createdBy: '1a3575ea-76b3-42ac-b857-abc365830298',
    createdAt: PUBLISHED_AT,
    updatedBy: '57e96731-2ed0-4cbd-89af-962af10a0178',
    updatedAt: PUBLISHED_AT,
    versions: published('svc_000047_fee', PUBLISHED_AT, 'Перенос услуги 000047 со старого портала', '1a3575ea-76b3-42ac-b857-abc365830298', {
      operationId: '048232b1-64ed-457d-a7c3-12987cd438b0',
      deploymentId: '2295697b-cedc-11f1-983e-12aec4db48f1',
      engineDefinitionId: 'svc_000047_fee:1:229876bf-cedc-11f1-983e-12aec4db48f1',
      sourceDigest: 'cf517602df53c5312bb022ec3a7018d6d6fdabd41de09a3c6a4cd9b7b83bee21',
      workerContractDigest: 'a29a857cb26cfe0b5e63616d84b9bb4fa34f0e13bbdacb3623286162f184b3ee',
    }),
  },
  {
    definitionKey: 'svc_000087_fee',
    title: 'Тариф услуги 000087 по варианту',
    description: null,
    ownerTenant: 'agc-020',
    createdBy: '1a3575ea-76b3-42ac-b857-abc365830298',
    createdAt: '2026-10-23T17:15:00',
    updatedBy: '57e96731-2ed0-4cbd-89af-962af10a0178',
    updatedAt: '2026-10-23T17:15:00',
    versions: published('svc_000087_fee', '2026-10-23T17:15:00', 'Перенос услуги 000087 со старого портала', '1a3575ea-76b3-42ac-b857-abc365830298', {
      operationId: '6d1f0c55-2a4b-4c1e-9b5e-0f3f4a8a71c2',
      deploymentId: '1f7a4e02-cedc-11f1-983e-12aec4db48f1',
      engineDefinitionId: 'svc_000087_fee:1:1f7c9d13-cedc-11f1-983e-12aec4db48f1',
      sourceDigest: '9b4c0e1f6a3d2e8b7c5a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c',
      workerContractDigest: 'a29a857cb26cfe0b5e63616d84b9bb4fa34f0e13bbdacb3623286162f184b3ee',
    }),
  },
  {
    definitionKey: 'svc_000172_fee',
    title: 'Тариф услуги 000172 по варианту',
    description: null,
    ownerTenant: 'agc-079',
    createdBy: '1a3575ea-76b3-42ac-b857-abc365830298',
    createdAt: '2026-10-23T17:14:00',
    updatedBy: '57e96731-2ed0-4cbd-89af-962af10a0178',
    updatedAt: '2026-10-23T17:14:00',
    versions: published('svc_000172_fee', '2026-10-23T17:14:00', 'Перенос услуги 000172 со старого портала', '1a3575ea-76b3-42ac-b857-abc365830298', {
      operationId: 'c0a2e7d4-5b8f-4f36-8e21-7d9b3c6a4e10',
      deploymentId: '1e2b9c44-cedc-11f1-983e-12aec4db48f1',
      engineDefinitionId: 'svc_000172_fee:1:1e2d6a55-cedc-11f1-983e-12aec4db48f1',
      sourceDigest: '3e7d1c9b5a2f8e4d6c0b9a7f3e1d5c8b2a6f4e0d9c3b7a1f5e8d2c6b0a4f9e3d',
      workerContractDigest: 'a29a857cb26cfe0b5e63616d84b9bb4fa34f0e13bbdacb3623286162f184b3ee',
    }),
  },
  {
    definitionKey: 'tinted_glass_temporary_tariff',
    title: 'tinted_glass_temporary_tariff',
    description: 'temporary tariff',
    ownerTenant: 'mvd',
    createdBy: '8c41d2e7-3f9a-4b6c-a1d5-2e7f9c0b4a63',
    createdAt: '2026-09-22T19:09:00',
    updatedBy: '8c41d2e7-3f9a-4b6c-a1d5-2e7f9c0b4a63',
    updatedAt: '2026-09-22T19:09:00',
    versions: published('tinted_glass_temporary_tariff', '2026-09-22T19:09:00', 'temporary tariff', '8c41d2e7-3f9a-4b6c-a1d5-2e7f9c0b4a63', {
      operationId: '5a9e3b71-0d2c-4e8f-b6a4-9c1d7e3f2a05',
      deploymentId: 'a4f81c20-98a6-11f1-8b2e-12aec4db48f1',
      engineDefinitionId: 'tinted_glass_temporary_tariff:1:a4f9e331-98a6-11f1-8b2e-12aec4db48f1',
      sourceDigest: '7c2e9a4f1b6d3e8c5a0f2d7b9e4c1a6f3d8b5e2c9a7f4d1b6e3c8a5f2d9b7e4c',
      workerContractDigest: 'a29a857cb26cfe0b5e63616d84b9bb4fa34f0e13bbdacb3623286162f184b3ee',
    }),
  },
  {
    definitionKey: 'tinted_glass_upgrade_tariff',
    title: 'tinted_glass_upgrade_tariff',
    description: 'upgraded tariff',
    ownerTenant: 'mvd',
    createdBy: '8c41d2e7-3f9a-4b6c-a1d5-2e7f9c0b4a63',
    createdAt: '2026-09-22T19:08:00',
    updatedBy: '8c41d2e7-3f9a-4b6c-a1d5-2e7f9c0b4a63',
    updatedAt: '2026-09-22T19:08:00',
    versions: published('tinted_glass_upgrade_tariff', '2026-09-22T19:08:00', 'upgraded tariff', '8c41d2e7-3f9a-4b6c-a1d5-2e7f9c0b4a63', {
      operationId: 'e8b6f204-3c7a-4d91-a5e2-6f0b8d4c1a37',
      deploymentId: 'a4c1d7f0-98a6-11f1-8b2e-12aec4db48f1',
      engineDefinitionId: 'tinted_glass_upgrade_tariff:1:a4c3a801-98a6-11f1-8b2e-12aec4db48f1',
      sourceDigest: '1d6b3f8a5c2e9d4b7f0a3c8e5b2d9f6a1c4e7b0d3a8f5c2e9b6d1f4a7c0e3b8d',
      workerContractDigest: 'a29a857cb26cfe0b5e63616d84b9bb4fa34f0e13bbdacb3623286162f184b3ee',
    }),
  },
  {
    definitionKey: 'tinted_glass_tariff',
    title: 'tinted_glass_tariff',
    description: 'description of tariff test',
    ownerTenant: 'mvd',
    createdBy: '8c41d2e7-3f9a-4b6c-a1d5-2e7f9c0b4a63',
    createdAt: '2026-09-22T19:08:00',
    updatedBy: '8c41d2e7-3f9a-4b6c-a1d5-2e7f9c0b4a63',
    updatedAt: '2026-09-22T19:08:00',
    versions: published('tinted_glass_tariff', '2026-09-22T19:08:00', 'description of tariff test', '8c41d2e7-3f9a-4b6c-a1d5-2e7f9c0b4a63', {
      operationId: '2f4d8a61-7b3e-4c05-9d8a-1e6c3b9f7a24',
      deploymentId: 'a49b02e0-98a6-11f1-8b2e-12aec4db48f1',
      engineDefinitionId: 'tinted_glass_tariff:1:a49cd9f1-98a6-11f1-8b2e-12aec4db48f1',
      sourceDigest: '5f0c7e2a9d4b1f6c3e8a5d0b7f2c9e4a1d6b3f8c5e0a7d2b9f4c1e6a3d8b5f0c',
      workerContractDigest: 'a29a857cb26cfe0b5e63616d84b9bb4fa34f0e13bbdacb3623286162f184b3ee',
    }),
  },
];

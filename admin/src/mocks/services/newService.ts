/** Data for the "Новая услуга" wizard (Figma 105:2, 109:2, 110:2, 111:2). */
import type { IconName, TileShape, TileTone } from '@/components';
import { services } from './services';

export type ProcessDefinition = { processRef: string; label: string; version: number };

/** Step 2 — published process definitions returned by the server. */
export const processDefinitions: ProcessDefinition[] = [
  { processRef: 'process:svc-000188', label: '000188 - Талон (листовка) технического осмотра', version: 2 },
  { processRef: 'process:svc-000730', label: '000730 - Заключение для получения акцизных марок', version: 2 },
  { processRef: 'process:svc-000710', label: '000710 - Лицензия на деятельность, связанная с телематическими услугами, включая услуги контент-провайдера (кроме ИК-телефонии)', version: 2 },
];

/** NewServicePage.tsx processTileStyles, cycled by index. */
export const processTileStyles: { icon: IconName; tone: TileTone; shape: TileShape }[] = [
  { icon: 'cat-cert', tone: 'teal', shape: 'soft' },
  { icon: 'doc', tone: 'blue', shape: 'squircle' },
  { icon: 'rings', tone: 'violet', shape: 'leaf' },
  { icon: 'biz', tone: 'indigo', shape: 'squircle' },
];

/** Step 3 — icon & colour swatches (servicePresentationOptions). */
export const presentationOptions: { icon: IconName; tone: TileTone }[] = [
  { icon: 'cat-cert', tone: 'teal' },
  { icon: 'cat-gov', tone: 'violet' },
  { icon: 'doc', tone: 'blue' },
  { icon: 'users', tone: 'pink' },
  { icon: 'inbox', tone: 'cyan' },
  { icon: 'cat-passport', tone: 'steel' },
  { icon: 'biz', tone: 'indigo' },
  { icon: 'dash', tone: 'olive' },
];

export const categoryLabels: Record<string, string> = {
  family: 'Семья и дети',
  tax: 'Налоги и сборы',
  business: 'Бизнес и предпринимательство',
  license: 'Лицензии и разрешения',
  health: 'Здравоохранение',
  edu: 'Образование',
  transport: 'Транспорт',
  justice: 'Правосудие',
  land: 'Земля и недвижимость',
  other: 'Прочие услуги',
};

export type ServiceName = {
  code: string;
  name: string;
  agency: string;
  agencyCode: string;
  category: string;
  referenceVersion: number;
};

/**
 * Step 3 — published "service-names" reference items. Includes every
 * registered service (choosing one reproduces the server's duplicate error)
 * plus names that have no service yet.
 */
export const serviceNames: ServiceName[] = [
  { code: '000102', name: 'Выдача паспорта гражданина Республики Таджикистан', agency: 'Министерство внутренних дел Республики Таджикистан', agencyCode: 'agc-131', category: 'other', referenceVersion: 4 },
  { code: '000103', name: 'Выдача заграничного паспорта', agency: 'Министерство внутренних дел Республики Таджикистан', agencyCode: 'agc-131', category: 'other', referenceVersion: 4 },
  { code: '000049', name: 'Государственная регистрация установления отцовства', agency: 'Секторы актов гражданского состояния в городах и районах', agencyCode: 'agc-104', category: 'family', referenceVersion: 3 },
  { code: '000050', name: 'Государственная регистрация перемены имени', agency: 'Секторы актов гражданского состояния в городах и районах', agencyCode: 'agc-104', category: 'family', referenceVersion: 3 },
  { code: '000161', name: 'Назначение пособия по уходу за ребёнком', agency: 'Агентство социального страхования и пенсий при Правительстве Республики Таджикистан', agencyCode: 'agc-170', category: 'family', referenceVersion: 2 },
  { code: '000416', name: 'Нострификация документов об образовании', agency: 'Служба по надзору в сфере образования и науки при Министерстве образования и науки Республики Таджикистан', agencyCode: 'agc-160', category: 'edu', referenceVersion: 2 },
  { code: '000186', name: 'Замена водительского удостоверения', agency: 'Служба государственной автомобильной инспекции МВД Республики Таджикистан', agencyCode: 'agc-130', category: 'transport', referenceVersion: 5 },
  ...services.map((s) => ({ code: s.code, name: s.title, agency: s.agency, agencyCode: s.agencyCode, category: s.category, referenceVersion: 6 })),
];

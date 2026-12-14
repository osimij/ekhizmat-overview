import type { RouteObject } from 'react-router-dom';
import { CategoriesPage } from './CategoriesPage';
import { LifeEventsPage } from './LifeEventsPage';
import { ReferenceDetailPage, ReferenceVersionPage } from './ReferenceDetailPage';
import { ReferenceQueuePage } from './ReferenceQueuePage';
import { ReferencesPage } from './ReferencesPage';

/** НСИ (Figma page 78:6). `/references/queue` is listed before `/references/:code`. */
export const nsiRoutes: RouteObject[] = [
  { path: 'categories', element: <CategoriesPage />, handle: { title: 'Категории' } },
  { path: 'life-events', element: <LifeEventsPage />, handle: { title: 'Жизненные ситуации' } },
  { path: 'references', element: <ReferencesPage />, handle: { title: 'Управление НСИ' } },
  { path: 'references/queue', element: <ReferenceQueuePage />, handle: { title: 'Очередь согласования НСИ' } },
  { path: 'references/:code', element: <ReferenceDetailPage />, handle: { title: 'Справочник' } },
  { path: 'references/:code/versions/:version', element: <ReferenceVersionPage />, handle: { title: 'Справочник' } },
];

import type { RouteObject } from 'react-router-dom';
import { NewServicePage } from './NewServicePage';
import { ServiceConfigRegistryPage } from './ServiceConfigRegistryPage';
import { ServiceRegistryPage } from './ServiceRegistryPage';
import { ServiceReviewPage } from './ServiceReviewPage';
import { WorkbenchProfilePage } from './WorkbenchProfilePage';

/** Paths mirror web-dev/apps/admin-panel/src/router.tsx. */
export const servicesRoutes: RouteObject[] = [
  { path: 'services', element: <ServiceRegistryPage />, handle: { title: 'Услуги', search: 'Поиск услуги, ведомства или кода...' } },
  // Wizard step lives in ?step=1..4 so browser back/forward walks the steps.
  { path: 'services/new', element: <NewServicePage />, handle: { title: 'Новая услуга', back: { to: '/services', label: 'Услуги' } } },
  { path: 'services/:serviceId/workbench', element: <WorkbenchProfilePage />, handle: { title: 'Кабинет ведомства' } },
  { path: 'service-configs', element: <ServiceConfigRegistryPage />, handle: { title: 'Маршруты и сроки' } },
  { path: 'review/:serviceId', element: <ServiceReviewPage />, handle: { title: 'Проверка и публикация', back: { to: '/services', label: 'Реестр услуг' } } },
];

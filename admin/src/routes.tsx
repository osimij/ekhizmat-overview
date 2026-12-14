import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import { AppShell } from '@/layout/AppShell';
import { DashboardPage, MonitoredServices } from '@/pages/overview/DashboardPage';
import { NotFoundPage } from '@/pages/overview/NotFoundPage';
import { bpmnRoutes } from '@/pages/bpmn/routes';
import { builderRoutes } from '@/pages/builder/routes';
import { lowcodeRoutes } from '@/pages/lowcode/routes';
import { nsiRoutes } from '@/pages/nsi/routes';
import { servicesRoutes } from '@/pages/services/routes';
import { templatesRoutes } from '@/pages/templates/routes';

import legacy from '../legacy.json';

const page = location.pathname === '/admin' ? 'index.html' : location.pathname.slice('/admin/'.length);
if (Object.hasOwn(legacy, page)) {
  history.replaceState(history.state, '', '/admin/' + legacy[page as keyof typeof legacy] + location.search + location.hash);
}

const children: RouteObject[] = [
  { index: true, element: <DashboardPage />, handle: { title: 'Панель управления' } },
  { path: 'builder', element: <DashboardPage />, handle: { title: 'Панель управления' } },
  { path: 'services/monitoring', element: <MonitoredServices />, handle: { title: 'Реестр услуг', search: 'Поиск услуги, ведомства или кода...', back: { to: '/', label: 'Обзор' } } },
  ...servicesRoutes,
  ...lowcodeRoutes,
  ...bpmnRoutes,
  ...templatesRoutes,
  ...nsiRoutes,
  { path: '*', element: <NotFoundPage />, handle: { title: 'Страница не найдена' } },
];

export const router = createBrowserRouter([
  // Full-screen editors with their own chrome (no sidebar / top bar).
  ...builderRoutes,
  { path: '/', element: <AppShell />, children },
], { basename: '/admin/' });

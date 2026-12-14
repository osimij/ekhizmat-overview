import type { RouteObject } from 'react-router-dom';
import { ServiceBuilderPage } from '../servicebuilder/ServiceBuilderPage';
import { FormBuilderPage } from '../formbuilder/FormBuilderPage';

/**
 * Service / form builder (Конструктор). Original paths: /services/builder, /forms/builder
 * (query: serviceId | formId, stage, new=1). Full-screen in Figma, so these routes are
 * mounted outside <AppShell> in src/routes.tsx.
 */
export const builderRoutes: RouteObject[] = [
  { path: '/services/builder', element: <ServiceBuilderPage />, handle: { title: 'Конструктор услуги' } },
  // Redesigned builders: services (src/pages/servicebuilder) reuse the form builder (src/pages/formbuilder).
  { path: '/forms/builder', element: <FormBuilderPage />, handle: { title: 'Конструктор формы' } },
];

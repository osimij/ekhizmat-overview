import { Navigate, type RouteObject } from 'react-router-dom';
import { FORM_SEARCH_PLACEHOLDER, FormRegistryPage } from './FormRegistryPage';
import { LibraryPage } from '../formbuilder/LibraryPage';

export const lowcodeRoutes: RouteObject[] = [
  { path: 'forms', element: <FormRegistryPage />, handle: { title: 'Формы заявлений', search: FORM_SEARCH_PLACEHOLDER } },
  // Figma 123:2 — Low-Code / Новая форма: the live app mounts the form builder on a fresh
  // draft (FormDraftCreatorRoute → ServiceBuilderPage). The builder is owned by src/pages/builder.
  // Ready fields (Готовые поля) shared by every form; managed here, used from the form builder.
  { path: 'forms/library', element: <LibraryPage />, handle: { title: 'Готовые поля' } },
  { path: 'forms/new', element: <Navigate to="/forms/builder?new=1" replace /> },
];

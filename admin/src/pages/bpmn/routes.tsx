import type { RouteObject } from 'react-router-dom';
import { DefinitionCreationPage } from './DefinitionCreationPage';
import { DefinitionDetailPage } from './DefinitionDetailPage';
import { DefinitionRegistryPage } from './DefinitionRegistryPage';
import { DefinitionVersionPage } from './DefinitionVersionPage';

// Static segments (`new`) are listed before dynamic ones; react-router ranks them first anyway.
export const bpmnRoutes: RouteObject[] = [
  { path: 'process-definitions', element: <DefinitionRegistryPage key="process" kind="process" />, handle: { title: 'Определения процессов' } },
  { path: 'process-definitions/new', element: <DefinitionCreationPage key="process-definition" kind="process" mode="definition" />, handle: { title: 'Создание определения процесса' } },
  { path: 'process-definitions/:key/versions/new', element: <DefinitionCreationPage key="process-version" kind="process" mode="version" />, handle: { title: 'Создание версии процесса' } },
  { path: 'process-definitions/:key/versions/:version', element: <DefinitionVersionPage key="process" kind="process" />, handle: { title: 'Версия процесса' } },
  { path: 'process-definitions/:key', element: <DefinitionDetailPage key="process" kind="process" />, handle: { title: 'Сведения о процессе' } },

  { path: 'decision-definitions', element: <DefinitionRegistryPage key="decision" kind="decision" />, handle: { title: 'Определения решений' } },
  { path: 'decision-definitions/new', element: <DefinitionCreationPage key="decision-definition" kind="decision" mode="definition" />, handle: { title: 'Создание определения решения' } },
  { path: 'decision-definitions/:key/versions/new', element: <DefinitionCreationPage key="decision-version" kind="decision" mode="version" />, handle: { title: 'Создание версии решения' } },
  { path: 'decision-definitions/:key/versions/:version', element: <DefinitionVersionPage key="decision" kind="decision" />, handle: { title: 'Версия решения' } },
  { path: 'decision-definitions/:key', element: <DefinitionDetailPage key="decision" kind="decision" />, handle: { title: 'Сведения о решении' } },
];

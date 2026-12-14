import type { RouteObject } from 'react-router-dom';
import { NotificationTemplateRegistryPage } from './NotificationTemplateRegistryPage';
import { NotificationTemplateEditorPage } from './NotificationTemplateEditorPage';
import { DocumentTemplateRegistryPage } from './DocumentTemplateRegistryPage';
import { DocumentTemplateDetailPage } from './DocumentTemplateDetailPage';
import { DocumentBuilderPage } from './DocumentBuilderPage';

// Paths mirror web-dev/apps/admin-panel/src/router.tsx. Top-bar titles from ru.json.
export const templatesRoutes: RouteObject[] = [
  { path: 'notification-templates', element: <NotificationTemplateRegistryPage />, handle: { title: 'Шаблоны уведомлений' } },
  { path: 'notification-templates/new', element: <NotificationTemplateEditorPage />, handle: { title: 'Новый шаблон уведомления', back: { to: '/notification-templates', label: 'Реестр шаблонов' } } },
  { path: 'notification-templates/:id', element: <NotificationTemplateEditorPage />, handle: { title: 'Шаблон уведомления', back: { to: '/notification-templates', label: 'Реестр шаблонов' } } },
  { path: 'document-templates', element: <DocumentTemplateRegistryPage />, handle: { title: 'Шаблоны результирующих документов' } },
  { path: 'document-templates/:id', element: <DocumentTemplateDetailPage />, handle: { title: 'Шаблон документа' } },
  { path: 'document-templates/:id/builder', element: <DocumentBuilderPage />, handle: { title: 'Конструктор бланка' } },
];

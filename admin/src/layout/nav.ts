import type { IconName } from '@/components';

export type NavItem = {
  key: string;
  label: string;
  href: string;
  icon: IconName;
  /** A function stays live (e.g. drafts created this session are counted). */
  count?: number | (() => number);
  children?: NavItem[];
};
export type NavGroup = { key: string; label: string; icon: IconName; items: NavItem[] };

/** Mirrors BuilderChrome.tsx navigation for the "Редактор услуг · Администратор платформы" role. */
export const navGroups: NavGroup[] = [
  {
    key: 'overview', label: 'Обзор', icon: 'star8',
    items: [{ key: 'dashboard', label: 'Панель управления', href: '/', icon: 'star8' }],
  },
  {
    key: 'services', label: 'Услуги', icon: 'inbox',
    items: [
      {
        key: 'services', label: 'Все услуги', href: '/services', icon: 'inbox',
        children: [{ key: 'life-events-svc', label: 'Жизненные ситуации', href: '/life-events', icon: 'fire' }],
      },
    ],
  },
  {
    key: 'low-code', label: 'Low-Code', icon: 'dash',
    items: [
      {
        key: 'forms', label: 'Формы', href: '/forms', icon: 'doc',
        children: [{ key: 'field-library', label: 'Готовые поля', href: '/forms/library', icon: 'star8' }],
      },
      { key: 'process-definitions', label: 'Процессы BPMN', href: '/process-definitions', icon: 'edit' },
      { key: 'decision-definitions', label: 'Правила DMN', href: '/decision-definitions', icon: 'dash' },
      { key: 'service-configs', label: 'Маршруты и SLA', href: '/service-configs', icon: 'gear' },
    ],
  },
  {
    key: 'templates', label: 'Шаблоны', icon: 'doc',
    items: [
      { key: 'document-templates', label: 'Документы', href: '/document-templates', icon: 'doc' },
      { key: 'notification-templates', label: 'Уведомления', href: '/notification-templates', icon: 'bell' },
    ],
  },
  {
    key: 'reference-data', label: 'НСИ', icon: 'rings',
    items: [
      { key: 'references', label: 'Справочники', href: '/references', icon: 'rings' },
      { key: 'reference-queue', label: 'Очередь согласования НСИ', href: '/references/queue', icon: 'clock' },
      { key: 'categories', label: 'Категории услуг', href: '/categories', icon: 'dash' },
    ],
  },
];

/** Longest-prefix match so /references/queue beats /references. */
export function findActive(pathname: string) {
  let best: { group: NavGroup; item: NavItem; len: number } | null = null;
  for (const group of navGroups) {
    const walk = (items: NavItem[]) => {
      for (const item of items) {
        const hit = item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(item.href + '/');
        if (hit && (!best || item.href.length > best.len)) best = { group, item, len: item.href.length };
        if (item.children) walk(item.children);
      }
    };
    walk(group.items);
  }
  return best as { group: NavGroup; item: NavItem } | null;
}

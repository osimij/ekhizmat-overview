import { ButtonLink, EmptyState, Page } from '@/components';

export function NotFoundPage() {
  return (
    <Page>
      <EmptyState
        title="Страница не найдена"
        description="Такого раздела нет в панели администратора."
        action={<ButtonLink to="/" variant="secondary">На панель управления</ButtonLink>}
      />
    </Page>
  );
}

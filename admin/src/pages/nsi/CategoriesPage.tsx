// Figma 144:2 — НСИ / Категории; dialogs 177:2, 178:2, 179:2.
import { useMemo, useState } from 'react';
import { Button, Icon, Page, RowEnd, RowItem, RowList, RowMeta, RowTitle } from '@/components';
import type { Category } from '@/mocks/nsi/categories';
import { CategoryDeleteDialog, CategoryFormDialog } from './components/CategoryDialogs';
import { sortCategories } from './components/categoryModel';
import { CodeChip, NsiPageHeader, Panel, PanelHeader, StateBlock } from './components/ui';
import { categoryStore, useStore } from './store';

export function CategoriesPage() {
  const raw = useStore(categoryStore);
  const categories = useMemo(() => sortCategories(raw), [raw]);
  const [creating, setCreating] = useState(false);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [deletingCode, setDeletingCode] = useState<string | null>(null);
  const editing = categories.find((c) => c.code === editingCode) ?? null;
  const deleting = categories.find((c) => c.code === deletingCode) ?? null;

  return (
    <Page className="pt-6!">
      <NsiPageHeader title="Категории" subtitle="Управляйте справочником категорий для группировки административных услуг." />

      <Panel labelledBy="admin-category-list-title" className="mt-5">
        <PanelHeader
          id="admin-category-list-title"
          title="Реестр категорий"
          count={`Категорий: ${categories.length}`}
          aside={<Button size="sm" onClick={() => setCreating(true)}>Создать категорию</Button>}
        />
        {categories.length > 0 ? (
          <RowList meta={[260]} trailing="actions" label="Категории услуг">
            {categories.map((c) => (
              <CategoryRow
                key={c.code}
                category={c}
                categories={categories}
                onEdit={() => setEditingCode(c.code)}
                onDelete={() => setDeletingCode(c.code)}
              />
            ))}
          </RowList>
        ) : (
          <StateBlock icon="rings" title="Категории не настроены" description="Сервер вернул пустой реестр категорий." />
        )}
      </Panel>

      {creating && (
        <CategoryFormDialog
          mode="create"
          categories={categories}
          onClose={() => setCreating(false)}
          onSubmit={(next) => {
            categoryStore.set((list) => [...list, next]);
            setCreating(false);
          }}
        />
      )}
      {editing && (
        <CategoryFormDialog
          mode="edit"
          category={editing}
          categories={categories}
          onClose={() => setEditingCode(null)}
          onSubmit={(next) => {
            categoryStore.set((list) => list.map((c) => (c.code === editing.code ? next : c)));
            setEditingCode(null);
          }}
        />
      )}
      {deleting && (
        <CategoryDeleteDialog
          category={deleting}
          childCount={categories.filter((c) => c.parentCode === deleting.code).length}
          onClose={() => setDeletingCode(null)}
          onConfirm={() => {
            categoryStore.set((list) => list.filter((c) => c.code !== deleting.code));
            setDeletingCode(null);
          }}
        />
      )}
    </Page>
  );
}

function CategoryRow({
  category, categories, onEdit, onDelete,
}: { category: Category; categories: Category[]; onEdit: () => void; onDelete: () => void }) {
  const parent = category.parentCode ? categories.find((c) => c.code === category.parentCode) : null;
  return (
    <RowItem>
      <RowTitle icon={<Icon name="rings" size={18} />} tone="gray" title={category.nameRu} titleAside={<CodeChip>{category.code}</CodeChip>} />
      <RowMeta
        primary={parent ? parent.nameRu : category.parentCode ?? 'Корневая категория'}
        secondary={`порядок показа: ${category.sortOrder ?? '—'}`}
      />
      <RowEnd>
        <Button size="sm" variant="secondary" aria-label={`Изменить категорию ${category.code}`} onClick={onEdit}>Изменить</Button>
        <Button size="sm" variant="danger-soft" aria-label={`Удалить категорию ${category.code}`} onClick={onDelete}>Удалить</Button>
      </RowEnd>
    </RowItem>
  );
}

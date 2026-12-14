// Figma 122:2 — Low-Code / Реестр форм
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Copy01Icon } from '@hugeicons/core-free-icons';
import {
  ButtonLink, ConfirmDialog, Icon, IconButton, Menu, MenuItem, MenuSeparator, Page, Pagination,
  RowEnd, RowItem, RowList, RowMeta, RowTitle, SegmentedControl, StatusIcon, lifecycle,
  type IconName, type TileShape, type TileTone,
} from '@/components';
import type { FormListItem, FormStatus } from '@/mocks/lowcode/forms';
import { RegistryHeader } from '@/pages/bpmn/components/PageBits';
import { Panel, PanelHeader, StateBlock } from '@/pages/bpmn/components/Section';
import { Toast, type ToastState } from '@/pages/formbuilder/parts';
import { useTopBarSearch } from '@/layout/shell';
import { deleteForm, duplicateForm, useForms } from './store';

export const FORM_SEARCH_PLACEHOLDER = 'Поиск формы по названию или коду...';
const PAGE_SIZE = 20;

type Filter = 'all' | 'draft' | 'published' | 'archived';
const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'draft', label: 'Черновики' },
  { value: 'published', label: 'Опубликованные' },
  { value: 'archived', label: 'Архив' },
];
/** Server status filter → display statuses it returns (DRAFT also covers forms in review). */
const filterStatuses: Record<Exclude<Filter, 'all'>, FormStatus[]> = {
  draft: ['draft', 'inReview'],
  published: ['published', 'approved'],
  archived: ['archived'],
};

const statusLabel: Record<FormStatus, string> = {
  draft: 'черновик',
  inReview: 'на согласовании',
  approved: 'согласована',
  published: 'опубликована',
  archived: 'в архиве',
};
/** Tile per status — FormRegistryPage.getFormIcon / getFormTileClassName. */
const statusTile: Record<FormStatus, { icon: IconName; tone: TileTone; shape: TileShape }> = {
  published: { icon: 'check', tone: 'teal', shape: 'soft' },
  approved: { icon: 'check', tone: 'teal', shape: 'soft' },
  inReview: { icon: 'clock', tone: 'blue', shape: 'soft' },
  draft: { icon: 'edit', tone: 'amber', shape: 'soft' },
  archived: { icon: 'doc', tone: 'slate', shape: 'squircle' },
};

const dateFmt = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' });

export function FormRegistryPage() {
  const navigate = useNavigate();
  const forms = useForms();
  const rawQuery = useTopBarSearch();
  const query = useDeferredValue(rawQuery.trim().toLowerCase());
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const [lastQuery, setLastQuery] = useState(query);
  const [deleting, setDeleting] = useState<FormListItem | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const clearToast = useCallback(() => setToast(null), []);

  if (query !== lastQuery) {
    setLastQuery(query);
    setPage(1);
  }

  const matched = useMemo(
    () =>
      forms.filter(
        (f) =>
          (filter === 'all' || filterStatuses[filter].includes(f.status)) &&
          (!query || (f.title ?? '').toLowerCase().includes(query) || f.id.toLowerCase().includes(query)),
      ),
    [forms, filter, query],
  );
  const pages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = matched.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const handleDuplicate = (form: FormListItem) => {
    const copy = duplicateForm(form);
    const label = copy.title ?? 'Форма без названия';
    const hiddenByFilter = filter !== 'all' && !filterStatuses[filter].includes('draft');
    if (hiddenByFilter) {
      setToast({
        message: `Создан черновик «${label}»`,
        action: { label: 'Показать', run: () => { setFilter('draft'); setPage(1); } },
      });
    } else {
      setToast({
        message: `Создана копия «${label}»`,
        action: { label: 'Открыть', run: () => navigate(`/forms/builder?form=${encodeURIComponent(copy.id)}`) },
      });
    }
  };

  const handleConfirmDelete = () => {
    if (!deleting) return;
    const label = deleting.title ?? 'Форма без названия';
    deleteForm(deleting.id);
    setDeleting(null);
    setToast({ message: `Форма «${label}» удалена` });
  };

  return (
    <Page className="pt-6">
      <RegistryHeader
        title="Формы заявлений"
        subtitle="Реестр независимых форм — продолжайте черновики, открывайте опубликованные версии и привязывайте их к услугам"
        action={
          <ButtonLink to="/forms/new" icon={<Icon name="plus" size={15} />}>
            Новая форма
          </ButtonLink>
        }
      />

      <Panel label="Реестр форм" className="overflow-visible!">
        <PanelHeader
          size="sm"
          title="Реестр форм"
          caption={`Всего: ${matched.length}`}
          aside={
            <SegmentedControl
              label="Фильтр по статусу формы"
              options={filters}
              value={filter}
              onChange={(v) => { setFilter(v); setPage(1); }}
            />
          }
        />

        {rows.length === 0 ? (
          <StateBlock icon="search" title="Формы не найдены" description="Измените поиск или фильтр статуса." />
        ) : (
          <RowList meta={[200, 220]} trailing="actions" label="Формы заявлений">
            {rows.map((f, index) => (
              <FormRow
                key={f.id}
                form={f}
                openUpward={rows.length >= 3 && index >= rows.length - 2}
                onDuplicate={handleDuplicate}
                onDelete={setDeleting}
              />
            ))}
          </RowList>
        )}

        {matched.length > 0 && (
          <nav aria-label={`Страница ${current} из ${pages}`} className="border-t border-line-in">
            <Pagination page={current} pages={pages} onPage={(p) => { setPage(p); window.scrollTo({ top: 0 }); }} />
          </nav>
        )}
      </Panel>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        title="Удалить форму?"
        description={
          deleting
            ? deleting.ownerServiceId
              ? `Форма «${deleting.title ?? 'Форма без названия'}» привязана к услуге ${deleting.ownerServiceId} и будет удалена из реестра. Это действие нельзя отменить.`
              : `Форма «${deleting.title ?? 'Форма без названия'}» будет удалена из реестра. Это действие нельзя отменить.`
            : undefined
        }
        icon={<Icon name="trash" size={20} />}
        confirmLabel="Удалить форму"
      />

      <Toast toast={toast} onDone={clearToast} />
    </Page>
  );
}

function FormRow({
  form, openUpward, onDuplicate, onDelete,
}: {
  form: FormListItem;
  openUpward: boolean;
  onDuplicate: (form: FormListItem) => void;
  onDelete: (form: FormListItem) => void;
}) {
  const tile = statusTile[form.status];
  const updated = form.updatedAt ? dateFmt.format(new Date(form.updatedAt)) : null;
  const displayTitle = form.title ?? 'Форма без названия';
  return (
    <RowItem className="relative transition-colors hover:bg-hover has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-inset has-[a:focus-visible]:ring-focus">
      <RowTitle
        icon={<Icon name={tile.icon} size={18} />}
        tone={tile.tone}
        title={
          <Link
            to={`/forms/builder?form=${encodeURIComponent(form.id)}`}
            title={displayTitle}
            className="block min-h-6 truncate after:absolute after:inset-0 focus:outline-none"
          >
            {displayTitle}
          </Link>
        }
        subtitle={form.formRef ?? form.id}
      />
      <RowMeta
        primary={form.currentVersion ? `Версия ${form.currentVersion}` : 'Версия недоступна'}
        secondary={updated ? `изменено: ${updated}` : 'дата изменения недоступна'}
      />
      <RowMeta primary={form.ownerServiceId ? `Услуга ${form.ownerServiceId}` : 'Общая форма'} />
      <RowEnd>
        <StatusIcon status={lifecycle(form.status)} label={statusLabel[form.status]} className="relative z-10 mr-1" />
        <Menu
          className="w-[200px]"
          side={openUpward ? 'top' : 'bottom'}
          trigger={({ open, toggle }) => (
            <IconButton
              label={`Действия: ${displayTitle}`}
              aria-haspopup="menu"
              aria-expanded={open}
              onClick={toggle}
              className="relative z-10 size-7"
            >
              <Icon name="dots" size={16} />
            </IconButton>
          )}
        >
          {(close) => (
            <>
              <MenuItem
                icon={<Icon icon={Copy01Icon} size={15} />}
                onSelect={() => { close(); onDuplicate(form); }}
              >
                Дублировать
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                danger
                icon={<Icon name="trash" size={15} />}
                onSelect={() => { close(); onDelete(form); }}
              >
                Удалить
              </MenuItem>
            </>
          )}
        </Menu>
      </RowEnd>
    </RowItem>
  );
}

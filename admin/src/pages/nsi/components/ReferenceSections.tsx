import { useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon, Input, Select, StatusIcon, StatusPill } from '@/components';
import { cn } from '@/lib/cn';
import type { ReferenceDirectory, ReferenceEntry, ReferenceVersion } from '@/mocks/nsi/references';
import {
  DataTable, Panel, PanelHeader, RefStatusIcon, RetryButton, StateBlock, TablePager, formatDate, type Column,
} from './ui';

const ENTRY_PAGE_SIZE = 25;
const HISTORY_PAGE_SIZE = 10;

const toolbarInput =
  'h-9 w-full rounded-10 bg-field-on-panel text-13 text-ink outline-none placeholder:text-[rgb(27_29_32/50%)] focus:ring-2 focus:ring-focus disabled:opacity-55';

/* ------------------------------------------------------------------------ */
/* Записи справочника — Figma 148:163 / 149:211                             */
/* ------------------------------------------------------------------------ */

export function ReferenceEntriesSection({
  entries, historical, emptyOverride,
}: {
  entries: ReferenceEntry[];
  /** Version snapshots return the stored rows as-is (incl. inactive), as captured in 149:2. */
  historical: boolean;
  emptyOverride?: { title: string; description: string };
}) {
  const [search, setSearch] = useState('');
  const [includeInactive, setIncludeInactive] = useState(false);
  const [topLevelOnly, setTopLevelOnly] = useState(false);
  const [parentCode, setParentCode] = useState('');
  const [page, setPage] = useState(1);
  const parentId = useId();

  const rows = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('ru');
    const parent = parentCode.trim();
    return entries.filter((e) => {
      if (!historical && !includeInactive && !e.active) return false;
      if (topLevelOnly && e.parentCode !== null) return false;
      if (!topLevelOnly && parent && e.parentCode !== parent) return false;
      if (!q) return true;
      return [e.code, e.nameTg, e.nameRu, e.nameEn].some((v) => v?.toLocaleLowerCase('ru').includes(q));
    });
  }, [entries, historical, includeInactive, topLevelOnly, parentCode, search]);

  useEffect(() => setPage(1), [search, includeInactive, topLevelOnly, parentCode]);

  const pages = Math.max(1, Math.ceil(rows.length / ENTRY_PAGE_SIZE));
  const visible = rows.slice((page - 1) * ENTRY_PAGE_SIZE, page * ENTRY_PAGE_SIZE);
  const filtered = search.trim() !== '' || topLevelOnly || parentCode.trim() !== '';

  const columns: Column<ReferenceEntry>[] = [
    { key: 'code', header: 'Код', className: 'w-[135px]', cell: (e) => <span className="font-mono text-13 text-ink-2">{e.code}</span> },
    { key: 'tg', header: 'Название (таджикский)', cell: (e) => e.nameTg ?? '—' },
    { key: 'ru', header: 'Название (русский)', cell: (e) => e.nameRu ?? '—' },
    { key: 'en', header: 'Название (английский)', cell: (e) => e.nameEn ?? '—' },
    { key: 'parent', header: 'Родитель', className: 'w-[112px]', cell: (e) => <span className="text-ink-3">{e.parentCode ?? '—'}</span> },
    {
      key: 'active', header: 'Активность', className: 'w-[129px]',
      cell: (e) => (
        <StatusIcon
          status={e.active ? 'published' : 'retired'}
          label={e.active ? 'Активна' : 'Неактивна'}
          hint={e.active ? 'Запись действует и доступна в справочнике.' : 'Запись скрыта и не предлагается при выборе.'}
        />
      ),
    },
  ];

  return (
    <Panel labelledBy="reference-entries-title">
      <PanelHeader id="reference-entries-title" title="Записи справочника" count={emptyOverride ? undefined : `Показано: ${rows.length}`} />

      {emptyOverride ? (
        <StateBlock icon="info" title={emptyOverride.title} description={emptyOverride.description} />
      ) : (
        <>
          <div className="grid grid-cols-[minmax(0,1fr)_auto_auto_225px] items-end gap-3 border-b border-line-in px-4 pb-4 pt-3">
            <label className="relative block">
              <Icon name="search" size={17} className="pointer-events-none absolute left-[13px] top-1/2 -translate-y-1/2 text-ink-3" />
              <input
                type="search"
                aria-label="Поиск по коду или названию..."
                placeholder="Поиск по коду или названию..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={cn(toolbarInput, 'pl-10 pr-3.5')}
              />
            </label>
            <ToolbarCheckbox checked={includeInactive} onChange={setIncludeInactive} label="Показывать неактивные" />
            <ToolbarCheckbox checked={topLevelOnly} onChange={setTopLevelOnly} label="Только верхний уровень" />
            <div className="grid gap-1">
              <label htmlFor={parentId} className="text-12 text-ink-3">Код родительской записи</label>
              <input
                id={parentId}
                placeholder="Например: dushanbe"
                disabled={topLevelOnly}
                value={parentCode}
                onChange={(e) => setParentCode(e.target.value)}
                className={cn(toolbarInput, 'px-3.5')}
              />
            </div>
          </div>

          {visible.length > 0 ? (
            <>
              <DataTable columns={columns} rows={visible} rowKey={(e, i) => `${e.parentCode ?? 'root'}:${e.code}:${i}`} />
              {pages > 1 && <TablePager page={page} pages={pages} onPage={setPage} />}
            </>
          ) : (
            <StateBlock
              icon="search"
              title="Записи не найдены"
              description={filtered ? 'Измените поиск или параметры фильтра.' : 'Сервер не вернул записей для выбранного справочника.'}
            />
          )}
        </>
      )}
    </Panel>
  );
}

function ToolbarCheckbox({
  checked, onChange, label, disabled,
}: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <label className={cn('flex h-9 cursor-pointer items-center gap-2 rounded-10 px-3 text-13 text-ink-2 hover:bg-hover', disabled && 'cursor-not-allowed opacity-55 hover:bg-transparent')}>
      <input
        type="checkbox"
        className="size-[18px] accent-[var(--blue)]"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="whitespace-nowrap">{label}</span>
    </label>
  );
}

/* ------------------------------------------------------------------------ */
/* Заявки на изменение записей — Figma 148:706                              */
/* ------------------------------------------------------------------------ */

const changeStatuses = [
  ['DRAFT', 'Черновик'],
  ['IN_AGENCY_REVIEW', 'На согласовании ведомства'],
  ['AGENCY_APPROVED', 'Согласовано ведомством'],
  ['RETURNED', 'Возвращено'],
  ['CANCELLED', 'Отменено'],
  ['PUBLISHED', 'Опубликовано'],
] as const;

export function ReferenceChangeRequestsSection({ startUnavailable }: { startUnavailable: boolean }) {
  const [state, setState] = useState<'error' | 'loading' | 'ready'>(startUnavailable ? 'error' : 'ready');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const searchId = useId();
  const statusId = useId();
  const filtered = search.trim() !== '' || status !== '';

  return (
    <Panel labelledBy="reference-item-changes-title">
      <PanelHeader id="reference-item-changes-title" title="Заявки на изменение записей" />
      <section
        aria-label="Фильтры заявок на изменение"
        className="grid grid-cols-[minmax(0,1fr)_342px] gap-3 border-b border-line-in px-4 pb-4"
      >
        <div className="flex flex-col">
          <label htmlFor={searchId} className="pb-2 text-12 text-ink-3">Поиск</label>
          <span className="relative">
            <Icon name="search" size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
            <Input id={searchId} type="search" placeholder="Код записи или локализованное название" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10! font-medium!" />
          </span>
        </div>
        <div className="flex flex-col">
          <label htmlFor={statusId} className="pb-2 text-12 text-ink-3">Статус</label>
          <Select id={statusId} value={status} onChange={(e) => setStatus(e.target.value)} className="w-full [&_select]:font-medium">
            <option value="">Все статусы</option>
            {changeStatuses.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </div>
      </section>

      {state === 'error' && (
        <StateBlock
          role="alert"
          icon="info"
          title="Сервис справочников недоступен"
          description="Сервис-источник временно недоступен"
          action={<RetryButton onClick={() => { setState('loading'); window.setTimeout(() => setState('ready'), 450); }} />}
        />
      )}
      {state === 'loading' && <StateBlock icon="refresh" title="Загружаем заявки на изменение..." />}
      {state === 'ready' &&
        (filtered ? (
          <StateBlock icon="search" title="Подходящих заявок нет" description="Измените текст поиска или фильтр статуса и повторите попытку." />
        ) : (
          <StateBlock icon="inbox" title="Заявок на изменение нет" description="Для этого опубликованного справочника ещё не предложено изменений записей." />
        ))}
    </Panel>
  );
}

/* ------------------------------------------------------------------------ */
/* История версий — Figma 148:746                                           */
/* ------------------------------------------------------------------------ */

export function ReferenceVersionHistorySection({ directory }: { directory: ReferenceDirectory }) {
  const [page, setPage] = useState(1);
  const versions = [...directory.versions].sort((a, b) => b.version - a.version);
  const current = versions.find((v) => v.status === 'published')?.version;
  const pages = Math.max(1, Math.ceil(versions.length / HISTORY_PAGE_SIZE));
  const visible = versions.slice((page - 1) * HISTORY_PAGE_SIZE, page * HISTORY_PAGE_SIZE);
  const code = encodeURIComponent(directory.code);

  const columns: Column<ReferenceVersion>[] = [
    {
      key: 'version', header: 'Версия',
      cell: (v) => (
        <Link to={`/references/${code}/versions/${v.version}`} className="inline-flex items-center gap-2 rounded-10 text-blue-ink hover:underline">
          Версия {v.version}
          {v.version === current && (
            <span className="inline-flex min-h-6 items-center rounded-pill bg-blue-tint px-[9px] font-medium">Текущая</span>
          )}
        </Link>
      ),
    },
    { key: 'status', header: 'Статус', cell: (v) => <RefStatusIcon status={v.status} /> },
    { key: 'reason', header: 'Причина изменения', cell: (v) => v.changeReason ?? '—' },
    { key: 'updated', header: 'Обновлено', cell: (v) => formatDate(v.updatedAt) },
    { key: 'approvedBy', header: 'Согласовал', cell: (v) => v.approvedBy ?? '—' },
    { key: 'approvedAt', header: 'Дата согласования', cell: (v) => formatDate(v.approvedAt) },
  ];

  return (
    <Panel labelledBy="reference-versions-title">
      <PanelHeader id="reference-versions-title" title="История версий" count={`Версий: ${versions.length}`} />
      {versions.length > 0 ? (
        <DataTable columns={columns} rows={visible} rowKey={(v) => String(v.version)} />
      ) : (
        <StateBlock icon="info" title="История версий пуста" description="Сервер не вернул ни одной версии этого справочника." />
      )}
      <TablePager page={page} pages={pages} onPage={setPage} />
    </Panel>
  );
}

/* ------------------------------------------------------------------------ */
/* Качество версии — Figma 149:178                                          */
/* ------------------------------------------------------------------------ */

export function ReferenceVersionQualitySection({ directory }: { directory: ReferenceDirectory }) {
  const blockers = directory.blockers ?? [];
  const ready = blockers.length === 0;
  return (
    <Panel labelledBy="reference-quality-title">
      <PanelHeader
        id="reference-quality-title"
        title="Качество версии"
        count="Серверная проверка данных этой версии."
        aside={<StatusPill tone={ready ? 'green' : 'amber'}>{ready ? 'Проверка пройдена' : 'Найдены проблемы'}</StatusPill>}
      />
      {ready ? (
        <div className="px-4 pb-4">
          <p className="text-14 font-medium text-ink">Проблем с качеством не найдено</p>
          <p className="pt-1 text-14 text-ink-2">Сервер считает эту версию готовой к использованию.</p>
        </div>
      ) : (
        <div className="px-4 pb-4">
          <h3 className="h3 text-ink">Препятствия публикации</h3>
          <ul className="grid gap-3 pt-3">
            {blockers.map((b) => (
              <li key={b.code} className="grid grid-cols-[278px_minmax(0,1fr)] gap-4 text-14">
                <b className="font-medium text-ink">{b.label}</b>
                <span className="text-ink-2">{b.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}

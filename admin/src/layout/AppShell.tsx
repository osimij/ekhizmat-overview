import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useMatches, useNavigate } from 'react-router-dom';
import { Avatar, ConfirmDialog, Icon, IconButton, Menu, SearchInput } from '@/components';
import { cn } from '@/lib/cn';
import logo from '@/assets/logo.png';
import { findActive, navGroups, type NavItem } from './nav';
import { ShellProvider, useShell, type TopBarBack } from './shell';

import { DashboardTools, useIdentity } from '@/pages/overview/DashboardTools';
import { changeLanguage, changeTheme } from '@/pages/overview/dashboard';

export type RouteHandle = {
  /** Title shown in the top bar. */
  title?: string;
  /** When set, the top bar shows a search field with this placeholder. */
  search?: string;
  /** Back link shown before the title ("Реестр шаблонов › …"). Pages can override via useTopBar(). */
  back?: TopBarBack;
};

export function AppShell() {
  return (
    <ShellProvider>
      <ShellLayout />
    </ShellProvider>
  );
}

function useMedia(query: string) {
  const [matches, setMatches] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

/**
 * "Inset" shell: chrome sits on a tinted canvas, the page is a sheet floating
 * on it. Flat nav with group captions; identity + language live in the
 * sidebar foot, so the top bar only carries page context.
 * Rail is 248px; below 1024px (or browser zoom) it starts as a 64px icon rail.
 * The user's toggle wins until the viewport crosses that breakpoint.
 */
function ShellLayout() {
  const compact = useMedia('(max-width: 1023px)');
  const [pref, setPref] = useState<boolean | null>(null);
  useEffect(() => setPref(null), [compact]);
  const phone = useMedia('(max-width: 639px)');
  const collapsed = pref ?? compact;

  const matches = useMatches();
  const handle = [...matches].reverse().find((m) => (m.handle as RouteHandle | undefined)?.title)?.handle as RouteHandle | undefined;

  return (
    <div className={cn('grid min-h-dvh bg-canvas', collapsed || phone ? 'grid-cols-[64px_minmax(0,1fr)]' : 'grid-cols-[248px_minmax(0,1fr)]')}>
      <div className="sticky top-0 z-40 h-dvh">
        {phone && !collapsed && <button aria-label="Закрыть меню" className="fixed inset-0 bg-scrim" onClick={() => setPref(true)} />}
        <div className={cn('bg-canvas', phone && !collapsed && 'relative w-[248px]')} onClick={e => { if (phone && (e.target as Element).closest('a')) setPref(true); }}>
          <Rail collapsed={collapsed} />
        </div>
      </div>
      {/* The sheet. Window scroll is kept (pages call window.scrollTo); the sticky
          header carries an 8px canvas strip so content never shows above the sheet. */}
      <div className="flex min-w-0 flex-col pb-2 pr-2">
        <TopBar
          title={handle?.title ?? ''}
          search={handle?.search}
          back={handle?.back}
          collapsed={collapsed}
          onToggle={() => setPref(!collapsed)}
        />
        <main className="min-w-0 flex-1 rounded-b-14 border border-t-0 border-line-in bg-bg">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function useFoldedGroups(): [string[], (key: string) => void] {
  const [folded, setFolded] = useState<string[]>([]);
  return [folded, key => setFolded(cur => cur.includes(key) ? cur.filter(k => k !== key) : [...cur, key])];
}

const tajik: Record<string, string> = {
  'Админ': 'Маъмур', 'Обзор': 'Шарҳ', 'Панель управления': 'Панели идоракунӣ',
  'Услуги': 'Хизматҳо', 'Все услуги': 'Ҳамаи хизматҳо', 'Жизненные ситуации': 'Ҳолатҳои ҳаётӣ',
  'Формы': 'Шаклҳо', 'Готовые поля': 'Майдонҳои тайёр', 'Процессы BPMN': 'Равандҳои BPMN',
  'Правила DMN': 'Қоидаҳои DMN', 'Маршруты и SLA': 'Масирҳо ва SLA', 'Шаблоны': 'Қолабҳо',
  'Документы': 'Ҳуҷҷатҳо', 'Уведомления': 'Огоҳиҳо', 'НСИ': 'Маълумотномаҳо',
  'Справочники': 'Маълумотномаҳо', 'Очередь согласования НСИ': 'Навбати мувофиқасозӣ',
  'Категории услуг': 'Гурӯҳҳои хизматҳо', 'Реестр услуг': 'Феҳристи хизматҳо',
  'Поиск услуги, ведомства или кода...': 'Ҷустуҷӯи хизмат, идора ё рамз...',
};
function translate(label: string, lang: string) {
  return lang === 'tg' ? tajik[label] ?? label : label;
}

/** Group items with children flattened (Все услуги → Жизненные ситуации); children render at the same level as their parent. */
const flatItems = (items: NavItem[]) =>
  items.flatMap((i) => [{ ...i, depth: 0 }, ...(i.children ?? []).map((c) => ({ ...c, depth: 1 }))]);

function Rail({ collapsed }: { collapsed: boolean }) {
  const { pathname } = useLocation();
  // Longest-prefix match, so sub-pages such as /services/new also mark "Все услуги".
  const active = findActive(pathname);
  const user = useIdentity();
  const { lang, theme } = user;
  const [confirmLogout, setConfirmLogout] = useState(false);
  const navigate = useNavigate();
  const [folded, toggleFold] = useFoldedGroups();

  return (
    // Only the nav scrolls, so the profile menu can overflow the rail.
    <aside className="sticky top-0 z-40 flex h-dvh flex-col px-2.5 pb-2.5 pt-3">
      <Link to="/" aria-label="eKhizmat" className={cn('flex h-10 items-center gap-2.5 rounded-10 px-2', collapsed && 'justify-center px-0')}>
        <img src={logo} alt="" className="size-6 object-contain" />
        {!collapsed && (
          <span className="flex items-baseline gap-1.5">
            <span className="text-14 font-medium text-ink">eKhizmat</span>
            <span className="text-12 text-ink-3">{translate('Админ', lang)}</span>
          </span>
        )}
      </Link>

      <nav aria-label="Основная навигация" className="-mx-2.5 mt-4 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-none px-2.5 pb-4">
        {navGroups.map((group, gi) => {
          // Groups of two or more items fold from their caption. A folded group still shows the
          // current page, so you never lose where you are. The icon rail never folds.
          const foldable = !collapsed && flatItems(group.items).length > 1;
          const isFolded = foldable && folded.includes(group.key);
          return (
          <section key={group.key} aria-label={translate(group.label, lang)} className="flex flex-col gap-px">
            {collapsed
              ? gi > 0 && <div className="mx-auto mb-1 h-px w-6 bg-line" aria-hidden />
              : foldable ? (
                <h2>
                  <button
                    type="button"
                    onClick={() => toggleFold(group.key)}
                    aria-expanded={!isFolded}
                    className="group/cap flex h-6 w-full items-center gap-1 rounded-7 px-2.5 text-left text-12 text-ink-3 hover:text-ink-2"
                  >
                    {translate(group.label, lang)}
                    <Icon
                      name="chev-d"
                      size={13}
                      className={cn(
                        'transition-[transform,opacity] duration-150',
                        isFolded ? '-rotate-90 opacity-100' : 'opacity-0 group-hover/cap:opacity-100 group-focus-visible/cap:opacity-100',
                      )}
                    />
                  </button>
                </h2>
              ) : <h2 className="flex h-6 items-center px-2.5 text-12 text-ink-3">{translate(group.label, lang)}</h2>}
            {flatItems(group.items).filter((item) => !isFolded || item.href === active?.item.href).map((item) => {
              const on = item.href === active?.item.href;
              const count = typeof item.count === 'function' ? item.count() : item.count;
              return (
                <Link
                  key={item.key}
                  to={item.href}
                  title={collapsed ? translate(item.label, lang) : undefined}
                  aria-label={collapsed ? translate(item.label, lang) : undefined}
                  aria-current={on ? 'page' : undefined}
                  className={cn(
                    'flex min-h-8 items-center gap-2.5 rounded-10 py-1.5 text-13 transition-colors',
                    collapsed ? 'justify-center' : 'px-2.5',
                    // Current page: a raised white chip, the same surface as the sheet (not color alone).
                    on
                      ? 'bg-panel text-ink shadow-[0_0_0_1px_rgb(27_29_32/6%),0_1px_2px_rgb(27_29_32/6%)]'
                      : 'text-ink-2 hover:bg-hover hover:text-ink',
                  )}
                >
                  <Icon name={item.icon} size={17} className={cn('shrink-0', on && 'text-blue-ink')} />
                  {!collapsed && <span className="min-w-0 flex-1">{translate(item.label, lang)}</span>}
                  {!collapsed && count !== undefined && <span className="text-12 tabular-nums text-ink-3">{count}</span>}
                </Link>
              );
            })}
          </section>
          );
        })}
      </nav>

      <Menu
        side={collapsed ? 'right' : 'top'}
        align="start"
        className="w-[264px] rounded-14 p-1.5"
        trigger={({ open, toggle }) => (
          <button
            type="button"
            onClick={toggle}
            aria-haspopup="menu"
            aria-expanded={open}
            data-admin-profile-trigger="" aria-label="Открыть меню профиля"
            className={cn(
              'flex w-full items-center gap-2.5 rounded-10 p-1.5 text-left transition-colors hover:bg-hover',
              open && 'bg-hover',
              collapsed && 'justify-center',
            )}
          >
            <Avatar initials={user.initials} size={32} className="text-12" />
            {!collapsed && (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-13 text-ink">{user.name}</span>
                  <span className="block truncate text-12 text-ink-3">{user.roles[0]}</span>
                </span>
                <Icon name="sort" size={15} className="text-ink-3" />
              </>
            )}
          </button>
        )}
      >
        {(close) => (
          <div id="admProfilePop">
            <div className="flex items-center gap-3 px-2.5 pb-2.5 pt-2">
              <Avatar initials={user.initials} size={40} />
              <div className="min-w-0">
                <p className="truncate text-14 font-medium text-ink">{user.name}</p>
                <p className="truncate text-12 text-ink-3">{user.email}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1 px-2.5 pb-2.5">
              {user.roles.map((r: string) => (
                <span key={r} className="rounded-pill bg-field-on-panel px-2 py-0.5 text-12 text-ink-2">{r}</span>
              ))}
            </div>
            <div className="mx-1 h-px bg-line-in" />
            <div className="flex items-center justify-between gap-3 px-2.5 py-2">
              <span className="text-13 text-ink-2">{lang === 'tg' ? 'Забон' : 'Язык'}</span>
              <LangSwitch value={lang} onChange={changeLanguage} />
            </div>
            <div className="flex items-center justify-between gap-3 px-2.5 py-2">
              <span className="text-13 text-ink-2">{lang === 'tg' ? 'Намуд' : 'Тема'}</span>
              <div role="radiogroup" aria-label="Тема" className="flex rounded-10 bg-field-on-panel p-0.5">
                {['system','light','dark'].map((mode,i) => <button key={mode}
                  type="button" data-admin-theme-choice={mode} role="radio" aria-checked={theme === mode}
                  aria-label={(lang === 'tg' ? ['Система','Равшан','Торик'] : ['Системная','Светлая','Тёмная'])[i]}
                  onClick={() => changeTheme(mode)}
                  className="grid size-8 place-items-center rounded-10 text-ink-2 aria-checked:bg-panel aria-checked:shadow-raised">
                  <svg aria-hidden="true" className="size-4 fill-none stroke-current" strokeWidth={1.7}>
                    <use href={'/design-system/assets/icons.svg#i-' + ['theme-system','sun','moon'][i]} />
                  </svg>
                </button>)}
              </div>
            </div>
            <div className="mx-1 h-px bg-line-in" />
            <button
              type="button"
              role="menuitem"
              onClick={() => { close(); setConfirmLogout(true); }}
              className="mt-1 flex w-full items-center gap-3 rounded-10 px-2.5 py-2 text-left text-13 text-ink transition-colors hover:bg-hover"
            >
              <Icon name="out" size={17} className="text-ink-2" />
              {lang === 'tg' ? 'Баромадан' : 'Выйти'}
            </button>
          </div>
        )}
      </Menu>

      <ConfirmDialog
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={() => { setConfirmLogout(false); navigate('/'); }}
        icon={<Icon name="out" size={20} />}
        title="Выйти из учётной записи?"
        description="Вы уверены, что хотите выйти из панели администратора?"
        confirmLabel="Выйти"
        tone="primary"
      />
    </aside>
  );
}

function LangSwitch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Язык интерфейса" className="grid w-[96px] grid-cols-2 gap-0.5 rounded-10 bg-field-on-panel p-0.5">
      {['ru', 'tg'].map((l) => (
        <button
          key={l === 'tg' ? 'tj' : l}
          type="button"
          role="radio"
          aria-checked={value === l}
          onClick={() => onChange(l)}
          className={cn(
            'h-7 rounded-10 text-12 uppercase transition-colors',
            value === l ? 'bg-panel text-ink shadow-[0_1px_2px_rgb(0_0_0/8%)]' : 'text-ink-3 hover:text-ink',
          )}
        >
          {l === 'tg' ? 'tj' : l}
        </button>
      ))}
    </div>
  );
}

function TopBar({
  title, search, back: routeBack, collapsed, onToggle,
}: { title: string; search?: string; back?: TopBarBack; collapsed: boolean; onToggle: () => void }) {
  const { query, setQuery, override } = useShell();
  const { pathname } = useLocation();
  useEffect(() => setQuery(''), [pathname, setQuery]);
  const back = override.back ?? routeBack;
  const { lang } = useIdentity();
  const shown = translate(override.title ?? title, lang);

  return (
    <div className="sticky top-0 z-30 bg-canvas pt-2">
      <header className="flex h-12 items-center gap-1 sm:gap-2 rounded-t-14 border border-b-line border-line-in bg-panel/95 px-3 backdrop-blur-[12px] max-sm:px-1">
        <IconButton data-ekh-side-toggle="" aria-expanded={!collapsed} label={collapsed ? 'Развернуть панель' : 'Свернуть панель'} onClick={onToggle} className="size-7">
          <Icon name="panel-left" size={15} />
        </IconButton>
        <span className="mx-1 h-4 w-px bg-line" aria-hidden />
        {back && (
          <>
            <Link to={back.to} className="hidden sm:block shrink-0 rounded-10 px-1.5 py-1 text-13 text-ink-3 transition-colors hover:bg-hover hover:text-ink">
              {translate(back.label, lang)}
            </Link>
            <Icon name="chev-r" size={14} className="shrink-0 text-ink-faint" />
          </>
        )}
        {/* Title may truncate; the full text is in the tooltip and the page's own h1. */}
        <span title={shown} className="min-w-0 truncate px-1 text-13 font-medium text-ink">{shown}</span>
        <div className="flex min-w-0 flex-1 justify-end">
          {search && (
            <SearchInput
              placeholder={translate(search, lang)}
              aria-label={translate(search, lang)}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full max-w-[320px]"
            />
          )}
        </div>
        <DashboardTools />
        <div data-platform-switcher-host="" className="flex" />
      </header>
    </div>
  );
}

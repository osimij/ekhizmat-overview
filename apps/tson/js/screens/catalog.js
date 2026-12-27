/* ============================================================
   S4 · Выбор услуги (каталог) · #/session/catalog  (§6/S4)

   «Найти услугу за секунды. Поиск — главный сценарий, категории — второй».

   Приёмка §6/S4: от «пустого поиска» до старта оформления типовой услуги —
   ≤ 4 действия. Считается так: фокус уже в поиске (0), набрать (1), Enter —
   открыть drawer (2), Enter — начать оформление (3), подтвердить скоуп (4).
   Поэтому автофокус здесь не украшение, а часть счёта, а ↑↓/Enter обязаны
   работать без единого клика.
   ============================================================ */
/* Услугу по талону гражданин выбрал ещё в терминале. После входа выбирать
   нечего, поэтому шаг «Услуга» показывает только её (renderTicketService):
   что принести, какой доступ запросим, одна кнопка. Гостю без профиля доступна
   единственная услуга, и выбирать ему тоже нечего (renderGuestService).
   Каталог остаётся там, где услугу действительно выбирают: справка с главной,
   приём без талона, намеренная смена услуги и талон на услугу, которая сейчас
   не работает. */
import { h, mount, icon, scene, drawerLayer, statusIcon } from '../ui.js';
import { t, errText, serviceTitle } from '../i18n.js';
import { dispatch, getState, patchSession, STEP, ST } from '../store.js';
import { catalog } from '../mock/api.js';
import { searchField } from '../fields.js';
import { fmtTerm, fmtFee } from '../format.js';
import { requestScope, missingScopes, SCOPE_ICON } from '../scope.js';
import { CATEGORIES, CATEGORY, SITUATIONS, SERVICE, FREQUENT } from '../mock/data.js';

/* readonly — справочный просмотр каталога вне приёма (§6/S1: «оператор может
   проконсультировать без идентификации», Д-09). Тот же поиск, те же категории
   и та же карточка услуги, но без старта оформления: гражданина ещё нет, а
   значит, нет ни сессии, ни скоупов, ни данных. Один модуль на оба режима —
   потому что это буквально один каталог, и две реализации разошлись бы в
   первый же день (ровно как S5 и панель S6). */
export function renderCatalog(host, { readonly = false } = {}) {
  const { session, ticket, identify } = getState();
  const svc = SERVICE[ticket?.service?.id];
  if (session?.guest && !readonly) return renderGuestService(host, svc);
  return svc && !readonly && !identify?.changing
    ? renderTicketService(host, svc)
    : renderBrowse(host, { readonly });
}

/* Услуга из талона, одна на экране. Анатомия — как у ответа реестра на S2:
   заголовок с фактами, карточка со следующим шагом, тихая отмена под ней. */
function renderTicketService(host, svc) {
  let dead = false;
  let leave = () => {};
  const choosing = getState().app === ST.CHOOSE;

  const act = svc.unavailable
    ? h('button', { class: 'btn btn--primary', type: 'button', onClick: () => { leave = renderBrowse(host); } },
        t('desk.otherService'))
    : h('button', { class: 'btn btn--primary', type: 'button', onClick: () => startService(svc, () => dead) },
        t(choosing ? 'desk.request' : 'catalog.start'));

  mount(host, h('div', { class: 'canvas s-gate s-service' },
    serviceHead(svc),
    h('div', { class: 'panel s-service__card' },
      svc.unavailable
        ? h('div', { class: 'banner banner--warn', role: 'status' }, icon('warn'),
            h('span', { class: 'banner__text' }, t('catalog.unavailableHint')))
        : [
            svc.docs.length ? serviceGroup('catalog.needFromCitizen', svc.docs.map(d =>
              ['doc', d.name, d.required ? null : t('catalog.optional')])) : null,
            serviceGroup('catalog.needAccess', svc.scopes.map(id => [SCOPE_ICON[id] || 'doc', t(`consent.scope.${id}`)])),
          ],
      act),
    choosing
      ? h('button', { class: 'btn btn--ghost s-service__cancel', type: 'button', onClick: () => dispatch('CANCEL') },
          t('common.cancelVisit'))
      : null));
  act.focus();

  return () => { dead = true; leave(); };
}

/* Гость: профиля нет, поэтому услугу из талона оформить нельзя. Экран говорит
   это первым делом и предлагает то, что можно: запись на приём. Второй выход
   ведёт к поиску профиля — гражданин мог передумать или найти паспорт. */
function renderGuestService(host, wanted) {
  let dead = false;
  const svc = Object.values(SERVICE).find(s => s.guest);
  const act = h('button', { class: 'btn btn--primary', type: 'button', onClick: () => startService(svc, () => dead) },
    t('catalog.start'));

  mount(host, h('div', { class: 'canvas s-gate s-service' },
    serviceHead(svc),
    h('div', { class: 'panel s-service__card' },
      wanted && !wanted.guest
        ? h('div', { class: 'banner banner--info' }, icon('info'),
            h('span', { class: 'banner__text' }, t('guest.needProfile', { service: serviceTitle(wanted) })))
        : null,
      serviceGroup('catalog.needFromCitizen', svc.form.sections.flatMap(s => s.fields)
        .map(f => [GUEST_ICON[f.type] || 'mail', f.label])),
      act),
    h('button', { class: 'btn btn--ghost s-service__cancel', type: 'button', onClick: () => dispatch('GUEST_LEAVE') },
      t('guest.findProfile'))));
  act.focus();

  return () => { dead = true; };
}

const GUEST_ICON = { select: 'building', date: 'calendar' };

function serviceHead(svc) {
  return h('header', { class: 's-service__head' },
    h('h1', { class: 'page-title' }, serviceTitle(svc)),
    h('p', { class: 's-service__facts' },
      [`${t('catalog.term')}: ${fmtTerm(svc)}`, `${t('catalog.fee')}: ${fmtFee(svc)}`].join(' · ')));
}

function serviceGroup(title, rows) {
  return h('section', { class: 's-service__group' },
    h('h2', { class: 'label' }, t(title)),
    h('ul', { class: 's-service__list' }, ...rows.map(([glyph, text, note]) =>
      h('li', {}, icon(glyph, { size: 20 }), h('span', { class: 'grow' }, text),
        note ? h('span', { class: 'small ink-2' }, note) : null))));
}

function renderBrowse(host, { readonly = false } = {}) {
  let dead = false;
  let filter = null;          // {kind: 'cat'|'situation', id, name}
  let results = [];
  let cursor = -1;
  let closeDrawer = null;
  let seq = 0;                // гонка живого поиска: отвечает только последний
  const choosing = getState().app === ST.CHOOSE;
  // Недоступную услугу из талона не советуем: из-за неё сюда и пришли.
  const fromTicket = !readonly && SERVICE[getState().ticket?.service?.id];
  const ticketService = fromTicket && !fromTicket.unavailable ? fromTicket : null;

  const search = searchField({ placeholder: t('catalog.search'), onInput: onSearch });
  const browse = h('div', { class: 's-catalog__browse' });
  /* Список результатов — динамическая область: скринридер обязан услышать,
     что выдача изменилась (§7). role="listbox" не украшение: визуальный курсор
     ↑↓ живёт отдельно от фокуса (фокус остаётся в поиске, иначе стрелки
     перестанут печатать), и без aria-activedescendant этот курсор существует
     только для зрячих (§9). */
  const list = h('div', {
    class: 's-catalog__results', hidden: true,
    role: 'listbox', 'aria-label': t('catalog.title'), 'aria-live': 'polite',
  });

  mount(host,
    h('div', { class: 'canvas s-catalog' },
      readonly
        ? h('div', { class: 'row between s-catalog__head' },
            h('div', { class: 'stack g-1' },
              h('h1', { class: 'page-title' }, t('catalog.viewTitle')),
              h('p', { class: 'small ink-2' }, t('catalog.viewLead'))),
            h('button', {
              class: 'btn btn--secondary btn--s',
              onClick: () => { location.hash = '#/idle'; },
            }, icon('chev-l', { size: 20 }), t('catalog.viewBack')))
        : h('header', { class: 'row between' },
            h('h1', { class: 'page-title' }, t('catalog.title')),
            choosing ? h('button', { class: 'btn btn--ghost s-catalog__cancel', onClick: () => dispatch('CANCEL') },
              t('common.cancelVisit')) : null),
      search.el,
      browse,
      list));

  drawBrowse();
  loadCounts();

  // Автофокус синхронно (см. README «Два правила, которые легко сломать»).
  search.input.focus();

  // Esc здесь не ловим: drawer — слой, а слои закрывает общий обработчик
  // в app.js (§9 «Esc закрывает верхний слой»). Второй перехват означал бы
  // две разные лестницы закрытия на одном экране.
  const onKey = e => {
    if (!results.length || list.hidden) return;

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      move(e.key === 'ArrowDown' ? 1 : -1);
    }
    if (e.key === 'Enter' && cursor >= 0 && document.activeElement === search.input) {
      e.preventDefault();
      open(results[cursor]);
    }
  };
  addEventListener('keydown', onKey);

  return () => {
    dead = true;
    removeEventListener('keydown', onKey);
    closeDrawer?.();
  };

  /* ---------- живой поиск (§6/S4) ---------- */
  async function onSearch(q) {
    const my = ++seq;
    const s = q.trim();
    filter = null;

    results = []; cursor = -1;
    if (s.length < 2) return showBrowse();

    // Скелетоны сразу: мок отвечает за 200ms, бэкенд — за сколько ответит.
    showResults([skelRow(), skelRow(), skelRow()]);

    try {
      const r = await catalog.search(s);
      if (dead || my !== seq) return;      // приехал ответ на устаревший запрос
      results = r;
      cursor = results.length ? 0 : -1;
      showResults(results.length
        ? results.map((svc, i) => row(svc, i, s))
        : [empty(s)]);
    } catch (e) {
      if (dead || my !== seq) return;
      showResults([h('div', { class: 'panel empty', role: 'alert' },
        scene('state-no-connection'), h('span', { class: 'empty__title' }, errText(e)),
        h('button', { class: 'btn btn--secondary', onClick: () => onSearch(search.input.value) }, t('common.retry')))]);
    }
  }

  function showBrowse() {
    results = []; cursor = -1;
    browse.hidden = false;
    list.hidden = true;
    search.input.setAttribute('aria-expanded', 'false');
    search.input.removeAttribute('aria-activedescendant');
  }

  function showResults(nodes) {
    browse.hidden = true;
    list.hidden = false;
    search.input.setAttribute('aria-expanded', 'true');
    mount(list, ...nodes);
    if (filter && results.length) list.prepend(filterChip());
    // Курсор стоит на первой строке уже при выдаче, а не только после ↑↓,
    // — значит и объявлен он должен быть сразу.
    paint();
  }

  function move(d) {
    const rows = [...list.querySelectorAll('.srv-row')];
    if (!rows.length) return;
    cursor = (cursor + d + rows.length) % rows.length;
    paint();
    rows[cursor].scrollIntoView({ block: 'nearest' });
  }

  /* Курсор ↑↓ и мышь ведут одну и ту же подсветку: если бы у них были разные
     состояния, Enter после наведения мышью открывал бы не то, на что смотрит
     оператор. */
  function paint() {
    const rows = [...list.querySelectorAll('.srv-row')];
    rows.forEach((el, i) => {
      const on = i === cursor;
      el.classList.toggle('is-cursor', on);
      el.setAttribute('aria-selected', String(on));
    });
    // Курсор объявляется через активный потомок поля поиска — там, где сейчас
    // фокус. Без этого ↑↓ двигали подсветку молча.
    const active = rows[cursor];
    if (active) search.input.setAttribute('aria-activedescendant', active.id);
    else search.input.removeAttribute('aria-activedescendant');
  }

  function drawBrowse() {
    const frequent = FREQUENT.filter(id => id !== ticketService?.id);
    mount(browse,
      h('div', { class: 's-catalog__cols' },
        h('div', { class: 'stack g-6' },
          h('section', { class: 'stack g-3' },
            h('h2', { class: 'h3' }, t('catalog.categories')),
            h('div', { class: 'panel s-catalog__cats' }, ...CATEGORIES.map(catCard))),
          h('section', { class: 'stack g-3' },
            h('h2', { class: 'h3' }, t('catalog.situations')),
            h('div', { class: 'row wrap g-2' },
              ...SITUATIONS.map(s => h('button', {
                class: `chip hue-${s.hue} s-catalog__situation`,
                onClick: () => setFilter({ kind: 'situation', id: s.id, name: s.name }),
              }, icon(s.icon, { size: 16 }), s.name))))),
        h('aside', { class: 'stack g-6' },
          ticketService ? recommendation(ticketService) : null,
          h('section', { class: 'stack g-3' },
            h('h2', { class: 'h3' }, t('catalog.frequent')),
            h('div', { class: 'panel stack g-1 s-catalog__frequent' },
              ...frequent.map(id => h('button', { class: 's-catalog__freq', onClick: () => open(SERVICE[id]) },
                h('span', { class: 'grow' }, serviceTitle(SERVICE[id])),
                icon('chev-r', { size: 16, cls: 'ink-faint' }))))))));
  }

  function recommendation(svc) {
    return h('section', { class: 'stack g-3' },
      h('h2', { class: 'h3' }, t('desk.ticketService')),
      h('div', { class: 'panel stack g-4 s-catalog__ticket' },
        h('div', { class: 'stack g-1' },
          h('h3', { class: 'h2--card' }, serviceTitle(svc)),
          h('p', { class: 'small ink-2' }, [fmtTerm(svc), fmtFee(svc)].join(' · '))),
        h('div', { class: 'stack g-2' },
          h('span', { class: 'label' }, t('catalog.needFromCitizen')),
          ...svc.docs.map(d => h('div', { class: 'row-start g-2' }, icon('doc', { size: 16 }),
            h('span', {}, d.name, d.required ? '' : ' · ' + t('catalog.optional'))))),
        h('button', { class: 'btn btn--primary', onClick: () => begin(svc) },
          t(choosing ? 'desk.request' : 'catalog.start'))));
  }

  function catCard(c) {
    return h('button', {
      class: `s-catalog__cat hue-${c.hue}`,
      onClick: () => setFilter({ kind: 'cat', id: c.id, name: c.name }),
    },
      h('span', { class: 's-catalog__glyph' }, icon(c.icon, { size: 20 })),
      h('span', { class: 'grow s-catalog__catname' }, c.name),
      icon('chev-r', { size: 16, cls: 'ink-faint' }));
  }

  async function loadCounts() {
    try { await catalog.list(); } catch (e) {
      if (dead) return;
      browse.prepend(h('div', { class: 'banner banner--warn' },
        icon('warn'), h('span', { class: 'banner__text' }, t('catalog.offline'))));
    }
  }

  /* ---------- фильтр по категории/ситуации ---------- */
  function setFilter(f) {
    filter = f;
    const ids = f.kind === 'situation'
      ? SITUATIONS.find(s => s.id === f.id).services
      : Object.values(SERVICE).filter(s => s.cat === f.id).map(s => s.id);

    results = ids.map(id => SERVICE[id]).filter(Boolean);
    cursor = results.length ? 0 : -1;
    showResults(results.length ? results.map((svc, i) => row(svc, i, '')) : [emptyCategory()]);
    search.input.value = '';
    search.input.focus();
  }

  function filterChip() {
    return h('div', { class: 'row g-2 s-catalog__filter' },
      h('span', { class: 'small ink-2' }, t('catalog.filtered', { name: filter.name })),
      h('button', { class: 'btn btn--ghost btn--s', onClick: () => { filter = null; showBrowse(); } },
        icon('x', { size: 16 }), t('catalog.reset')));
  }

  /* ---------- строка результата ---------- */
  function row(svc, i, q) {
    const c = CATEGORY[svc.cat];
    const el = h('button', {
      class: `panel srv-row${i === cursor ? ' is-cursor' : ''}${svc.unavailable ? ' srv-row--off' : ''}`,
      id: `srv-${svc.id}`, role: 'option', 'aria-selected': String(i === cursor),
      onClick: () => open(svc),
      onMouseEnter: () => { cursor = i; paint(); },
    },
      h('span', { class: `srv-row__glyph hue-${c.hue}` }, icon(c.icon, { size: 20 })),
      h('span', { class: 'srv-row__body' },
        h('span', { class: 'srv-row__name' }, ...highlight(serviceTitle(svc), q)),
        h('span', { class: 'small ink-faint' },
          `${c.name} · ${t('catalog.no')} `,
          ...highlight(svc.no, q),
          ` · ${fmtTerm(svc)} · ${fmtFee(svc)}`),
        // Услуга могла найтись по синониму, которого нет ни в названии, ни в
        // номере, — и тогда строка выглядит как случайная (Д-18). Показываем,
        // чем именно совпало: «прописка» → «Адресная регистрация».
        matchedSynonym(svc, q)),
      svc.guest ? h('span', { class:'audience-badge audience-badge--guest' }, icon('user', { size:14 }), t('guest.badge')) : null,
      svc.unavailable
        ? statusIcon('warning', svc.unavailable, { iconName:'info' })
        : icon('chev-r', { size: 20, cls: 'ink-faint' }));

    return el;
  }

  /* Та же анатомия, что у готовой строки: значок 40 и две строки текста. */
  function skelRow() {
    return h('div', { class: 'panel srv-row srv-row--skel' },
      h('span', { class: 'skel srv-row__glyph' }),
      h('span', { class: 'srv-row__body' },
        h('span', { class: 'skel skel--line' }), h('span', { class: 'skel skel--line' })));
  }

  function emptyCategory() {
    return h('div', { class: 'panel empty' },
      scene('state-nothing-found'),
      h('span', { class: 'empty__title' }, t('catalog.catEmpty')),
      h('span', { class: 'empty__hint' }, t('catalog.catEmptyHint')),
      h('button', { class: 'btn btn--secondary', onClick: () => { filter = null; showBrowse(); } }, t('catalog.allCats')));
  }

  function empty(q) {
    return h('div', { class: 'panel empty' },
      scene('state-nothing-found'),
      h('span', { class: 'empty__title' }, t('catalog.nothing')),
      h('span', { class: 'empty__hint' }, t('catalog.nothingHint', { q })),
      h('button', {
        class: 'btn btn--secondary',
        onClick: () => { filter = null; search.input.value = ''; search.input.focus(); showBrowse(); },
      }, t('catalog.reset')));
  }

  /* ---------- drawer услуги (§6/S4) ---------- */
  function open(svc) {
    closeDrawer?.();

    const start = readonly
      ? h('button', {
          class: 'btn btn--primary s-drawer__cta',
          onClick: () => { location.hash = '#/idle'; },
        }, t('catalog.viewBack'))
      : svc.unavailable
        // Мёртвой синей кнопки нет: оформить нельзя, зато можно выбрать другую.
        ? h('button', { class: 'btn btn--secondary s-drawer__cta', onClick: () => closeDrawer() }, t('desk.otherService'))
        : h('button', { class: 'btn btn--primary s-drawer__cta', onClick: () => begin(svc) },
            t(choosing ? 'desk.request' : 'catalog.start'));

    const node = h('aside', {
      class: 'drawer', role: 'dialog', 'aria-modal': 'false',
      'aria-label': serviceTitle(svc),
    },
      h('div', { class: 'drawer__head' },
        h('div', { class: 'stack g-2' },
          svc.guest ? h('span', { class:'audience-badge audience-badge--guest' }, icon('user', { size:14 }), t('guest.available')) : null,
          h('h2', { class: 'h2--card' }, serviceTitle(svc)),
          h('span', { class: 'small ink-faint' },
            `${CATEGORY[svc.cat].name} · ${t('catalog.term')}: ${fmtTerm(svc)}`),
          h('span', { class: 'small ink-faint' }, `${t('catalog.fee')}: ${fmtFee(svc)}`)),
        h('button', {
          class: 'btn btn--ghost btn--icon btn--s', 'aria-label': t('common.close'),
          onClick: () => closeDrawer(),
        }, icon('x', { size: 20 }))),

      svc.unavailable
        ? h('div', { class: 'banner banner--warn' }, icon('warn'),
            h('span', { class: 'banner__text' }, t('catalog.unavailableHint')))
        : null,

      readonly
        ? h('div', { class: 'banner banner--info' }, icon('info'),
            h('span', { class: 'banner__text' }, t('catalog.viewHint')))
        : null,

      h('p', { class: 'body ink-2' }, svc.about),
      h('hr', { class: 'rule' }),

      h('section', { class: 'stack g-3' },
        h('h3', { class: 'label' }, t('catalog.needFromCitizen')),
        h('ul', { class: 'check-list' }, ...svc.docs.map(d =>
          h('li', { class: 'check-item' }, icon('doc'),
            h('span', { class: 'grow' }, d.name),
            d.required ? null : h('span', { class: 'small ink-2' }, t('catalog.optional')))))),

      h('hr', { class: 'rule' }),

      h('section', { class: 'stack g-3' },
        h('h3', { class: 'label' }, t('catalog.needAccess')),
        h('ul', { class: 'check-list' }, ...scopeRows(svc))),

      h('div', { class: 'drawer__foot' }, start));

    closeDrawer = drawerLayer(node, { onClose: () => { closeDrawer = null; search.input.focus(); } });
    start.focus();
  }

  /* Тот же список, что на карточке услуги из талона. Помечен только открытый
     раздел: остальные и так стоят под «Потребуется доступ». */
  function scopeRows(svc) {
    const have = getState().session?.scopes || [];
    return (svc.scopes || []).map(id => {
      const ok = have.includes(id);
      return h('li', { class: 'check-item' },
        icon(SCOPE_ICON[id] || 'doc'),
        h('span', { class: 'grow' }, t(`consent.scope.${id}`)),
        ok ? h('span', { class: 'small ink-2' }, t('catalog.granted')) : null);
    });
  }

  /* ---------- старт оформления ---------- */
  function begin(svc) {
    return startService(svc, () => dead, () => closeDrawer?.());
  }
}

/* Старт один на оба вида шага: до согласия — запрос доступа под услугу, в
   идущем приёме — недостающие скоупы и сразу форма. */
async function startService(svc, gone, close = () => {}) {
  if (getState().app === ST.CHOOSE) {
    close();
    dispatch('ID_SENT', { service: svc.id, scopes: svc.scopes });
    return;
  }

  // §6/S4 — «Если услуга требует скоуп сверх выданного — CTA сначала
  // триггерит запрос доп. скоупа, после одобрения → S6».
  for (const scope of missingScopes(svc)) {
    const ok = await requestScope(scope, serviceTitle(svc));
    if (gone() || !ok) return;      // отказ — остаёмся на выборе услуги (§7)
  }

  close();
  patchSession({ service: svc.id, draft: null, docs: {}, application: null });
  dispatch('GOTO', { step: STEP.FORM });
}

/* Синоним, по которому нашлась услуга, — только если в названии и номере
   совпадения нет (иначе подсказка дублирует подсвеченное). */
function matchedSynonym(svc, q) {
  const s = (q || '').trim().toLowerCase();
  if (s.length < 2) return null;
  if (serviceTitle(svc).toLowerCase().includes(s) || svc.no.toLowerCase().includes(s)) return null;

  const hit = (svc.synonyms || []).find(w => w.includes(s));
  if (!hit) return null;

  return h('span', { class: 'small ink-faint' },
    `${t('catalog.matchedBy')} `,
    ...highlight(hit, s));
}

/* Подсветка совпадения (§6/S4). textContent, а не innerHTML: в поиск
   оператор вводит что угодно, и разметке там взяться неоткуда. */
function highlight(text, q) {
  if (!q || q.length < 2) return [text];

  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i === -1) return [text];

  return [
    text.slice(0, i),
    h('mark', { class: 'mark' }, text.slice(i, i + q.length)),
    text.slice(i + q.length),
  ];
}

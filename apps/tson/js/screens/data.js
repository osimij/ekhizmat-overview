/* ============================================================
   S5 · Данные гражданина · #/session/data  (§6/S5)

   Двойная роль: самостоятельный экран и правая контекст-панель S6. Один
   модуль на обе — потому что это буквально «те же вкладки» (§6/S6), и две
   реализации разошлись бы в первый же день.

   Приёмка §6/S5: «ответ мок-API для невыданного скоупа — HTTP 403 без тела
   данных; UI это честно отражает». Здесь важно, чего в коде НЕТ: закрытая
   вкладка не блюрит и не прячет значения — она их не имеет. Данных нет ни в
   DOM, ни в памяти экрана, потому что сервер их не прислал.
   ============================================================ */
import { h, mount, icon, scene, copyButton, makeTablist, note, errTone } from '../ui.js';
import { t, errText } from '../i18n.js';
import { getState, subscribe, dispatch, STEP } from '../store.js';
import { citizen } from '../mock/api.js';
import { requestScope } from '../scope.js';
import { ttlLeft } from '../session.js';
import { fmtTime } from '../format.js';
import { SCOPE_ORDER } from '../mock/data.js';

/* Самостоятельный экран (§6/S5). */
export function renderData(host) {
  const view = dataView();
  mount(host,
    h('div', { class: 'canvas s-data' },
      h('div', { class: 'row between s-data__head' },
        h('div', { class: 'stack g-1' },
          h('h1', { class: 'page-title' }, t('data.title')),
          // §6/S5 каркас: «Доступ предоставлен до 14:32» (Д-19). Считаем от
          // остатка TTL, а не от startedAt: приём могли продлить, и тогда
          // время начала уже ничего не говорит о сроке доступа.
          h('p', { class: 'small ink-2' },
            t('data.accessUntil', { t: fmtTime(Date.now() + ttlLeft()) }))),
        h('button', {
          class: 'btn btn--secondary btn--s',
          onClick: () => dispatch('GOTO', { step: getState().session.returnStep || STEP.CATALOG }),
        }, icon('chev-l', { size: 20 }), t('common.back'))),
      view.el));
  return view.destroy;
}

/* Панель-источник рядом с формой (§6/S6). Те же разделы, но строками: профиль
   уже стоит в самой форме, поэтому всё свёрнуто и открывается по одному.
   Закрытый раздел сразу запрашивает доступ. */
export function renderDataPanel(host) {
  let openId = null;
  const pane = scopePane();
  const rows = new Map(SCOPE_ORDER.map(id => {
    const hint = h('span', { class: 's-scopes__ask' });
    const mark = h('span', { class: 's-scopes__mark' });
    const btn = h('button', { class: 's-scopes__row', type: 'button', onClick: () => press(id) },
      h('span', { class: 'grow' }, t(`data.tab.${id}`)), hint, mark);
    return [id, { btn, hint, mark, item: h('li', {}, btn) }];
  }));

  const unsub = subscribe((_, event) => { if (event === 'SESSION_PATCH') draw(); });
  mount(host,
    h('section', { class: 'panel s-data--compact' },
      h('h2', { class: 'h3' }, t('data.panelTitle')),
      h('ul', { class: 's-scopes' }, ...[...rows.values()].map(r => r.item))));
  draw();

  return {
    open: id => { if (granted().includes(id) && openId !== id) toggle(id); },
    destroy() { pane.destroy(); unsub(); },
  };

  function draw() {
    for (const [id, { btn, hint, mark }] of rows) {
      const ok = granted().includes(id);
      hint.textContent = ok ? '' : t('data.ask');
      if (mark.dataset.open !== String(ok)) { mark.dataset.open = ok; mount(mark, icon(ok ? 'chev-d' : 'lock', { size: 20 })); }
      ok ? btn.setAttribute('aria-expanded', String(id === openId)) : btn.removeAttribute('aria-expanded');
    }
  }

  async function press(id) {
    if (granted().includes(id)) return toggle(id);
    if (await requestScope(id) && host.isConnected && openId !== id) toggle(id);
  }

  function toggle(id) {
    openId = openId === id ? null : id;
    pane.el.remove();
    if (openId) { rows.get(openId).item.append(pane.el); pane.load(openId); }
    draw();
  }
}

const granted = () => getState().session?.scopes || [];

/* ============================================================
   Полный экран: вкладки
   ============================================================ */
function dataView() {
  let dead = false;
  let active = null;

  const tabsEl = h('div', { class: 'tabs tabs--underline', role: 'tablist', 'aria-label': t('data.title') });
  let tabs = null;                  // клавиатурная модель таб-листа (§6)
  const pane = scopePane({ role: 'tabpanel' });
  const el = h('div', { class: 's-data__box' }, tabsEl, pane.el);

  // Выданный скоуп может появиться в любой момент — из этой же панели или из
  // каталога. Вкладка обязана ожить «без перезагрузки» (§6/S5).
  const unsub = subscribe((_, event) => {
    if (event === 'SESSION_PATCH' && !dead) drawTabs();
  });

  select('profile');

  return {
    el,
    destroy() { dead = true; pane.destroy(); unsub(); },
  };

  function drawTabs() {
    const have = granted();
    mount(tabsEl, ...SCOPE_ORDER.map(id => {
      const ok = have.includes(id);
      return h('button', {
        class: 'tab', role: 'tab', 'aria-selected': String(id === active),
        onClick: () => select(id),
      }, ok ? null : icon('lock', { size: 16 }), h('span', { class: 'tab__label', 'data-label': t(`data.tab.${id}`) }, t(`data.tab.${id}`)));
    }));
    // Вкладки перерисовываются целиком, поэтому клавиатурную модель нужно
    // навесить заново: она живёт на контейнере, а roving tabindex — на детях
    // (§6, тот же хелпер, что и у сегмента способов входа на S2).
    tabs = tabs || makeTablist(tabsEl, { onSelect: btn => select(SCOPE_ORDER[[...tabsEl.children].indexOf(btn)]) });
    tabs.sync();
  }

  function select(id) {
    active = id;
    drawTabs();
    granted().includes(id) ? pane.load(id) : locked(id);
  }

  /* ---------- невыданный скоуп ---------- */
  function locked(id) {
    pane.clear();
    mount(pane.el,
      h('div', { class: 'panel empty' },
        scene('account-security'),
        h('span', { class: 'empty__title' }, t('data.lockedTitle')),
        h('span', { class: 'empty__hint' }, t('data.lockedHint', { scope: t(`consent.scope.${id}`) })),
        h('button', {
          class: 'btn btn--primary',
          onClick: async () => {
            const ok = await requestScope(id);
            if (!dead && ok) select(id);       // вкладка оживает без перезагрузки
          },
        }, t('data.request'))));
  }
}

/* ============================================================
   Один раздел данных: загрузка, ошибка, строки
   ============================================================ */
function scopePane(attrs = {}) {
  let dead = false;
  let active = null;
  const cache = new Map();          // скоуп → данные; живёт ровно столько же,
                                    // сколько сам экран: wipe снимает его.
  const paneEl = h('div', { class: 's-data__pane', ...attrs });
  return { el: paneEl, load, clear: () => { active = null; }, destroy() { dead = true; } };

  async function load(id) {
    active = id;
    if (cache.has(id)) return paint(id, cache.get(id));

    mount(paneEl, skeleton());
    try {
      const data = await citizen.get(id);
      if (dead || active !== id) return;
      cache.set(id, data);
      paint(id, data);
    } catch (e) {
      if (dead || active !== id) return;
      if (e.code === 'NOT_FOUND') {
        mount(paneEl, noRecords('panel empty'));
        return;
      }
      mount(paneEl, note(errTone(e), e.code === 'FORBIDDEN' ? t('data.forbidden') : errText(e),
          h('button', { class: 'btn btn--ghost btn--s', onClick: () => load(id) }, t('common.retry'))));
    }
  }

  function noRecords(cls = 'empty') {
    return h('div', { class: cls, role: 'status' }, scene('state-empty'),
      h('p', { class: 'empty__title' }, t('desk.noRecords')),
      h('p', { class: 'empty__hint' }, t('desk.noRecordsHint')));
  }

  function paint(id, data) {
    const rows = ROWS[id](data);
    const src = data.source;

    mount(paneEl,
      h('div', { class: 'panel stack g-3', dataset: { scope: id } },
        // §7 «Реестр-источник недоступен» — снимок показываем, но честно
        // помечаем: свежесть подтвердить нечем.
        data.stale
          ? h('div', { class: 'banner banner--warn' },
              icon('warn'),
              h('span', { class: 'banner__text' }, t('data.stale', { registry: src?.registry || '' })))
          : null,

        rows.length ? h('div', { class: 'def' }, ...rows)
          : noRecords(),

        src
          ? h('div', { class: 'def__source' },
              icon(data.stale ? 'info' : 'check', { size: 16 }),
              h('span', {}, t('data.source', { registry: src.registry, date: src.updated })))
          : null));
  }
}

/* ============================================================
   Строки по скоупам (§5.3 «Строка данных (def-list)»)
   ============================================================ */
const ROWS = {
  profile: d => [
    row(t('data.full'), d.full, true),
    row(t('data.birth'), d.birth),
    row(t('data.inn'), group(d.inn), true, true),
    d.phone ? row(t('data.phone'), d.phone, true, true) : null,
  ].filter(Boolean),

  // §6/S2b — у сверенного паспорта показываем, кем и когда он сверен.
  // Оператор, увидевший эту строку, знает, почему S7 не просит скан: без неё
  // закрытый пункт чеклиста выглядел бы как поблажка системы, а не как факт.
  documents: d => d.items.flatMap((x, i) => [
    row(t('data.docType'), x.type),
    row(t('data.docNo'), x.no, true, true),
    row(t('data.docIssued'), `${x.issued} · ${x.by}`),
    x.expires ? row(t('data.docExpires'), x.expires) : null,
    x.verified ? row(t('data.docVerified'), `${x.verified.at} · ${x.verified.by}`) : null,
    i < d.items.length - 1 ? h('div', { class: 'def__gap' }) : null,
  ].filter(Boolean)),

  address: d => [
    row(t('data.address'), d.value, true),
    row(t('data.since'), d.since),
  ],

  family: d => d.items.map(x => row(x.rel, `${x.full} · ${x.birth}`, true)),

  vehicles: d => d.items.map(x => row(x.model, `${x.year} · ${x.plate}`, true, true)),

  income: d => [
    row(t('data.employer'), d.employer),
    row(t('data.debt'), d.debt),
  ],
};

/* label 13caps слева (200), значение 15 справа, копирование по hover (§5.3). */
function row(key, value, copyable = false, tnum = false) {
  const val = h('span', { class: `def__val grow${tnum ? ' def__val--tnum' : ''}` }, value);

  const copy = copyable ? copyButton(value, { cls: 'def__copy' }) : null;

  return h('div', { class: 'def__row' },
    h('span', { class: 'def__key' }, key),
    val,
    copy);
}

const group = inn => String(inn).replace(/(\d{3})(?=\d)/g, '$1 ');

function skeleton() {
  return h('div', { class: 'panel stack g-3', 'aria-busy': 'true' },
    h('div', { class: 'def' }, ...Array.from({ length: 4 }, () => h('div', { class: 'def__row def__row--skel' },
      h('span', { class: 'def__key' }, h('span', { class: 'skel skel--line' })),
      h('span', { class: 'def__val' }, h('span', { class: 'skel skel--line' }))))),
    h('div', { class: 'skel skel--line s-data__skel-source' }));
}

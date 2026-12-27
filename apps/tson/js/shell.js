/* ============================================================
   shell.js — шапка АРМ, одна строка 60px.

   Слева — чем занято окно: вне приёма бренд и окно, в приёме талон, услуга и
   гражданин. Посередине — шаги оформления. Справа — время, «Завершить приём»
   и оператор. Раньше это были три полосы друг над другом (шапка, строка
   сессии, степпер): 152px и три места, где искать ответ.

   Данные гражданина, шаги и время существуют только в сессии — не «скрыты», а
   отсутствуют в DOM (P1).
   ============================================================ */
import { h, mount, icon, stepper, maskName, maskInn, mmss, openLayer, closeTopLayer, confirmDanger } from './ui.js';
import { t, getLang, setLang, bindTsonName, serviceTitle } from './i18n.js';
import { getState, dispatch, __reset, ST, STEP } from './store.js';
import { endVisit } from './session.js';
import { getThemeChoice, setTheme } from '/design-system/js/preferences.js';
import { fmtTime } from './format.js';
import { SERVICE } from './mock/data.js';
import { SCOPE_ICON } from './scope.js';
import { consent, shift } from './mock/api.js';
import { ROLE, getRole, roleLabel, setRole, resetRole } from './role.js';

/* Тема принадлежит design-system/js/preferences.js — единственному владельцу
   ключей `ekh.preferences.*` (§1 правило 7). Свой initTheme/toggleTheme здесь
   был вторым владельцем того же ключа, писал его в другом формате (JSON-строка
   против голой) и запускался после await за словарём — отсюда и вспышка темы,
   и то, что сохранённый выбор был не виден общей библиотеке. Предотрисовку
   делает инлайновый скрипт в tson/index.html (§7). */

/* ---------- шапка (§3.2) ---------- */
const VISIT_STATES = new Set([ST.IDENTIFY, ST.ENROLL, ST.CHOOSE, ST.CONSENT_WAIT, ST.SESSION]);

/* Шапка перерисовывается, только когда меняется то, что она показывает. Store
   шлёт событие на каждое автосохранение, и безусловный рендер каждые десять
   секунд терял бы фокус с её кнопок и сбрасывал таймер на «30:00». */
let drawn = null;

export function renderTopbar() {
  const st = getState();
  const inVisit = VISIT_STATES.has(st.app) && (st.ticket || st.session);
  const session = st.app === ST.SESSION ? st.session : null;
  const service = SERVICE[session?.service || st.identify?.service] || st.ticket?.service;

  const key = JSON.stringify([st.app, getLang(), getRole(), st.bind, st.operator?.name, st.ticket?.no,
    serviceTitle(service), session && [session.startedAt, st.step === STEP.RESULT, session.guest, session.citizen?.profile?.full]]);
  if (key === drawn) return;
  drawn = key;

  mount(document.getElementById('topbar-lead'), ...(inVisit ? visitLead(st, session, service) : homeLead(st)));
  mount(document.getElementById('topbar-end'),
    session ? timer() : null,
    // На итоге та же кнопка стоит главной внизу экрана: вторая в шапке лишняя.
    session && st.step !== STEP.RESULT ? h('button', {
      class: 'btn btn--danger btn--s topbar__finish', title: 'F9', 'aria-keyshortcuts': 'F9',
      onClick: () => endVisit(),
    }, t('session.end')) : null,
    // §3 «Top bar»: тема и язык живут в поповере оператора (правило 12). До
    // входа карточки оператора нет, поэтому там остаётся одна тихая иконка с
    // теми же настройками: сменить язык до логина оператор обязан уметь (§9).
    st.operator ? operatorMenu(st, inVisit) : preferencesButton());
}

/* Вне приёма: чей это АРМ и какое окно. */
function homeLead(st) {
  // Привязка кликабельна → смена привязки (§3.2): перезайти и выбрать другое
  // окно. Вне IDLE это недопустимо, и кнопка честно объясняет причину в title.
  const rebindable = st.app === ST.IDLE;
  // Роль — только когда она не подразумевается (§10 правила 4 и 6): девять
  // смен из десяти это и есть оператор.
  const badge = st.operator && getRole() !== ROLE.OPERATOR
    ? h('span', { class: 'review-badge review-badge--stage' }, roleLabel())
    : null;

  return [
    h('div', { class: 'topbar__brand' },
      icon('logo'),
      h('strong', {}, t('app.name')),
      h('span', { class: 'ink-faint' }, '·'),
      h('span', { class: 'ink-2' }, t('app.arm')),
      badge),
    st.bind && getRole() === ROLE.OPERATOR ? h('button', {
      class: 'topbar__bind btn btn--ghost btn--s',
      title: rebindable ? t('shell.rebind') : t('shell.rebindBusy'),
      disabled: !rebindable,
      onClick: () => location.reload(),
    },
      icon('building', { size: 20 }),
      t('shell.window', { n: st.bind.window, tson: bindTsonName(st.bind) })) : null,
  ];
}

/* В приёме: талон и услуга, а с согласия — и сам гражданин, в той же строке.
   Номер талона не двигается с первого экрана до результата: его сверяют с
   бумажкой в руке человека. Окно и ЦОН в приёме не меняются — они остаются в
   меню оператора, а в шапке уступают место тому, кого обслуживают.

   ИНН, объём доступа и переход к данным — за нажатием на имя (`citizenCard`):
   раньше они занимали четыре отдельных контрола целой полосы. */
function visitLead(st, session, service) {
  const title = serviceTitle(service);
  const who = !session ? null
    : session.guest ? t('guest.badge')
    : maskName(session.citizen?.profile?.full);

  const lines = [
    h('span', { class: 'topbar__line' },
      st.ticket ? h('span', { class: 'topbar__no' }, t('visit.ticket'), ' ', h('b', { class: 'tnum' }, st.ticket.no)) : null,
      st.ticket && who ? h('span', { class: 'ink-faint', 'aria-hidden': 'true' }, '·') : null,
      who ? h('span', { class: 'topbar__who' }, who) : null),
    title ? h('span', { class: 'topbar__svc', title }, title) : null,
  ];

  let closeCard = null;
  const visit = session && !session.guest
    ? h('button', {
        class: 'topbar__visit topbar__visit--open', type: 'button',
        'aria-haspopup': 'dialog', 'aria-expanded': 'false',
        onClick: e => {
          if (closeCard) { closeCard(); return; }
          closeCard = citizenCard(e.currentTarget, () => { closeCard = null; });
        },
      }, h('span', { class: 'topbar__lines' }, ...lines), icon('chev-d', { size: 16 }))
    : h('span', {
        class: 'topbar__visit', role: 'group',
        'aria-label': st.ticket ? t('visit.barAria', { no: st.ticket.no, svc: title }) : title,
        title: session?.guest ? t('guest.noPersonal') : null,
      }, h('span', { class: 'topbar__lines' }, ...lines));

  return [
    h('span', { class: 'topbar__mark', role: 'img', 'aria-label': `${t('app.name')} ${t('app.arm')}` }, icon('logo')),
    h('span', { class: 'topbar__rule', 'aria-hidden': 'true' }),
    visit,
  ];
}

const timer = () => h('span', {
  class: 'topbar__timer tnum', role: 'timer', 'aria-live': 'off',
  'aria-label': t('session.ttl'), title: t('session.ttl'),
}, mmss(30 * 60_000));

/* Кнопка настроек на экране входа. Тот же поповер, только без личной карточки
   и действий смены — их не к чему привязать, пока никто не вошёл.

   Открытие — как у меню оператора: повторный клик по шестерёнке закрывает,
   клик снаружи закрывает, Esc закрывает верхний слой. Раньше onClick только
   открывал ещё один слой: второй клик по триггеру не переключал, а стопкой
   клал второе меню, и снаружи закрыть было нечем. */
function preferencesButton() {
  let closeMenu = null;
  const btn = h('button', {
    class: 'btn btn--icon', 'aria-label': t('shell.preferences'),
    'aria-haspopup': 'menu', 'aria-expanded': 'false',
    onClick: () => {
      if (closeMenu) { closeMenu(); return; }
      closeMenu = openPreferencesMenu(btn, () => { closeMenu = null; });
    },
  }, icon('gear', { size: 20 }));
  return btn;
}

function openPreferencesMenu(anchor, onClose) {
  const rect = anchor.getBoundingClientRect();
  const node = h('div', {
    class: 'popover menu', role: 'menu', 'aria-label': t('shell.preferences'),
    style: {
      top: `${rect.bottom + 8}px`,
      right: `${Math.round(innerWidth - rect.right)}px`,
      transformOrigin: 'top right',
    },
  }, ...preferencesGroup());
  return openAnchoredPopover(anchor, node, { onClose });
}

/* Поповер, привязанный к кнопке: клик по триггеру не считается «снаружи»
   (иначе pointerdown закрыл бы меню, а click сразу открыл бы его снова),
   а выносной список языков — сосед в #layers, не потомок, поэтому его тоже
   не считаем кликом мимо. Закрытие родителя убирает и живой flyout. */
function openAnchoredPopover(anchor, node, { onClose } = {}) {
  let close = () => {};
  anchor.setAttribute('aria-expanded', 'true');

  const onPointerDown = e => {
    const el = e.target instanceof Element ? e.target : e.target?.parentElement;
    if (el && (node.contains(el) || anchor.contains(el) || el.closest('#layers .menu--flyout'))) return;
    close();
  };
  document.addEventListener('pointerdown', onPointerDown);
  close = openLayer(node, {
    onClose: () => {
      document.removeEventListener('pointerdown', onPointerDown);
      anchor.setAttribute('aria-expanded', 'false');
      if (document.querySelector('#layers .menu--flyout:not([inert])')) closeTopLayer();
      onClose?.();
    },
  });
  return close;
}

/* ---------- настройки (§3 «Global preferences», правило 12) ----------
   Язык и тема живут за личностью, а не в постоянной раме: их ставят раз в
   смену, и место в топбаре они не окупали. Анатомия — как у профиля админки:
   строка языка с выносным списком и трёхпозиционный выбор темы. Глобуса
   в строке языка нет: подпись уже называет контроль, икона была вторым
   представлением того же факта (§10 правила 5–6). */
function preferencesGroup() {
  let closeFlyout = null;
  const langRow = h('button', {
    class: 'menu__item menu__row', role: 'menuitem',
    'aria-haspopup': 'menu', 'aria-expanded': 'false',
    onClick: () => {
      if (closeFlyout) { closeFlyout(); return; }
      closeFlyout = openLangFlyout(langRow, () => { closeFlyout = null; });
    },
  },
    h('span', { class: 'grow' }, t('shell.lang')),
    h('span', { class: 'menu__value' }, t(`lang.${getLang()}`)),
    icon('chev-r', { size: 16, cls: 'menu__chev' }));

  return [
    h('span', { class: 'menu__label small ink-faint' }, t('shell.preferences')),
    langRow,
    themeRow(),
  ];
}

/* Три состояния, а не переключатель: «системная» — это отдельный ответ, а не
   отсутствие ответа (§3). aria-pressed объявляет выбранное, поэтому подпись
   каждой кнопки называет именно её состояние, а не действие (§9). */
function themeRow() {
  const options = [
    { id: 'system', icn: 'theme-system', key: 'shell.themeSystem' },
    { id: 'light', icn: 'sun', key: 'shell.themeLight' },
    { id: 'dark', icn: 'moon', key: 'shell.themeDark' },
  ];

  const row = h('div', { class: 'menu__row menu__row--theme' },
    h('span', { class: 'grow' }, t('shell.theme')),
    h('div', { class: 'menu__choices', role: 'group', 'aria-label': t('shell.theme') },
      ...options.map(o => h('button', {
        class: 'menu__choice',
        'aria-pressed': String(getThemeChoice() === o.id),
        'aria-label': t(o.key), title: t(o.key),
        onClick: () => {
          setTheme(o.id);
          row.querySelectorAll('.menu__choice').forEach((b, i) => {
            b.setAttribute('aria-pressed', String(options[i].id === getThemeChoice()));
          });
        },
      }, icon(o.icn, { size: 16 })))));

  return row;
}

/* Выносной список языков. Отдельный слой, а не раскрывающийся блок: Esc тогда
   закрывает сначала его, а фокус возвращается на строку языка — это уже умеет
   openLayer, и второй такой механизм заводить незачем (§6). */
function openLangFlyout(row, onClose) {
  const rect = row.getBoundingClientRect();
  const langs = ['ru', 'tg'];
  let close = () => {};

  const node = h('div', {
    class: 'popover menu menu--flyout', role: 'menu', 'aria-label': t('shell.lang'),
    style: {
      top: `${Math.round(rect.top)}px`,
      right: `${Math.round(innerWidth - rect.left + 8)}px`,
      transformOrigin: 'top right',
    },
  }, ...langs.map(code => h('button', {
    class: 'menu__item', role: 'menuitemradio',
    'aria-checked': String(getLang() === code),
    onClick: () => {
      close();
      closeTopLayer();
      setLang(code);
    },
  },
    h('span', { class: 'grow' }, t(`lang.${code}`)),
    getLang() === code ? icon('check', { size: 16 }) : null)));

  close = openAnchoredPopover(row, node, { onClose });
  return close;
}

/* §3.2 — «меню оператора (смена, блокировка, выход)».
   В Ф1 кнопка просто блокировала: меню было не из чего строить. Теперь оно
   нужно и по §3.2, и по §6/S1 («конец дня — подсказка "Завершить смену" в
   меню оператора»). */
function operatorMenu(st, compact) {
  let closeMenu = null;
  // В приёме строка принадлежит гражданину: от оператора остаётся одна иконка,
  // имя стоит первой строкой в меню.
  const btn = h('button', {
    class: `btn btn--ghost btn--s topbar__operator${compact ? ' btn--icon' : ''}`, 'aria-label': t('shell.operatorMenu'),
    title: compact ? st.operator.name : null,
    'aria-haspopup': 'menu', 'aria-expanded': 'false',
    onClick: () => {
      if (closeMenu) { closeMenu(); return; }
      closeMenu = openOperatorMenu(btn, st, () => { closeMenu = null; });
    },
  }, icon('role', { size: 20 }), compact ? null : st.operator.name, compact ? null : icon('chev-d', { size: 16 }));
  return btn;
}

function openOperatorMenu(anchor, st, onClose) {
  const rect = anchor.getBoundingClientRect();
  let close = () => {};

  // Смену и выход в сессии не предлагаем: у окна сидит гражданин, и уйти,
  // не закрыв приём, значит бросить его данные в памяти. Сначала «Завершить
  // приём» — это же и есть wipe (§2.3.3).
  const inVisit = VISIT_STATES.has(st.app);

  const item = (icn, label, hint, onClick, disabled = false) => h('button', {
    class: 'menu__item', role: 'menuitem', disabled,
    onClick: () => { close(); onClick(); },
  },
    icon(icn, { size: 20 }),
    h('span', { class: 'grow' }, label),
    hint ? h('kbd', { class: 'menu__kbd' }, hint) : null);

  // Выбранная роль — настоящий radio с aria-checked и настоящей галочкой.
  // Раньше «✓» приезжала как подсказка горячей клавиши: скринридер читал её
  // как клавишу, а глаз — как символ неизвестного назначения (§9).
  const roleItem = (icn, id) => h('button', {
    class: 'menu__item', role: 'menuitemradio', 'aria-checked': String(getRole() === id),
    onClick: () => { close(); switchRole(id); },
  },
    icon(icn, { size: 20 }),
    h('span', { class: 'grow' }, roleLabel(id)),
    getRole() === id ? icon('check', { size: 16 }) : null);

  const node = h('div', {
    class: 'popover menu', role: 'menu', 'aria-label': t('shell.operatorMenu'),
    style: {
      top: `${rect.bottom + 8}px`,
      right: `${Math.round(innerWidth - rect.right)}px`,
      // §8 — поповер растёт из своего триггера, а не из середины себя.
      transformOrigin: 'top right',
    },
  },
    h('div', { class: 'menu__head' },
      h('strong', {}, st.operator.name),
      h('span', { class: 'small ink-faint' },
        st.bind ? t('shell.window', { n: st.bind.window, tson: bindTsonName(st.bind) }) : '')),
    h('hr', { class: 'rule' }),
    !inVisit ? h('span', { class: 'menu__label small ink-faint' }, t('shell.demoRole')) : null,
    !inVisit ? roleItem('role', ROLE.OPERATOR) : null,
    !inVisit ? roleItem('building', ROLE.SUPERVISOR) : null,
    !inVisit ? roleItem('manager', ROLE.LEADERSHIP) : null,
    h('hr', { class: 'rule' }),
    ...preferencesGroup(),
    h('hr', { class: 'rule' }),
    item('lock', t('shell.lock'), 'Ctrl+L', () => dispatch('LOCK')),
    item('clock-check', t('shell.endShift'), null, endShift, inVisit),
    item('out', t('shell.logout'), null, logout, inVisit),
    inVisit ? h('p', { class: 'small ink-faint menu__note' }, t('shell.busyHint')) : null);

  close = openAnchoredPopover(anchor, node, { onClose });
  return close;

  function switchRole(next) {
    setRole(next);
    renderTopbar();
    location.hash = next === ROLE.SUPERVISOR ? '#/dashboard-center'
      : next === ROLE.LEADERSHIP ? '#/dashboard-leadership' : '#/idle';
  }
}

/* Обе кнопки ведут на S0 — и это не дубль. Завершение смены закрывает
   рабочий день (в проде — сводка и закрытие смены на бэкенде), выход просто
   освобождает окно для другого оператора. Разными их делает бэкенд, а не
   экран, но спрятать одну из них значило бы соврать про §3.2. */
function endShift() {
  const st = getState();
  confirmDanger({
    title: t('shell.endShiftTitle'),
    body: h('div', { class: 'stack g-2' },
      h('p', {}, t('shell.endShiftBody')),
      h('p', { class: 'small ink-faint' }, t('shell.endShiftStats', { n: shift.snapshot(st.bind?.window).visits }))),
    confirmText: t('shell.endShift'),
    onConfirm: leave,
  });
}

function logout() {
  confirmDanger({
    title: t('shell.logoutTitle'),
    body: h('p', {}, t('shell.logoutBody')),
    confirmText: t('shell.logout'),
    onConfirm: leave,
  });
}

/* Уход с рабочего места = полный сброс к S0: память, сессия вкладки, роль. */
function leave() {
  resetRole();
  __reset();
  location.hash = '#/login';
}

/* Таймер обновляет session.js (он один знает, сколько осталось), а рисует
   шелл — здесь же, где шапка и пороги времени (§3.2). */
export function paintTimer(leftMs) {
  const el = document.querySelector('.topbar__timer');
  if (!el) return;

  el.textContent = mmss(leftMs);
  el.classList.toggle('is-warn', leftMs <= 5 * 60_000 && leftMs > 60_000);
  el.classList.toggle('is-danger', leftMs <= 60_000);
}

/* Карточка гражданина (§6/S9a): кто у окна, какие разделы он открыл и когда,
   и переход ко всем данным. */
function citizenCard(anchor, onClose) {
  const st = getState();
  const rect = anchor.getBoundingClientRect();
  const c = st.session.citizen?.profile || {};
  // «Кем подтверждён»: согласие приходит нажатием в приложении (§6/S3) или
  // личной явкой с паспортом (§6/S2b), и подпись обязана назвать именно тот путь.
  const enrolled = consent.via() === 'enrollment';
  // Время одно, у «сервера» (Д-16): начало доступа, а не строка на раздел.
  const granted = consent.grantedAt(st.session.scopes[0]) ?? st.session.startedAt;
  let close = () => {};

  const node = h('div', {
    class: 'popover citizen', role: 'dialog', 'aria-label': t('session.data'),
    style: {
      top: `${rect.bottom + 8}px`,
      left: `${rect.left}px`,
      transformOrigin: 'top left',   // §8 — растёт из имени, а не из себя
    },
  },
    h('div', { class: 'citizen__head' },
      h('strong', {}, maskName(c.full)),
      h('span', { class: 'ink-2 tnum' }, t('session.inn', { v: maskInn(c.inn) }))),
    h('div', { class: 'citizen__access' },
      h('span', { class: 'label' }, t('session.scopes')),
      h('ul', {},
        ...st.session.scopes.map(id => h('li', {},
          icon(SCOPE_ICON[id] || 'doc', { size: 20, cls: 'ink-3' }),
          h('span', { class: 'grow' }, t(`consent.scope.${id}`))))),
      h('p', { class: 'small ink-2' }, t(enrolled ? 'session.byEnrollment' : 'session.byCitizen', { t: fmtTime(granted) }))),
    h('button', {
      class: 'btn btn--secondary', type: 'button',
      onClick: () => { close(); dispatch('GOTO', { step: STEP.DATA }); },
    }, t('session.openData')));

  close = openAnchoredPopover(anchor, node, { onClose });
  return close;
}

/* ---------- шаги (§3.2) ----------
   Только на шагах оформления. Пройденные кликабельны, будущие нет. Узлы
   живут между шагами: меняется состояние, а не разметка, поэтому галочка и
   линия успевают дорисоваться, пока меняется экран. */
const STEPS = [
  { id: STEP.CATALOG, key: 'step.service' },
  { id: STEP.FORM,    key: 'step.form' },
  { id: STEP.DOCS,    key: 'step.docs' },
  { id: STEP.RESULT,  key: 'step.result' },
];
let steps = null;

export function renderStepper(host) {
  const st = getState();
  // Согласие — часть выбора услуги: полоса шагов не исчезает, пока его ждут.
  const choosing = st.app === ST.CHOOSE || st.app === ST.CONSENT_WAIT;
  const i = choosing ? 0 : STEPS.findIndex(s => s.id === st.step);

  // data — параллельный просмотр, а не шаг маршрута: степпер на нём не рисуем.
  if (!choosing && (st.app !== ST.SESSION || i === -1)) {
    host.replaceChildren();
    host.hidden = true;
    steps = null;
    return;
  }
  host.hidden = false;
  if (!steps) { steps = stepper(); mount(host, steps.el); }

  steps.draw(t('step.aria'), STEPS.map((s, k) => ({
    label: t(s.key),
    state: k < i ? 'done' : k === i ? 'active' : 'todo',
    // Назад с результата не ходят: заявление уже зарегистрировано, и «шаг
    // назад» означал бы правку принятого документа. §6/S8 предлагает вместо
    // этого «оформить ещё одну услугу».
    onClick: k < i && st.step !== STEP.RESULT ? () => {
      if (s.id === STEP.CATALOG && !getState().session.guest) dispatch('CHANGE_SERVICE');
      else dispatch('GOTO', { step: s.id });
    } : null,
  })));
}

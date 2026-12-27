/* ============================================================
   demo.js — демо-панель (§11.5). Клавиша ` или кнопка «Демо-панель».

   Панель идёт за экраном: на главной в ней только состояния и действия
   главной, на согласии — только согласия. Список состояний общий со страницей
   /tson/states/ (states.js), второго нет.

   Состояния — ссылки: экран открывается готовым (state-runner.js). То, что
   включается переключателем мока (очередь, смена, дашборд), в живой смене
   меняется на месте: вызванный талон и приём не теряются.

   Действия имитируют то, что в жизни делают гражданин, инфраструктура и время:

   1. **Гражданин** — кнопки появляются, только когда его реально о чём-то
      спросили (sim.pending), и отвечают экрану, который ждёт.

   2. **Легальные события (§2.2)** строятся из store.legalEvents(), поэтому
      панель физически не может предложить переход, которого нет в таблице.
      Здесь машина дёргается «в лоб», без церемоний экрана.

   3. **Сбои (§7)** — тумблеры. Каждый тумблер = строка матрицы §7; случайный
      сбой воспроизвести нельзя. Видны те, что действуют на этот экран.

   В «Общем» — скорость таймеров и аудит приватности (§13): показываем
   storage/URL/DOM, чтобы гарантию можно было продемонстрировать, а не обещать.
   ============================================================ */
import { h, mount, icon } from './ui.js';
import { dispatch, getState, legalEvents, __reset, ST } from './store.js';
import { resetRole } from './role.js';
import { audit } from './storage.js';
import { clock } from './clock.js';
import { sim, consent, queue, shift } from './mock/api.js';
import { CITIZENS, BASE_SCOPES, SCOPES, REGISTRY } from './mock/data.js';
import { GROUPS, KINDS, STATES } from './states.js';

const HUMAN = {
  MFA_OK: 'MFA пройдена', BIND_OK: 'Привязка ок', START: 'Начать приём',
  ID_SENT: 'Идентифицирован (push)', RETRY: 'Отправить повторно', CANCEL: 'Отмена',
  GUEST: 'Продолжить как гость',
  END_CONFIRMED: 'Завершить приём', TTL_0: 'Время приёма вышло', REVOKED: 'Отозвать согласие',
  LOCK: 'Заблокировать', UNLOCK: 'Разблокировать',
  NOT_REGISTERED: 'Гражданина нет в eKhizmat', ENROLLED: 'Регистрация завершена',
  REGISTER: 'Зарегистрировать в IMZO', REGISTERED: 'Регистрация завершена',
};

/* События, которым на панели не место: VERIFY и CHANGE_SERVICE без данных
   экрана не имеют смысла, GOTO — это шаги самого экрана, а на запрос согласия
   отвечает гражданин (citizenRows). */
const SILENT = ['VERIFY', 'CHANGE_SERVICE', 'GUEST_LEAVE', 'GOTO', 'GRANTED', 'DENIED', 'TIMEOUT'];

/* Полезная нагрузка для событий, которым она нужна. Демо-панель обязана
   отдавать те же данные, что и настоящий бэкенд, иначе экраны за ней
   разъедутся с реальностью. */
const PAYLOAD = {
  // «Начать приём» относится к вызванному талону. Панель играет машину «в
  // лоб», мимо кнопок окна, поэтому талон берёт у сервера очереди сама:
  // вызванный к этому окну, иначе следующего (api.queue.takeForDemo).
  START: () => ({ ticket: queue.takeForDemo(Number(getState().bind?.window) || 1) }),
  ID_SENT: () => ({ method: 'push', maskedName: 'А***в Ф.', scopes: BASE_SCOPES }),
  MFA_OK:  () => ({ operator: { login: 'operator.sino04', name: 'Фируза' } }),
  BIND_OK: () => ({ bind: { tson: 'sino', tsonName: 'район Сино', window: 4 } }),

  // Незарегистрированный номер — вымышленный и заведомо не из реестра (§10).
};

/* on — группы экранов (states.js), на которые сбой действует. */
const FAULTS = [
  { id: 'network',  name: 'Сеть пропала', on: ['shift', 'identify', 'enroll', 'services', 'consent', 'data', 'form', 'docs', 'result', 'finish'] },
  { id: 'noDocuments', name: 'Нет записей о документах', on: ['data', 'form', 'docs'] },
  { id: 'imzo',     name: 'Нет входа в IMZO', on: ['identify'] },
  { id: 'registry', name: 'Реестр недоступен', on: ['identify', 'data', 'form'] },
  { id: 'scanner',  name: 'Сканер недоступен', on: ['enroll', 'docs'] },
  { id: 'printer',  name: 'Принтер не печатает', on: ['result'] },
  { id: 'blurry',   name: 'Скан размыт', on: ['enroll', 'docs'] },
  { id: 'ocr',      name: 'OCR не распознал', on: ['enroll'] },
  // Методы входа §6/S2: push можно не доставить, лицо — не узнать. Второй
  // тумблер действует и на сверку лица при регистрации (§6/S2b): там он
  // открывает повтор, а после двух отказов — сверку глазами.
  { id: 'push',     name: 'Push не доставлен', on: ['identify'] },
  { id: 'face',     name: 'Лицо не совпало', on: ['identify', 'enroll'] },
];

/* Переключатели мока, на которые ссылается live в states.js. Экран узнаёт о
   них тем же путём, каким узнавал бы от настоящего бэкенда. */
const SWITCH = {
  queue: mode => sim.setQueueMode(mode),
  shift: mode => {
    shift.scenario(getState().bind?.window, mode);
    window.dispatchEvent(new Event('tson:shift'));
  },
  dash: mode => window.dispatchEvent(new CustomEvent('tson:dash-scenario', { detail: mode })),
};

const groupById = id => GROUPS.find(g => g.id === id);
const groupByRoute = route => GROUPS.find(g => g.routes.includes(route));
const stateInUrl = () => new URLSearchParams(location.search).get('state');

export function initDemo() {
  const panel = h('aside', {
    class: 'demo', hidden: true,
    'aria-label': 'Демо-панель', role: 'region',
  });
  document.body.append(panel);

  const folds = new Set();         // раскрытые разделы переживают перерисовку
  let chosen = null;               // состояние, включённое на месте: {id, route}
  let held = false;                // на панели нажата кнопка мыши
  let stale = false;

  const setOpen = open => {
    panel.hidden = !open;
    document.documentElement.classList.toggle('has-demo', open);
    if (open) draw();
  };
  const toggle = () => setOpen(panel.hidden);

  // Кнопка «Демо-панель» в демо-строке (design-system/js/demo-tools.js).
  addEventListener('ekh:tson-demo-panel', toggle);

  addEventListener('keydown', e => {
    // code, а не только key: в русской раскладке эта клавиша печатает другой
    // символ, и панель молча не открывалась. С модификатором это уже не наша
    // клавиша: ⌘` в macOS переключает окна.
    if ((e.key !== '`' && e.code !== 'Backquote') || e.metaKey || e.ctrlKey || e.altKey) return;

    // Глушим ` только там, где обратный апостроф реально может быть нужен:
    // пароль и свободный текст. Ловушка: на S0 автофокус стоит в поле логина,
    // и запрет «во время любого ввода» сделал бы панель недостижимой с экрана
    // входа — а демо-сценарий §13 начинается именно оттуда («вход → приём →
    // …»), и §11.5 требует, чтобы панель работала. В логинах (operator.sino04),
    // ИНН и телефонах обратного апострофа не бывает.
    const el = document.activeElement;
    const protects = el?.tagName === 'TEXTAREA' || el?.type === 'password';
    if (protects) return;

    e.preventDefault();
    toggle();
  });

  // Панель открыта — держим её в согласии с машиной.
  //
  // Через микротаск, а не сразу: подписчики store вызываются по очереди, и
  // роутер (который приводит URL в соответствие состоянию) может быть в этой
  // очереди ПОЗЖЕ панели. Прочитав location.hash синхронно, панель показывала
  // бы URL предыдущего состояния — то есть врала бы в строке «ПД в URL».
  // Аудит, который врёт, хуже отсутствующего. Микротаск выполняется после
  // всех синхронных подписчиков, поэтому от их порядка мы больше не зависим.
  const redraw = () => { if (!panel.hidden) queueMicrotask(draw); };
  addEventListener('hashchange', redraw);
  sim.onChange(redraw);          // появилось/ушло ожидание гражданина

  // Перерисовка между нажатием и отпусканием подменила бы кнопку под курсором,
  // и клик ушёл бы в пустоту.
  addEventListener('pointerdown', e => { held = panel.contains(e.target); }, true);
  for (const ev of ['pointerup', 'pointercancel']) {
    addEventListener(ev, () => setTimeout(() => { held = false; if (stale) redraw(); }), true);
  }

  if (stateInUrl()) setOpen(true);   // пришли из списка состояний — он остаётся под рукой

  return { panel, redraw };

  function draw() {
    if (panel.hidden) return;
    stale = held;
    if (held) return;

    const first = !panel.childElementCount;
    const top = panel.scrollTop;
    const focused = panel.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    const opening = document.documentElement.dataset.state === 'opening';
    const { main, rest } = groups();

    mount(panel,
      h('header', { class: 'demo__head' },
        h('h2', { class: 'demo__title' }, main.title),
        h('button', {
          class: 'btn btn--ghost btn--icon btn--s', 'aria-label': 'Закрыть', dataset: { k: 'close' },
          onClick: () => setOpen(false),
        }, icon('x', { size: 20 }))),

      h('nav', { class: 'demo__body', 'aria-label': 'Состояния' },
        stateList(main),
        ...rest.map(group => fold(group.id, group.title, stateList(group))),
        import.meta.env.DEV
          ? h('a', { class: 'demo__all', href: '/tson/states/', dataset: { k: 'all' } }, 'Все состояния АРМ', icon('chev-r', { size: 16 }))
          : null),

      // Пока сценарий идёт к состоянию, действия сменяются на каждом шаге.
      opening ? null : h('div', { class: 'demo__body' }, ...actions(main), common()),
      opening ? null : citizenBar());

    panel.scrollTop = top;
    if (focused) panel.querySelector(`[data-k="${focused}"]`)?.focus({ preventScroll: true });
    if (first) panel.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
  }

  /* Экран определяет главный раздел. Замок и открытое по ссылке состояние
     важнее адреса: под ними может быть любой экран. Тогда его раздел свёрнут
     ниже — вместе с тем, что бывает поверх него (завершение приёма, замок). */
  function groups() {
    const here = groupByRoute(location.hash);
    const picked = STATES.find(x => x.id === stateInUrl())?.group;
    const main = picked || (getState().app === ST.LOCKED ? groupById('lock') : here) || GROUPS[0];
    const rest = [here, ...(here?.also || []).map(groupById)].filter(g => g && g !== main);
    return { main, rest };
  }

  function stateList(group) {
    const current = stateInUrl() || (chosen?.route === location.hash ? chosen.id : null);
    // Состояние «окно уже 1280» собственной шириной управлять не может.
    const items = group.states.filter(x => !x.width);
    return h('div', { class: 'demo__states' }, ...KINDS.map(([kind, title]) => {
      const list = items.filter(x => x.kind === kind);
      return list.length ? h('div', { class: 'demo__kind' },
        h('h3', { class: 'label' }, title),
        ...list.map(x => h('a', {
          class: 'demo__state', href: stateUrl(x.id), dataset: { k: x.id },
          'aria-current': x.id === current ? 'true' : null,
          onClick: e => switchInPlace(e, x),
        }, x.title))) : null;
    }));
  }

  function stateUrl(id) {
    const url = new URL(location.href);
    url.hash = '';
    url.searchParams.set('state', id);
    return url.pathname + url.search;
  }

  function switchInPlace(e, item) {
    if (!item.live || stateInUrl() || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (groupByRoute(location.hash) !== STATES.find(x => x.id === item.id).group) return;
    e.preventDefault();
    for (const [name, mode] of Object.entries(item.live)) SWITCH[name](mode);
    chosen = { id: item.id, route: location.hash };
    draw();
  }

  function actions(group) {
    const { app } = getState();
    const events = legalEvents().filter(ev => !SILENT.includes(ev)
      && !(app === ST.CHOOSE && ev === 'ID_SENT')
      && !(['START', 'REGISTER'].includes(ev) && group.id !== 'shift')     // приём и регистрацию начинают с главной
      && ev !== (getState().identify?.desk ? 'ENROLLED' : 'REGISTERED')    // регистрация кончается там, где началась
      && !(ev === 'LOCK' && [ST.AUTH, ST.SETUP].includes(app)));           // до входа запирать нечего
    const faults = FAULTS.filter(f => f.on.includes(group.id) || sim.faults[f.id]);
    const active = faults.filter(f => sim.faults[f.id]).length;
    const buttons = events.map(ev => btn(HUMAN[ev] || ev, () => dispatch(ev, PAYLOAD[ev]?.() ?? {})));
    if (['shift', 'center'].includes(group.id) && app === ST.IDLE) buttons.push(btn('Новый талон', () => sim.issueTicket()));
    return [
      buttons.length ? h('div', { class: 'demo__section', dataset: { live: '' } },
        h('h3', { class: 'label' }, 'Действия'),
        h('div', { class: 'demo__grid' }, ...buttons)) : null,
      faults.length ? fold('faults', active ? `Сбои: включено ${active}` : 'Сбои',
        h('div', { class: 'demo__grid', dataset: { live: '' } },
          ...faults.map(f => btn(f.name, () => sim.setFault(f.id, !sim.faults[f.id]), {
            kind: sim.faults[f.id] ? 'danger' : 'secondary', pressed: !!sim.faults[f.id],
          })))) : null,
    ];
  }

  function common() {
    const st = getState();
    const a = audit();
    const leak = domLeak(st);      // один проход по innerText, а не два
    return fold('common', 'Общее',
      h('div', { class: 'demo__row' },
        h('span', { class: 'label' }, 'Машина состояний'),
        h('span', { class: 'pill pill--active' }, st.app),
        st.step ? h('span', { class: 'pill pill--draft' }, st.step) : null),

      h('div', { class: 'demo__row', dataset: { live: '' } },
        h('span', { class: 'label' }, 'Скорость времени'),
        ...[1, 10, 60].map(x => btn(`×${x}`, () => { clock.speed = x; }, {
          kind: clock.speed === x ? 'primary' : 'secondary', pressed: clock.speed === x,
        }))),

      h('div', { class: 'demo__audit' },
        h('span', { class: 'label' }, 'Приватность'),
        check('Данные гражданина в памяти', st.session ? 'да — сессия активна' : 'нет',
              st.app === ST.SESSION ? !!st.session : !st.session),
        check('Выдано скоупов «сервером»', String(consent.granted().length),
              st.app === ST.SESSION || consent.granted().length === 0),
        check('Скоупы в памяти = выданные', scopesInMemory(st), memoryMatchesGrant(st)),
        check('Чужие ключи в localStorage', a.foreign.length ? a.foreign.join(', ') : 'нет', a.ok),
        check('sessionStorage', a.sessionForeign.length ? a.sessionForeign.join(', ')
              : (a.sessionStorageKeys ? 'рабочее место' : 'пусто'),
              a.sessionForeign.length === 0),
        check('Cookies', a.cookies.length ? a.cookies.join(', ') : 'нет', a.cookies.length === 0),
        check('ПД в URL', location.hash || '#/', !/[Ѐ-ӿ]|\d{6,}/.test(decodeURIComponent(location.hash))),
        check('ФИО в DOM вне сессии', leak ?? 'нет', st.app === ST.SESSION || !leak)),

      h('div', { class: 'demo__grid', dataset: { live: '' } },
        btn('Сбросить всё', () => {
          REGISTRY.reset(); sim.resetCases(); sim.resetQueue(); chosen = null;
          resetRole(); __reset(); location.hash = '#/login';
        }, { kind: 'danger' })));
  }

  /* Кнопки за гражданина — только когда его о чём-то спросили. Пустая группа
     здесь честнее полной: «подтвердить согласие», когда никто ничего не
     запрашивал, — это не действие гражданина, а фальшивое событие. Строка
     прижата к низу панели: экран ждёт ответа, искать его в списке некогда. */
  function citizenBar() {
    const p = sim.pending;
    const rows = [];

    if (p.identify) {
      // Подписываем кнопку тем, что гражданин делает НА САМОМ ДЕЛЕ:
      // отсканировал код, открыл уведомление или посмотрел в камеру. Один
      // ярлык на все методы врал бы про действие, которого не было.
      const label = {
        qr: 'Отсканировал QR в IMZO',
        push: 'Подтвердил в IMZO',
        face: 'Лицо совпало с профилем',
      }[p.identify.method] || 'Идентифицирован';
      rows.push(btn(label, () => sim.identified(), { kind: 'primary' }));
    }
    if (p.consent) {
      rows.push(
        btn('Подтвердить согласие', () => sim.consentGranted(), { kind: 'primary' }),
        btn('Отклонить', () => sim.consentDenied()),
        btn('Не отвечать (таймаут)', () => sim.consentTimeout()));
    }
    if (p.scope) {
      const name = SCOPES[p.scope.scope]?.tab || p.scope.scope;
      rows.push(
        btn(`Выдать «${name}»`, () => sim.scopeGranted(), { kind: 'primary' }),
        btn('Отклонить доступ', () => sim.scopeDenied()));
    }

    return rows.length ? h('div', { class: 'demo__citizen', dataset: { live: '' } },
      h('h3', { class: 'label' }, 'Ответ гражданина'),
      h('div', { class: 'demo__grid' }, ...rows)) : null;
  }

  function fold(id, title, ...children) {
    return h('details', {
      class: 'demo__fold', open: folds.has(id),
      onToggle: e => { folds[e.currentTarget.open ? 'add' : 'delete'](id); },
    }, h('summary', { dataset: { k: `fold-${id}` } }, title, icon('chev-d', { size: 16 })), ...children);
  }

  function btn(text, onClick, { kind = 'secondary', pressed = null } = {}) {
    return h('button', {
      class: `btn btn--${kind} btn--s`, dataset: { k: text },
      'aria-pressed': pressed === null ? null : String(pressed),
      onClick: () => { onClick(); draw(); },
    }, text);
  }
}

function check(name, value, ok) {
  return h('div', { class: 'demo__check' },
    icon(ok ? 'check' : 'info', { size: 16, cls: ok ? 'green-ink' : 'red-ink' }),
    h('span', { class: 'grow' }, name),
    h('span', { class: 'small ink-faint' }, String(value)));
}

/* Приёмка Д-02: «в session.citizen нет ключей вне выданных скоупов ни в один
   момент сессии». Проверяем буквально — сверяем ключи объекта в памяти со
   списком выданного. Ключи citizen — ровно id скоупов (см. citizenSlice), так
   что сравнение честное, а не «на глаз».

   Показываем обе стороны: лишнее в памяти — утечка (то, чего гражданин не
   выдавал), недостающее — память, отставшая от согласия. Красным горит и то,
   и другое: аудит, который врёт в удобную сторону, хуже отсутствующего. */
function memScopes(st) {
  return Object.keys(st.session?.citizen || {}).filter(k => SCOPES[k]);
}

function scopesInMemory(st) {
  if (!st.session) return 'нет сессии';
  const mem = memScopes(st);
  const granted = st.session.scopes || [];
  const extra = mem.filter(k => !granted.includes(k));
  if (extra.length) return `лишнее: ${extra.join(', ')}`;
  const missing = granted.filter(k => !mem.includes(k));
  if (missing.length) return `не догружено: ${missing.join(', ')}`;
  return `${mem.length} = ${granted.length}`;
}

function memoryMatchesGrant(st) {
  if (!st.session) return true;
  const mem = memScopes(st);
  const granted = st.session.scopes || [];
  return mem.length === granted.length && mem.every(k => granted.includes(k));
}

/* Приёмка §6/S1: «grep DOM на этом экране не находит ни одного поля
   гражданина». Проверяем буквально — ищем ФИО мок-гражданина в тексте
   страницы. Вне сессии его быть не должно нигде, включая отсоединённые узлы,
   которые мог оставить неаккуратный рендер. */
function domLeak(st) {
  const text = document.body.innerText || '';
  const flat = text.replace(/\s/g, '');
  const hits = [];

  // По ВСЕМ гражданам реестра, а не только по первому: с §6/S2b реестр
  // пополняется прямо во время демонстрации, и проверка, знающая одно имя,
  // объявляла бы чистым DOM, в котором осталось имя только что
  // зарегистрированного человека. Аудит, проверяющий не всё, — это аудит,
  // который врёт про остальное.
  for (const c of CITIZENS) {
    const last = c.profile?.full?.split(' ')[0];
    if (last && text.includes(last) && !hits.includes('ФИО')) hits.push('ФИО');
    if (c.profile?.inn && flat.includes(c.profile.inn) && !hits.includes('ИНН')) hits.push('ИНН');
  }

  // null, а не 'нет': строка «нет» правдива на экране, но лжива в условии —
  // любая непустая строка истинна, и `!domLeak(st)` давал false ВСЕГДА.
  // Строка «ФИО в DOM вне сессии» горела красным даже на чистом DOM, то есть
  // ровно там, где она единственно и нужна: на пустом idle после wipe. Аудит,
  // который врёт в пессимистичную сторону, тоже врёт — и демонстрация §2.3
  // заканчивалась красным пунктом вместо зелёного.
  return hits.length ? hits.join(', ') : null;
}

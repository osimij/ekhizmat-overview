/* ============================================================
   store.js — состояние + pub/sub + машина состояний (§2.2).

   Два правила, из которых растёт всё остальное:

   Только GRANTED открывает данные. VERIFY → CHOOSE передаёт лишь маску.
   При смене услуги стираем сессию, сохраняя талон и способ входа.
   ============================================================ */
import { clearArm } from './storage.js';

/* ---------- состояния (§2.2) ---------- */
export const ST = {
  AUTH:         'AUTH',          // S0 вход
  SETUP:        'SETUP',         // S0b привязка к ЦОН/окну
  IDLE:         'IDLE',          // S1 главная смены
  IDENTIFY:     'IDENTIFY',      // S2 идентификация
  ENROLL:       'ENROLL',        // S2b регистрация нового гражданина
  CHOOSE:       'CHOOSE',       // Профиль подтверждён, доступа к данным ещё нет
  CONSENT_WAIT: 'CONSENT_WAIT',  // S3 ожидание согласия
  SESSION:      'SESSION',       // S4–S8
  LOCKED:       'LOCKED',        // блокировка
};

/* Подсостояния сессии (§2.2 «Решение»): линейный маршрут + параллельный data. */
export const STEP = {
  CATALOG: 'catalog', SERVICE: 'service', FORM: 'form',
  DOCS: 'docs', RESULT: 'result', DATA: 'data',
};

/* ---------- таблица переходов ----------
   IDENTIFY → CHOOSE → CONSENT_WAIT → SESSION. Демо может запросить
   базовый доступ (ID_SENT) без выбранной услуги для проверки каталога.
   ENROLL возвращает на поиск: регистрация сама по себе доступа не даёт.

   REGISTER — та же регистрация, но с главной смены и без талона: человеку
   нужен только профиль в IMZO, услуги он сегодня не оформляет. Приёма нет,
   поэтому и возвращается она (REGISTERED) на главную, а не на поиск. */
const TRANSITIONS = {
  [ST.AUTH]:         { MFA_OK: ST.SETUP },
  [ST.SETUP]:        { BIND_OK: ST.IDLE },
  [ST.IDLE]:         { START: ST.IDENTIFY, REGISTER: ST.ENROLL },
  [ST.IDENTIFY]:     { VERIFY: ST.CHOOSE, ID_SENT: ST.CONSENT_WAIT, NOT_REGISTERED: ST.ENROLL, GUEST: ST.SESSION, CANCEL: ST.IDLE },

  [ST.ENROLL]:       { ENROLLED: ST.IDENTIFY, REGISTERED: ST.IDLE, CANCEL: ST.IDLE },
  [ST.CHOOSE]:       { ID_SENT: ST.CONSENT_WAIT, CANCEL: ST.IDLE },
  [ST.CONSENT_WAIT]: {
    GRANTED: ST.SESSION,
    DENIED:  ST.CONSENT_WAIT,   // остаёмся на S3, меняется только consent.status
    TIMEOUT: ST.CONSENT_WAIT,   // то же — §6/S3 «amber: Отправить повторно»
    RETRY:   ST.CONSENT_WAIT,
    CANCEL:  ST.IDLE,
  },
  [ST.SESSION]: {
    CHANGE_SERVICE: ST.CHOOSE,
    GUEST_LEAVE:   ST.IDENTIFY, // гость решил войти: тот же талон, снова поиск профиля
    END_CONFIRMED: ST.IDLE,
    TTL_0:         ST.IDLE,
    REVOKED:       ST.IDLE,     // отзыв согласия гражданином (§7)
    GOTO:          ST.SESSION,  // шаг внутри сессии
  },
  [ST.LOCKED]: {
    UNLOCK: '@restore',   // возврат туда, откуда заблокировались

    /* Под замком сессия гражданина продолжает тикать (§6/S9c) — значит, под
       замком она может и кончиться. Оператор ушёл, заблокировав рабочее
       место; через полчаса истёк TTL, или гражданин отозвал согласие со
       своего телефона (§7 — «в любой момент»).

       Оба события ведут в LOCKED, а не в IDLE, и это не описка: замок
       снимается только re-auth'ом (§6/S9c). Уводить машину в IDLE значило бы
       разблокировать пустое рабочее место без пароля — то есть чинить утечку
       данных дырой в доступе. Данные при этом стираются (см. WIPES), а
       lockedFrom переписывается на IDLE: оператор вернётся, введёт пароль и
       попадёт на пустую главную, а не в сессию, которой больше нет. */
    TTL_0:   ST.LOCKED,
    REVOKED: ST.LOCKED,
  },
};

/* LOCK доступен из любого состояния (§2.2 «LOCKED ⇄ (из любого места)»),
   поэтому он вне таблицы — иначе пришлось бы дублировать его в каждой строке. */
const GLOBAL = { LOCK: ST.LOCKED };

/* §2.3.3 — «wipe при завершении/TTL/отзыве». Правило по СОБЫТИЮ, а не по
   тому, из какого состояния в какое идёт машина.

   Раньше здесь стоял список состояний, «несущих данные» (только SESSION), и
   стирали на выходе из него. Это ломалось ровно там, где §6/S9c разрешает
   сессии жить дальше: TTL, истёкший под замком, шёл LOCKED → LOCKED, из
   набора не выходил, и данные гражданина оставались в памяти запертого
   рабочего места. Событие же говорит само за себя: «приём завершён»,
   «время вышло», «согласие отозвано», «отмена» — после любого из них данных
   в памяти быть не должно, куда бы ни пришла машина. */
const WIPES = new Set(['END_CONFIRMED', 'TTL_0', 'REVOKED', 'CANCEL', 'REGISTERED']);

/* ---------- начальное состояние ----------
   Холодный старт и жёсткий рефреш (Cmd+Shift+R) — AUTH. Обычный F5
   восстанавливает оператора через restoreWorkstation() до старта роутера:
   рабочее место остаётся на смене, приём гражданина — нет. */
function initial() {
  return {
    app: ST.AUTH,
    step: null,
    lockedFrom: null,

    operator: null,          // {name, login} — появляется после MFA_OK
    bind: null,              // {tson, window} — появляется после BIND_OK

    /* Талон, по которому идёт приём: номер, зона, услуга из терминала. Не
       данные гражданина — в талоне нет ничего о человеке, — поэтому он
       живёт рядом с сессией, а не в ней, и виден уже на воротах (S2), когда
       гражданина ещё никто не опознал. Сам талон и его статус хранит сервер
       очереди (api.queue); здесь — только копия для шапки приёма. */
    ticket: null,

    identify: null,          // {method, maskedName} — маска, НЕ данные гражданина
    consent: null,           // {status, scopes, requestedAt}
    session: null,           // ЕДИНСТВЕННОЕ место данных гражданина (§2.3.1)

    shift: { served: 0, avgMs: 0, issued: 0, recent: [] },  // статистика смены, без ПД
    ui: { toasts: [], modal: null, demo: false },
  };
}

let state = initial();
const subscribers = new Set();

/* ---------- pub/sub ---------- */
export function subscribe(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

function notify(event) {
  for (const fn of subscribers) fn(state, event);
}

export function getState() { return state; }

/* Снимок вкладки: оператор уже прошёл MFA. Это не переход машины — AUTH→IDLE
   без MFA_OK в таблице нет — а восстановление рабочего места после F5.
   session / identify / consent намеренно не принимаем. */
export function restoreWorkstation({ operator, bind, shift } = {}) {
  if (!operator?.login) return false;
  wipe();
  state = {
    ...initial(),
    app: ST.IDLE,
    operator: { login: operator.login, name: operator.name || operator.login },
    bind: bind || null,
    shift: {
      served: Number(shift?.served) || 0,
      avgMs: Number(shift?.avgMs) || 0,
      issued: Number(shift?.issued) || 0,
      recent: [],
    },
  };
  notify('RESTORE');
  return true;
}

/* ---------- wipe (§2.3.3) ----------
   Обнуляет объект, отзывает все URL.createObjectURL сканов, вычищает
   DOM-контейнер сессии. Вызывается на КАЖДОМ выходе из состояния с данными.

   Список blob-URL держим здесь, а не в screens: экран может не успеть
   размонтироваться (TTL, отзыв согласия), а отозвать URL всё равно обязаны —
   иначе скан переживёт сессию в памяти вкладки. */
const blobUrls = new Set();

export function trackBlobUrl(url) {
  blobUrls.add(url);
  return url;
}

export function wipe() {
  for (const url of blobUrls) URL.revokeObjectURL(url);
  blobUrls.clear();

  state.session = null;
  state.identify = null;
  state.consent = null;

  // DOM-контейнер сессии — чтобы данные не остались в отсоединённых узлах.
  const host = document.getElementById('session-root');
  if (host) host.replaceChildren();
}

/* ---------- запись данных внутри сессии ----------
   Это НЕ переход. app остаётся SESSION, стрелки §2.2 не двигаются — двигаются
   данные: выбранная услуга, выданный доп. скоуп, черновик, сканы, номер
   заявления.

   Почему не через dispatch(). Таблица §2.2 не знает событий «черновик
   сохранён» или «скан добавлен», и добавить их туда значило бы соврать про
   машину: `legalEvents()` (по нему демо-панель строит кнопки — единственная
   причина, по которой она физически не умеет нелегальных переходов) начал бы
   предлагать «сохранить черновик» как переход состояния. Данные и состояния —
   разные вещи, и смешивать их в одной таблице дороже, чем развести.

   Гарантия §2.3.1 при этом не ослабевает, а усиливается: писать в session
   можно ТОЛЬКО из SESSION. Попытка положить данные гражданина в память вне
   сессии — это ровно тот баг, от которого защищает §2.3, поэтому она падает. */
export function patchSession(patch) {
  if (state.app !== ST.SESSION || !state.session) {
    throw new Error('store: запись данных гражданина вне сессии (§2.3.1)');
  }
  state.session = { ...state.session, ...patch };
  notify('SESSION_PATCH');
  return state.session;
}

// Смена языка или переход в карточку гражданина может случиться раньше
// автосохранения. Во время размонтирования не запускаем второй рендер.
export function rememberForm(serviceId, values) {
  if (state.app !== ST.SESSION || state.session?.service !== serviceId) return;
  if (state.step !== STEP.FORM && state.step !== STEP.DATA) return;
  state.session.draft = { serviceId, values };
}

/* ---------- dispatch ---------- */
export function dispatch(event, payload = {}) {
  const from = state.app;

  /* LOCK глобален (§2.2), но из LOCKED он бессмыслен: рабочее место уже
     заперто. И не просто бессмыслен — вреден: reduce переписал бы
     lockedFrom = LOCKED и потерял точку возврата, а с ней и сессию. После
     двойного LOCK первый UNLOCK возвращал в LOCKED, второй — в IDLE, и АРМ
     оказывался разблокированным на пустой главной с данными гражданина в
     памяти и выданными скоупами на «сервере» — ровно то, чего §2.3 обещает
     не допускать (Д-04). Поэтому no-op, а не переход. */
  if (event === 'LOCK' && from === ST.LOCKED) return state;

  const table = TRANSITIONS[from] || {};
  let to = GLOBAL[event] ?? table[event];

  if (to === undefined) {
    // Нелегальный переход = баг. Падаем громко: тихий no-op здесь означал бы
    // экран, застрявший в состоянии, которого нет на схеме §2.2.
    throw new Error(`store: недопустимый переход ${from} --${event}--> (нет в §2.2)`);
  }

  if (to === '@restore') {
    to = state.lockedFrom || ST.IDLE;
    state.lockedFrom = null;
  }

  if (WIPES.has(event)) wipe();

  reduce(event, payload, from, to);
  state.app = to;
  notify(event);
  return state;
}

/* ---------- редьюсер ----------
   Меняет данные вокруг перехода. Сам переход уже вычислен по таблице. */
function reduce(event, p, from, to) {
  switch (event) {
    case 'MFA_OK':
      state.operator = p.operator;
      break;

    case 'BIND_OK':
      state.bind = p.bind;
      break;

    case 'LOCK':
      // Сессия гражданина продолжает тикать (§6/S9c) — поэтому НЕ wipe.
      // Экран закрыт, данные в памяти. Разблокировка = re-auth.
      state.lockedFrom = from;
      break;

    case 'START':
      // Приём начинается с поиска профиля, а не с метода (§6/S2): способ входа
      // выбирают после того, как реестр ответил, есть ли у человека профиль.
      // Поэтому метода здесь ещё нет — его кладёт ID_SENT.
      //
      // «Начать приём» относится к конкретному вызванному талону: экран
      // передаёт талон, который сервер очереди только что перевёл в «на
      // приёме». Талон живёт до конца приёма и уходит вместе с ним.
      state.identify = { method: null, maskedName: null };
      state.ticket = p.ticket || null;
      break;

    case 'REGISTER':
      // desk — регистрация начата с главной: талона нет, номер ещё не спрашивали.
      state.ticket = null;
      state.identify = { registered: false, desk: true };
      break;

    case 'ENROLLED':
      state.identify = { registered: true };
      break;

    case 'CHANGE_SERVICE': {
      const { method, maskedName } = state.identify;
      wipe();
      state.step = null;
      // changing — услугу меняют намеренно: шаг «Услуга» откроет каталог, а
      // не услугу из талона (screens/catalog.js).
      state.identify = { method, maskedName, changing: true };
      break;
    }

    case 'VERIFY':
      state.identify = { method: p.method, maskedName: p.maskedName };
      break;

    case 'ID_SENT':
      // Только маскированный отклик (§2.2, таблица «Данные гражданина в памяти»).
      state.identify = { ...state.identify, ...p };
      state.consent = { status: 'waiting', scopes: p.scopes || [], requestedAt: Date.now() };
      break;

    case 'DENIED':  state.consent = { ...state.consent, status: 'denied' }; break;
    case 'TIMEOUT': state.consent = { ...state.consent, status: 'timeout' }; break;
    case 'RETRY':   state.consent = { ...state.consent, status: 'waiting', requestedAt: Date.now() }; break;

    case 'NOT_REGISTERED':
      // Поиск не нашёл профиля — дальше регистрация (§6/S2b). О человеке в
      // памяти нет ничего: телефон спросит и подтвердит её первый шаг.
      state.identify = { ...state.identify, registered: false };
      state.consent = null;
      break;

    case 'GUEST':
      // Guest reception is deliberately data-light: no identity, consent
      // scopes or registry object enters memory. The catalog then exposes
      // only services explicitly marked guest:true.
      state.identify = { method:'guest', maskedName:null };
      state.consent = { status:'not-required', scopes:[], via:'guest' };
      state.session = {
        guest:true, citizen:{ profile:{} }, scopes:[], startedAt:Date.now(),
        service:null, draft:null, docs:{}, application:null, enrolled:null,
      };
      state.step = STEP.CATALOG;
      break;

    case 'GUEST_LEAVE':
      // Талон тот же, приём продолжается: стираем только гостевую сессию.
      wipe();
      state.step = null;
      state.identify = { method: null, maskedName: null };
      break;

    case 'GRANTED':
      // Только после согласия открываем данные гражданина и дела по услуге.
      state.consent = {
        ...state.consent,
        status: 'granted',
        scopes: p.scopes || [],
        via: 'app',
      };
      state.session = {
        citizen: p.citizen,
        scopes: p.scopes || [],
        startedAt: Date.now(),
        service: state.identify.service || null,
        draft: null,        // черновик формы (S6)
        docs: {},           // сканы по пунктам чеклиста (S7)
        application: null,  // принятое заявление (S8)
        pending: p.pending || [],
      };
      state.step = state.session.service ? STEP.FORM : STEP.CATALOG;
      break;

    case 'GOTO':
      if (p.step === STEP.DATA && state.step !== STEP.DATA) state.session.returnStep = state.step;
      state.step = p.step;
      break;

    case 'END_CONFIRMED':
    case 'TTL_0':
    case 'REVOKED':
      // wipe() уже отработал в dispatch до reduce.
      // Талон с рабочего места уходит вместе с приёмом. На сервере он либо
      // закрыт результатом (END_CONFIRMED из диалога завершения), либо всё
      // ещё «на приёме» — тогда главная покажет его в окне и предложит
      // завершить или начать заново.
      state.step = null;
      state.ticket = null;
      state.shift = { ...state.shift, served: state.shift.served + (event === 'END_CONFIRMED' ? 1 : 0) };

      // Приём кончился, пока рабочее место заперто. Замок не снимаем (см.
      // TRANSITIONS[LOCKED]), но точку возврата переписываем: lockedFrom всё
      // ещё указывает на SESSION, и без этой строки оператор, введя пароль,
      // попадал бы в сессию, от которой остался один шелл — app=SESSION при
      // session=null. Роутер считает такой роут легальным (состояние-то
      // SESSION) и честно рисует каталог без гражданина.
      if (from === ST.LOCKED) state.lockedFrom = ST.IDLE;
      break;

    case 'REGISTERED':
    case 'CANCEL':
      state.ticket = null;
      state.identify = null;
      state.consent = null;
      state.step = null;
      break;
  }
}

/* ---------- тест-хук ----------
   Демо-панель (§11.5) и проверки приватности должны уметь вернуть АРМ
   в исходное состояние, не перезагружая страницу. */
export function __reset() {
  wipe();
  clearArm();
  state = initial();
  notify('RESET');
}

/* Разрешённые переходы из текущего состояния — демо-панель рисует по ним
   кнопки, поэтому она физически не может предложить нелегальный переход.

   Из LOCKED прячем LOCK: он теперь no-op (см. dispatch), а кнопка, которая
   ничего не делает, — это та же ложь, что и кнопка без обработчика. */
export function legalEvents() {
  const global = state.app === ST.LOCKED ? [] : Object.keys(GLOBAL);
  return [...Object.keys(TRANSITIONS[state.app] || {}), ...global];
}

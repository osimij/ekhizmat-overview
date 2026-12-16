/* ============================================================
   mock/api.js — §11.3. Контракты под будущий бэкенд.

   Мок обязан врать правдоподобно: латентность 300–900ms и настоящие ошибки.
   Если мок отвечает мгновенно и всегда «ок», состояния loading/error никто
   не увидит до интеграции — а §7 требует, чтобы они были реализованы.

   Три вещи, которые этот файл держит на себе намеренно:

   1. **Согласие — на стороне «сервера».** `grant.scopes` живёт здесь, а не в
      store. Иначе `citizen.get()` спрашивал бы разрешение у того, кто хочет
      данные, и 403 из §6/S5 был бы декорацией. Тут его не обойти из UI.
   2. **Ответ гражданина — не ответ сервера.** QR-скан, подтверждение согласия
      и выдача доп. скоупа приходят от человека с телефоном, поэтому это не
      `await`-ответ на запрос, а событие: запрос регистрирует ожидание, а
      демо-панель (§11.5) играет за гражданина.
   3. **Сбои — переключаемые, а не случайные.** §7 требует, чтобы каждое
      краевое состояние воспроизводилось; случайный сбой воспроизвести нельзя.
   ============================================================ */
import {
  OPERATORS, TSONS, CITIZENS, CATALOG, SERVICE, BASE_SCOPES, citizenSlice,
  REGISTRY, PASSPORT_FIELDS, OCR_TRUST, buildCitizen, digits, LOOKUP,
  TSON_DASHBOARD, visitsOf,
  QUEUE_TICKETS, QUEUE_ZONE_BY_LETTER, WINDOW_ZONES, QUEUE_NORM_MIN, QUEUE_RECALLS,
  QUEUE_KIOSK, VISIT_RESULTS,
} from './data.js';

const LATENCY = [300, 900];
const delay = (ms) => new Promise(r =>
  setTimeout(r, ms ?? LATENCY[0] + Math.random() * (LATENCY[1] - LATENCY[0])));

export class ApiError extends Error {
  constructor(code, message, meta = {}) {
    super(message);
    this.code = code;
    Object.assign(this, meta);
  }
}

/* ============================================================
   Симулятор: гражданин, его телефон и сбои инфраструктуры (§11.5, §7)
   ============================================================ */
const listeners = new Set();
const emit = () => listeners.forEach(fn => fn());

export const sim = {
  /* Переключаемые сбои §7. Каждый — строка матрицы, а не «иногда бывает». */
  faults: {
    network: false, registry: false, imzo: false, noDocuments: false, scanner: false,
    printer: false, blurry: false, push: false,
    // «Лицо не совпало» — и при входе без телефона (§6/S2, с профилем), и на
    // третьем шаге регистрации (§6/S2b, с фото в паспорте). Тумблер, а не
    // случайность: путь ошибки обязан быть воспроизводим, как и «push не
    // доставлен».
    face: false,
    // §6/S2b — «распознавание не удалось». Отдельно от blurry: размытый скан
    // роняет уверенность по визуальной зоне и оставляет MRZ, а отказ OCR не
    // даёт вообще ничего, и путь у этих двух состояний разный.
    ocr: false,
  },

  /* Ожидания ответа от гражданина. null = никто ничего не ждёт. */
  pending: { identify: null, consent: null, scope: null },

  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  setFault(key, on) { sim.faults[key] = on; emit(); },

  /* --- за гражданина --- */
  identified() {
    // Отвечает тот, кого нашёл поиск: QR, push и лицо привязаны к найденному
    // профилю, и подтвердить вход может только его владелец (§6/S2).
    // CITIZENS[0] — запасной путь для демо-панели, минующей поиск.
    current = target || CITIZENS[0];
    settle('identify', {
      maskedName: maskFull(current.profile.full), scopes: BASE_SCOPES, registered: true,
    });
  },
  /* Отдаём СРЕЗ по выданным скоупам, а не гражданина целиком (Д-02): в память
     АРМ не должно попасть больше, чем гражданин выдал. Прогрессивные скоупы
     досылают свой кусок отдельно — см. scope.js. */
  consentGranted() {
    settle('consent', { status: 'granted' });
  },
  consentDenied()  { settle('consent', { status: 'denied' }); },
  consentTimeout() { settle('consent', { status: 'timeout' }); },
  scopeGranted() {
    const p = sim.pending.scope;
    if (!p) return;
    grant.scopes = [...new Set([...grant.scopes, p.scope])];
    grant.at[p.scope] = Date.now();     // время выдачи именно этого скоупа
    settle('scope', { status: 'granted', scope: p.scope });
  },
  scopeDenied() { settle('scope', { status: 'denied', scope: sim.pending.scope?.scope }); },
};

function await_(kind, meta = {}) {
  abort(kind);
  return new Promise(resolve => {
    sim.pending[kind] = { ...meta, resolve };
    emit();
  });
}

function settle(kind, value) {
  const p = sim.pending[kind];
  if (!p) return;
  sim.pending[kind] = null;
  p.resolve(value);
  emit();
}

/* Экран ушёл (Esc, TTL, отзыв) — ожидание снимаем. Резолвим null, а не
   reject: «никто не ответил, и это не ошибка» — обычный исход, а не сбой,
   и незачем заставлять каждый экран ловить исключение при размонтировании. */
function abort(kind) {
  const p = sim.pending[kind];
  if (!p) return;
  sim.pending[kind] = null;
  p.resolve(null);
  emit();
}

/* ============================================================
   Состояние «сервера»
   ============================================================ */
/* at — время выдачи КАЖДОГО скоупа, а не всего согласия (Д-16). Базовые
   выдаются одним «да» гражданина, прогрессивные — каждый своим, иногда сильно
   позже; §6/S9a требует показывать «скоуп · время выдачи», и один общий
   штамп на всех врал бы ровно про те скоупы, ради которых поповер и открыт. */
let grant = { scopes: [], grantedAt: null, at: {} };
let otpAttempts = 0;
let lockedUntil = 0;
/* Счётчик продолжает список «Последних заявлений» с S1, а не начинается
   заново: смена идёт с утра, и первое же оформленное за демонстрацию
   заявление должно встать следующим за теми, что там уже показаны. */
let appNo = 472;

/* Гражданин, которого сейчас обслуживают. До S2b его роль играл CITIZENS[0]:
   гражданин был один, и «текущий» совпадал с «единственным». С регистрацией
   (§6/S2b) в реестре появляются новые записи, и подставлять первую значило бы
   показать оператору данные постороннего человека — худший из возможных багов
   в этом продукте. Ставится ровно в двух местах: при удачной идентификации и
   при завершённой регистрации. Снимается на session.end(). */
let current = null;

/* Телефон, на который ушёл последний код. Живёт здесь, а не в экране: именно
   «сервер» знает, чей номер он подтвердил, и именно он решает, есть ли за этим
   номером гражданин. Экран, хранящий это у себя, мог бы подставить в
   регистрацию другой номер — тот, что оператор успел перебрать в поле. */
let otpPhone = '';

/* Профиль, который нашёл поиск «телефон или паспорт» (§6/S2). Это ещё не
   гражданин в обслуживании (current): найти — не значит подтвердить. Но все
   способы входа привязаны к нему — QR примет скан только из его приложения,
   push уйдёт только на его устройство, SMS — только на его номер. Иначе человек
   из очереди мог бы отсканировать код с экрана и открыть оператору свои
   данные вместо данных того, кто стоит у окна. */
let target = null;

/* Фолбэк на CITIZENS[0] нужен только для путей, минующих идентификацию:
   демо-панель дёргает GRANTED напрямую (§11.5). В обычном сценарии current
   уже стоит. */
const who = () => current || CITIZENS[0];

/* §7 — «Сеть пропала». Проверяется первым в каждом вызове: офлайн не выбирает,
   какие запросы ронять. */
function net() {
  if (sim.faults.network) throw new ApiError('OFFLINE', 'Нет связи с сервером');
}

export const auth = {
  /* §11.3 — «ошибки по спец-логину fail». */
  async login(loginName, password) {
    await delay();
    net();

    if (Date.now() < lockedUntil) {
      throw new ApiError('LOCKED_OUT', 'Слишком много попыток', { until: lockedUntil });
    }
    if (loginName === 'fail' || !password) {
      throw new ApiError('BAD_CREDENTIALS', 'Неверный логин или пароль');
    }

    const op = OPERATORS.find(o => o.login === loginName) || OPERATORS[0];
    otpAttempts = 0;
    return { otpRequired: true, operator: { login: loginName, name: op.name } };
  },

  async otp(code) {
    await delay();
    net();

    if (Date.now() < lockedUntil) {
      throw new ApiError('LOCKED_OUT', 'Слишком много попыток', { until: lockedUntil });
    }
    // Правильный код — любой, кроме заведомо неверного 111111: демо должно
    // проходиться без бумажки с кодом, но путь ошибки обязан быть достижим.
    if (code === '111111') {
      otpAttempts += 1;
      if (otpAttempts >= 3) {
        lockedUntil = Date.now() + 30_000;   // кулдаун с таймером (§6/S0)
        otpAttempts = 0;
        throw new ApiError('LOCKED_OUT', 'Слишком много попыток', { until: lockedUntil });
      }
      throw new ApiError('BAD_OTP', 'Неверный код', { left: 3 - otpAttempts });
    }
    if (!/^\d{6}$/.test(code)) throw new ApiError('BAD_OTP', 'Неверный код', { left: 3 - otpAttempts });

    return { ok: true };
  },

  async resendOtp() { await delay(); net(); return { ok: true }; },

  async bind({ tson, window: win }) {
    await delay();
    net();
    if (!tson || !win) throw new ApiError('BAD_BIND', 'Выберите ЦОН и окно');
    return { bind: { tson, window: win } };
  },

  /* LOCKED → re-auth (§6/S9c). В проде — Keycloak. */
  async reauth(password) {
    await delay();
    if (!password || password === 'fail') throw new ApiError('BAD_CREDENTIALS', 'Неверный пароль');
    return { ok: true };
  },

  async tsons() { await delay(); return TSONS; },
};

/* Статистика смены — операторская, без ПД (§6/S1).

   Источник — та же строка окна, которую руководитель видит в таблице
   «Окна и операторы» (TSON_DASHBOARD.center.windows): у оператора и у
   руководителя не два набора чисел, а один. Окно без данных (закрыто или
   номера нет в фикстуре) даёт нули, а не чужую строку. */
// Both dashboards read the same simulated window totals. Keep the fixtures
// intact so switching scenarios restores the normal day's baseline.
const shifts = new Map();
export const shift = {
  windows() {
    return TSON_DASHBOARD.center.windows.map(row => ({
      ...row, today: shifts.get(row.no)?.today ?? row.today,
    }));
  },
  scenario(windowNo, mode) {
    const no = Number(windowNo) || 1;
    shifts.delete(no);
    if (mode !== 'normal') {
      const consultations = mode === 'consult' ? 3 : 0;
      shifts.set(no, { today: { applications: 0, consultations, issued: 0, min: consultations ? 7 : 0 }, recent: [] });
    }
  },
  async stats(windowNo) {
    await delay();
    return this.snapshot(windowNo);
  },
  snapshot(windowNo) {
    const row = this.windows().find(w => w.no === Number(windowNo));
    const p = row?.today || { applications: 0, consultations: 0, issued: 0, min: 0 };
    return {
      visits: visitsOf(p),
      applications: p.applications,
      consultations: p.consultations,
      issued: p.issued,
      avgMin: p.min,
      // §6/S1 — «номера заявлений маскировать до последних цифр», без имён.
      // Номер сам по себе ПД не является: он говорит, какая услуга оформлена и
      // какой по счёту, но не кем. Поэтому в списке он показывается целиком.
      //
      // Статус — тот же, что в счётчиках выше: большинство заявлений сегодня
      // только оформлено, выдано — три. Список, где «выдано» стоит у всех
      // десяти, спорил бы с карточкой «Выдачи: 3» на том же экране.
      recent: shifts.get(row?.no)?.recent ?? (p.applications || p.issued ? [
        { no: appNoFor('fam-cert', 472), status: 'issued' },
        { no: appNoFor('marriage', 471), status: 'filed' },
        { no: appNoFor('pension-cert', 468), status: 'filed' },
        { no: appNoFor('passport-replace', 467), status: 'filed' },
        { no: appNoFor('no-crime', 465), status: 'issued' },
        { no: appNoFor('tax-debt', 463), status: 'filed' },
        { no: appNoFor('birth-reg', 461), status: 'filed' },
        { no: appNoFor('addr-reg', 459), status: 'filed' },
        { no: appNoFor('ip-reg', 457), status: 'issued' },
        { no: appNoFor('land-extract', 454), status: 'filed' },
      ].slice(0, p.applications + p.issued) : []),
    };
  },
};

/* Номер заявления: ГОД-НОМЕР УСЛУГИ-ПОРЯДКОВЫЙ («2026-01-114-0472»).

   Прежний «2107-44» был датой приёма плюс счётчик, и по нему нельзя было
   сказать ничего: ни года (две цифры дня и месяца), ни услуги. Оператор в
   списке «Последние заявления» видит номера без имён — §6/S1 запрещает имена
   — и остаётся с номером как с единственной зацепкой: «это какая была?».
   Номер услуги из каталога отвечает на этот вопрос, не называя гражданина.

   Формат один на всё приложение: список на S1 и номер, выданный на S8, —
   это один и тот же номер в жизни гражданина, и выглядеть они обязаны
   одинаково. */
function appNoFor(serviceId, seq) {
  const svc = SERVICE[serviceId];
  return `${new Date().getFullYear()}-${svc?.no || '00-000'}-${String(seq).padStart(4, '0')}`;
}

/* ============================================================
   S2 · Идентификация (§6/S2)
   ============================================================ */
export const identify = {
  /* Шаг первый: есть ли у человека профиль (§6/S2). Оператор не спрашивает
     гражданина «у вас есть аккаунт?» — люди этого не помнят, — он спрашивает
     реестр. Ответ — только факт и то, что нужно для выбора способа входа:
     маска номера, на который уйдёт код, и есть ли лицо для сверки. Имени
     здесь нет: найти профиль — не значит подтвердить, что это он (§2.3). */
  async lookup({ kind, value } = {}) {
    await delay();
    net();
    const read = LOOKUP[kind];
    const q = read ? read(value) : null;
    if (!q?.complete) throw new ApiError('BAD_LOOKUP', 'Телефон — 9 цифр, паспорт — A 12 345 678');
    if (sim.faults.registry) throw new ApiError('LOOKUP_DOWN', 'Реестр не отвечает', { status: 503 });

    target = { phone: REGISTRY.byPhone, passport: REGISTRY.byDoc, inn: REGISTRY.byInn }[kind](q.value);
    if (!target) return { found: false, kind };
    if (sim.faults.imzo) {
      target = null;
      return { found: true, kind, needsImzo: true };
    }

    return {
      found: true,
      kind,
      sentTo: maskPhone(digits(target.profile.phone)),
      face: !!target.biometric?.face,
    };
  },

  /* Демо-развилка: «считать, что профиль нашёлся». В демо-реестре один
     гражданин (CITIZENS[0], +992 90 123 45 67), и любой другой набранный
     номер честно уводит в регистрацию — показать ветку зарегистрированного
     можно было, только зная этот номер. Здесь поиск привязывается к
     демо-профилю независимо от набранного: дальше QR, IMZO, SMS и сверка
     лица идут ровно так же, как после настоящего «найден». Ответ тот же, что
     у lookup, — экран не отличает одно от другого. */
  async assumeFound(kind) {
    await delay(200);
    net();
    target = CITIZENS[0];
    return {
      found: true,
      kind,
      sentTo: maskPhone(digits(target.profile.phone)),
      face: !!target.biometric?.face,
    };
  },

  /* QR для найденного профиля. Ответ придёт не отсюда — гражданин ещё не
     сканировал. Код живёт две минуты и привязан к профилю: скан из чужого
     приложения сервер отклонит. */
  async qr() {
    await delay(300);
    net();
    if (!target) throw new ApiError('NO_TARGET', 'Сначала найдите профиль');
    return { challenge: rnd(), ttlMs: 120_000 };
  },

  /* Уведомление в приложение IMZO — на устройство, привязанное к профилю.
     Номер вводить не нужно: поиск уже знает, чей это профиль. */
  async push() {
    await delay();
    net();
    if (!target) throw new ApiError('NO_TARGET', 'Сначала найдите профиль');
    // §6/S2 «push не доставлен» — сбой инфраструктуры, поэтому тумблер (§7),
    // а не особый номер: у гражданина с тем же номером push может не дойти
    // сегодня и дойти завтра.
    if (sim.faults.push) {
      throw new ApiError('PUSH_UNDELIVERED', 'Push не доставлен: приложение не открывается');
    }
    return { sentTo: maskPhone(digits(target.profile.phone)), resendAfterMs: 30_000 };
  },

  /* SMS уходит на ЛЮБОЙ валидный номер, даже незнакомый реестру, и это не
     послабление, а весь смысл §6/S2b: гражданин, который никогда не заходил в
     eKhizmat, не может подтвердить себя приложением — у него его нет. Код в
     SMS доказывает единственное, что можно доказать до паспорта: телефон в
     руках у того, кто стоит у окна. Дальше личность подтверждает документ.

     Поэтому «не найден в реестре» здесь больше не ошибка, а факт: registered:
     false.

     Без номера код уходит на телефон найденного профиля: при входе оператор
     номер не вводит — его знает поиск, даже если искали по паспорту. */
  async sms(contact) {
    await delay();
    net();
    if (!contact && !target) throw new ApiError('NO_TARGET', 'Сначала найдите профиль');
    otpPhone = validContact(contact || target.profile.phone);
    return {
      sentTo: maskPhone(otpPhone),
      registered: !!REGISTRY.byPhone(otpPhone),
    };
  },

  /* OTP-резерв: код гражданин диктует вслух, поэтому проверка синхронная —
     ждать «событие от телефона» тут нечего. */
  async smsConfirm(code) {
    await delay();
    net();
    if (!/^\d{6}$/.test(code) || code === '111111') {
      throw new ApiError('BAD_OTP', 'Неверный код');
    }

    const found = REGISTRY.byPhone(otpPhone);
    if (!found) {
      // Телефон подтверждён, гражданина нет — вход в регистрацию (§6/S2b).
      // Скоупов не отдаём: выдавать нечего, данных в реестре ещё не существует.
      return { registered: false, phone: otpPhone };
    }

    current = found;
    return {
      registered: true,
      maskedName: maskFull(found.profile.full),
      scopes: BASE_SCOPES,
      phone: otpPhone,
    };
  },

  /* Сверка лица — запасной вход, когда телефона с собой нет (§6/S2). Лицо
     сверяется 1:1 с шаблоном найденного профиля, а не ищется по всему реестру:
     поиск уже сказал, кто это должен быть, и сравнение «он ли это» точнее и
     честнее, чем «кто это». Шаблон есть у каждого, кто прошёл регистрацию в
     ЦОН: лицо — её третий шаг (§6/S2b).

     Совпадение приходит не отсюда (гражданин ещё перед камерой) — его резолвит
     identify.wait(), за который в демо играет панель (§11.5). Здесь же —
     единственный синхронный отказ: лицо не совпало (тумблер §7). Он
     бросается на старте, как PUSH_UNDELIVERED у push: обе ошибки — «этим
     способом идентифицировать не вышло». */
  async face() {
    await delay();
    net();
    if (!target?.biometric?.face) throw new ApiError('NO_FACE', 'В профиле нет снимка лица');
    if (sim.faults.face) {
      throw new ApiError('FACE_NO_MATCH', 'Лицо не совпало с профилем', { status: 404 });
    }
    return { ttlMs: 60_000 };
  },

  /* Ожидание действия гражданина (push/лицо). Резолвится демо-панелью.
     method прокидывается в ожидание, чтобы демо-панель подписала кнопку «за
     гражданина» тем, что он делает на самом деле (открыл push / посмотрел в
     камеру), а не одним словом на все методы. */
  wait(method) { return await_('identify', { method }); },
  abort() { abort('identify'); },

  /* Экран идентификации ушёл — найденный профиль больше никто не ждёт.
     Держать его «на сервере» до следующего поиска значило бы оставить
     привязку QR и push к человеку, который, может быть, уже ушёл от окна. */
  forget() { abort('identify'); target = null; },
};

/* ============================================================
   S2b · Регистрация нового гражданина (§6/S2b)

   Гражданин впервые пришёл в ЦОН и в eKhizmat его нет. Всё, что о нём
   известно, лежит на столе — паспорт. Отсюда три вызова: снять разворот,
   прочитать его, записать проверенное в реестр.

   Разделение scan/extract намеренное, хотя в одном вызове было бы короче.
   Пересканировать и перечитать — разные операции с разной ценой: скан живёт,
   пока оператор правит поля, и повторное распознавание того же скана не
   должно гонять сканер по бумаге ещё раз. К тому же в проде это два разных
   сервиса (драйвер сканера и OCR ведомства), и один падает без другого.
   ============================================================ */

/* Что «распознаёт» мок. Вымышленный гражданин (§10), намеренно НЕ тот, что
   лежит в CITIZENS: демо должно показать появление новой записи, а не
   повторную регистрацию известной.

   confidence — не украшение. Поля MRZ приходят с контрольными цифрами и
   потому сверены; визуальная зона — кириллица, печати и штампы, и там OCR
   ошибается. Ошибка здесь заложена НАМЕРЕННО: «ШBКД» набран латинской B
   вместо кириллической В — классическая подмена, которую глаз оператора
   ловит, а строковое сравнение нет. Без такой ошибки экран правки нечего
   было бы демонстрировать: он существует ровно для этого случая (§6/S2b). */
const OCR_SOURCE = {
  full:       { value: 'Назарзода Гулнора Саидовна',      c: 0.99 },
  birth:      { value: '03.11.1996',                      c: 0.99 },
  sex:        { value: 'f',                               c: 0.99 },
  birthPlace: { value: 'г. Кӯлоб, Хатлонская обл.',       c: 0.74 },
  docNo:      { value: 'B 45 678 901',                    c: 0.98 },
  issued:     { value: '19.06.2021',                      c: 0.93 },
  expires:    { value: '19.06.2031',                      c: 0.98 },
  issuedBy:   { value: 'ШBКД р-н Фирдавсӣ',               c: 0.71 },
  inn:        { value: '987654321',                       c: 0.88 },
  address:    { value: 'г. Душанбе, р-н Фирдавси, ул. Борбад, 7, кв. 33', c: 0.69 },
};

export const enroll = {
  /* Разворот паспорта. Отдельно от docs.scan(): там страница А4 документа
     заявления, здесь разворот 125×88 с MRZ — и оператор обязан видеть
     разницу, иначе не поймёт, что именно кладёт в сканер. */
  async scan(page = 1) {
    await delay(600);
    net();
    if (sim.faults.scanner) throw new ApiError('NO_SCANNER', 'Сканер не отвечает');
    return { id: rnd(), page, url: passportPng(page), blurry: sim.faults.blurry };
  },

  /* Чтение разворота. Возвращает по полю: значение, уверенность и зону.
     Зону отдаём наружу, потому что от неё зависит поведение экрана: MRZ
     сверена контрольной цифрой и приходит закрытой на правку, визуальная —
     под проверку глазами. */
  async extract(scans = []) {
    await delay(900);
    net();

    if (sim.faults.ocr) {
      throw new ApiError('OCR_FAILED', 'Не удалось распознать паспорт');
    }

    const pages = new Set(scans.map(s => s.page));
    const blurry = scans.some(s => s.blurry);

    const fields = {};
    for (const f of PASSPORT_FIELDS) {
      const src = OCR_SOURCE[f.id];

      // Разворот не отсканирован — поля с него не выдумываем. Пустое поле
      // честнее подставленного: адрес живёт на странице регистрации, и если
      // её не сняли, взять его неоткуда.
      if (!pages.has(f.page) || !src) {
        fields[f.id] = { value: '', confidence: 0, zone: f.zone };
        continue;
      }

      // §7 «скан размыт»: MRZ выживает (её читает не глаз, а контрольная
      // сумма), визуальная зона рассыпается. Это и есть разница между
      // «пересканируйте» и «проверьте вручную».
      const blur = blurry && f.zone === 'visual';
      fields[f.id] = {
        value: blur ? '' : src.value,
        confidence: blur ? 0 : src.c,
        zone: f.zone,
      };
    }

    return { fields, mrzValid: !sim.faults.blurry, blurry };
  },

  /* Проверка ИНН на дубль (§6/S2b). Отдельный вызов, а не проверка в submit:
     оператор должен узнать о дубле, набирая ИНН, а не после того, как
     заполнил весь паспорт. */
  async checkInn(inn) {
    await delay(200);
    net();
    const d = digits(inn);
    if (d.length !== 9) return { ok: false, reason: 'format' };

    const found = REGISTRY.byInn(d);
    if (found) {
      throw new ApiError('DUPLICATE_INN', 'Гражданин с таким ИНН уже зарегистрирован', {
        status: 409, maskedName: maskFull(found.profile.full),
        phone: maskPhone(digits(found.profile.phone)),
      });
    }
    return { ok: true };
  },

  /* Запись в реестр. Здесь же — выдача базовых скоупов, и это осознанное
     решение, а не срезанный угол.

     Обычный приём (§6/S3) спрашивает согласие у телефона гражданина, потому
     что оператор гражданина не видел и подтвердить его личность может только
     сам гражданин. При регистрации всё наоборот: человек стоит у окна, отдал
     паспорт в руки, подтвердил телефон кодом и слышит, что оператор читает с
     экрана. Отправлять ему после этого пуш «разрешаете ли вы оператору
     видеть данные, которые вы только что ему продиктовали» — обряд, а не
     защита; приложения у него к тому же ещё нет.

     Поэтому согласие фиксируется здесь, но фиксируется ЧЕСТНО: via говорит,
     каким путём оно получено, и §6/S9a показывает это в поповере скоупов
     вместо «подтверждено гражданином в приложении». Врать в аудите нельзя
     даже в удобную сторону. */
  /* face — итог третьего шага (§6/S2b): { matched } если камера подтвердила
     совпадение с фото в паспорте, { manual } если оператор сверил лицо глазами
     после отказа камеры. Шаблон уходит в запись только при совпадении камерой:
     сверка глазами подтверждает личность сегодня, но входить по лицу в
     следующий раз не по чему. */
  async submit({ fields, phone, by, face = null }) {
    await delay();
    net();

    const missing = PASSPORT_FIELDS.filter(f => f.required && !String(fields[f.id] || '').trim());
    if (missing.length) {
      throw new ApiError('FIELDS_REQUIRED', 'Заполните обязательные поля',
        { missing: missing.map(f => f.id) });
    }

    const dup = REGISTRY.byInn(fields.inn);
    if (dup) {
      throw new ApiError('DUPLICATE_INN', 'Гражданин с таким ИНН уже зарегистрирован', {
        status: 409, maskedName: maskFull(dup.profile.full),
      });
    }

    // §7 «реестр-источник недоступен»: запись в реестр — не чтение снимка,
    // подделать её нечем. Регистрация без реестра невозможна, и сказать об
    // этом надо прямо, а не сохранить «пока у себя».
    if (sim.faults.registry) {
      throw new ApiError('REGISTRY_DOWN', 'Реестр не отвечает — регистрация недоступна');
    }

    const at = new Date().toLocaleDateString('ru-RU');
    if (!face?.matched && !face?.manual) {
      throw new ApiError('FACE_REQUIRED', 'Сверьте лицо гражданина с фото в паспорте');
    }

    const record = REGISTRY.add(buildCitizen(fields, { phone: fmtPhone(phone), at, by }));
    // Биометрия — атрибут учётной записи, а не скоуп (см. data.js): в корень
    // записи, мимо citizen.get().
    if (face.matched) record.biometric = { face: true, enrolledAt: Date.now() };

    return { registered: true };
  },

  /* Третий шаг регистрации (§6/S2b): лицо у окна против фото в паспорте,
     1:1. Это не «снимок на память» — это проверка, что паспорт принёс его
     владелец. Поэтому она обязательна и стоит последней: сравнивать не с чем,
     пока разворот с фото не снят.

     Совпадение даёт камера, а не гражданин, — значит, мок резолвит его сам,
     как сканер и OCR (§11.5), а не ждёт демо-панели. Отказ — тумблер §7
     «лицо не распознано». */
  async faceMatch() {
    await delay(1600);
    net();
    if (sim.faults.face) {
      throw new ApiError('FACE_MISMATCH', 'Лицо не совпало с фото в паспорте', { status: 422 });
    }
    return { matched: true, score: 0.97 };
  },
};

/* ============================================================
   S3 · Согласие + прогрессивные скоупы (§6/S3, §6/S4, §6/S5)
   ============================================================ */
export const consent = {
  /* Стартовый запрос — базовый скоуп (§6/S3). */
  async request(scopes = BASE_SCOPES) {
    await delay();
    net();
    return { requestId: rnd(), scopes, ttlMs: 120_000 };
  },

  wait() { return await_('consent'); },

  // Only return the current person's previous cases for the approved service.
  approve(scopes, serviceId) {
    this.commit(scopes);
    const pending = cases.filter(c => c.owner === who() && c.app.serviceId === serviceId && !c.issued)
      .map(c => ({ ...c.app }));
    return { citizen: citizenSlice(scopes, who()), scopes, pending };
  },

  clear() {
    this.abort();
    grant = { scopes: [], grantedAt: null, at: {}, via: null };
  },

  /* Гражданин подтвердил — «сервер» открывает доступ. Ровно здесь, и нигде
     больше, скоупы становятся выданными: citizen.get() смотрит только сюда.

     via — каким путём получено согласие: 'app' (гражданин нажал в приложении,
     §6/S3) или 'enrollment' (личная явка с паспортом, §6/S2b). §6/S9a обещает
     показывать «кем подтверждён», и одна подпись на оба пути была бы ложью в
     аудите — ровно в том месте, ради которого аудит и существует. */
  commit(scopes, via = 'app') {
    const now = Date.now();
    grant = { scopes: [...scopes], grantedAt: now, at: {}, via };
    for (const s of scopes) grant.at[s] = now;
    emit();
  },

  /* Доп. скоуп по требованию услуги (§6/S4, §6/S5). Мини-таймер 60с. */
  async requestScope(scope) {
    await delay();
    net();
    return { requestId: rnd(), scope, ttlMs: 60_000 };
  },

  waitScope(scope) { return await_('scope', { scope }); },

  abort() { abort('consent'); abort('scope'); },

  granted() { return [...grant.scopes]; },

  /* Время выдачи конкретного скоупа (§6/S9a). null — скоуп не выдан. */
  grantedAt(scope) { return grant.at[scope] ?? null; },

  /* Путь получения согласия (§6/S9a «кем подтверждён»). */
  via() { return grant.via || 'app'; },
};

/* ============================================================
   S5/S6 · Данные гражданина (§6/S5)
   ============================================================ */
export const citizen = {
  /* §6/S5 приёмка: «ответ мок-API для невыданного скоупа — HTTP 403 без тела
     данных». Проверяем по grant.scopes — состоянию «сервера», которое UI не
     правит. Соврать здесь нельзя: данных в ответе просто нет. */
  async get(scope) {
    await delay();
    net();

    if (!grant.scopes.includes(scope)) {
      throw new ApiError('FORBIDDEN', 'Скоуп не выдан гражданином', { status: 403, scope });
    }

    // Только что зарегистрированный гражданин (§6/S2b) есть в реестре
    // документов и адресов, но не в ЗАГСе, БДД и налоговой: паспорт этих
    // данных не содержит, а других источников о нём пока нет. 404 здесь —
    // нормальный ответ про нового человека, а не сбой.
    const data = scope === 'documents' && sim.faults.noDocuments ? null : who()[scope];
    if (!data) throw new ApiError('NOT_FOUND', 'Нет данных', { status: 404, scope });

    // §7 «Реестр-источник недоступен»: снимок в кеше есть, свежесть неизвестна.
    // Поэтому данные отдаём, но помечаем — S5 покажет янтарный банер, а S6
    // откажется автозаполнять из непроверенного снимка (§7: «поля без
    // автозаполнения → ручной ввод»).
    return { ...data, stale: sim.faults.registry };
  },
};

/* ============================================================
   S4 · Каталог (§6/S4)
   ============================================================ */
export const catalog = {
  async list() { await delay(); net(); return CATALOG; },

  /* Живой поиск от 2 символов: имя + номер услуги + синонимы (§6/S4). */
  async search(q) {
    await delay(200);
    net();
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];

    return CATALOG.filter(x =>
      x.name.toLowerCase().includes(s) ||
      x.no.toLowerCase().includes(s) ||
      x.synonyms.some(w => w.includes(s)));
  },

  async get(id) {
    await delay();
    net();
    const s = SERVICE[id];
    if (!s) throw new ApiError('NOT_FOUND', 'Услуга не найдена', { status: 404 });
    return s;
  },
};

/* ============================================================
   S6/S7 · Заявление (§6/S6, §6/S7)
   ============================================================ */
/* Черновики живут на «сервере», а не в сессии, и это не оптимизация.
   §7: «TTL истёк при заполнении → черновик автосохранён… при новом приёме
   того же гражданина — восстановить черновик?», §14: «Куда уходит
   незавершённое заявление → черновик в профиле гражданина». Значит, черновик
   обязан пережить wipe() — он принадлежит гражданину, а не рабочему месту.
   Ключ — гражданин и услуга. Гостевой ввод не восстанавливается. */
const drafts = new Map();
const cases = [];
const draftKey = id => SERVICE[id]?.guest ? null : who().profile.inn + '/' + id;
sim.resetCases = () => { drafts.clear(); cases.length = 0; };

function caseFor(no) {
  const item = cases.find(c => c.owner === who() && c.app.no === no);
  if (!item || !grant.scopes.includes('profile')) throw new ApiError('FORBIDDEN', 'Нет доступа');
  return item;
}

export const application = {
  // Simulation controls stand in for the payment provider and the agency.
  advance(no) {
    const item = caseFor(no);
    if (item.app.status === 'payment') item.app.status = 'processing';
    else if (item.app.status === 'processing') item.app.status = 'ready';
    return { ...item.app };
  },

  issue(no) {
    const item = caseFor(no);
    if (item.app.status !== 'ready' || item.issued) return;
    item.issued = true;
    const tk = tickets.find(x => x.window === deskWindow && x.status === 'serving');
    if (tk) tk.issued = no;
  },

  async draft(payload) {
    const key = draftKey(payload.serviceId);
    await delay(200);
    net();
    const d = { savedAt: Date.now(), ...payload };
    if (key) drafts.set(key, d);
    return d;
  },

  async getDraft(serviceId) {
    await delay(200);
    return drafts.get(draftKey(serviceId)) || null;
  },

  async submit({ serviceId, values, docs }) {
    const owner = who();
    const access = grant;
    await delay();
    net();
    if (owner !== who() || access !== grant) throw new ApiError('FORBIDDEN', 'Нет доступа');
    const svc = SERVICE[serviceId];

    /* Паспорт, сверенный при регистрации (§6/S2b), закрывает требование
       «оригинал для сверки» — и закрывает его ЗДЕСЬ, на «сервере», а не
       только в чеклисте S7. Иначе экран разрешал бы отправку, а приём
       заявления её отклонял: два разных мнения об одном и том же документе,
       из которых оператор узнал бы о втором в самый неподходящий момент.

       Скоуп тут не проверяется намеренно. Согласие управляет тем, что видит
       АРМ, а не тем, что знает реестр: паспорт сверен независимо от того,
       открыл гражданин оператору свои документы или нет. */
    const idOk = (who().documents?.items || []).some(d => d.identity && d.verified);

    const missing = (svc?.docs || []).filter(d =>
      d.required && !docs?.[d.id]?.length && !(d.identity && idOk));

    if (missing.length) {
      throw new ApiError('DOCS_REQUIRED', 'Не хватает обязательных документов', { status: 422, missing });
    }

    drafts.delete(draftKey(serviceId));      // принято — черновика больше нет
    appNo += 1;
    const no = appNoFor(serviceId, appNo);
    attachApplication(no);         // результат «Заявление принято» станет доступен
    const app = {
      no, at: Date.now(), serviceId, instant: !!svc.instant,
      status: svc.instant ? 'ready' : svc.fee ? 'payment' : 'processing',
    };
    if (!svc.instant) cases.push({ owner, app, issued: false });
    return { ...app };
  },
};

/* ============================================================
   S7 · Сканер (§6/S7)
   ============================================================ */
export const docs = {
  /* §6/S7 — «мок-захват (600ms «шторка» + появление страницы)». */
  async scan(page = 1) {
    await delay(600);
    net();
    if (sim.faults.scanner) throw new ApiError('NO_SCANNER', 'Сканер не отвечает');

    return {
      id: rnd(),
      url: pagePng(page),
      blurry: sim.faults.blurry,   // §7 — переключается, а не выпадает случайно
    };
  },

  async upload(file) {
    await delay();
    net();
    if (file.size > 10 * 1024 * 1024) {
      throw new ApiError('TOO_BIG', 'Файл больше 10 МБ');
    }
    if (!/^(application\/pdf|image\/(jpeg|png))$/.test(file.type)) {
      throw new ApiError('BAD_TYPE', 'Только PDF, JPG или PNG');
    }
    return { id: rnd(), url: URL.createObjectURL(file), blurry: false, name: file.name };
  },
};

/* ============================================================
   S8 · Результат (§6/S8)
   ============================================================ */
export const result = {
  async pdf({ no, serviceId }) {
    await delay();
    net();
    const svc = SERVICE[serviceId];
    const blob = new Blob([buildPdf(svc?.name || 'Spravka', no)], { type: 'application/pdf' });
    return { url: URL.createObjectURL(blob), pages: 1 };
  },

  async print() {
    await delay();
    net();
    // Настоящий window.print() в прототипе не зовём: демо-стенд без принтера
    // отдал бы системный диалог вместо сценария. §11.3 — «фейковый PDF».
    if (sim.faults.printer) throw new ApiError('NO_PRINTER', 'Принтер не отвечает');
    return { ok: true };
  },

  async sendToApp() {
    await delay();
    net();
    return { ok: true, deliveredAt: Date.now() };
  },
};

/* ============================================================
   S9 · Сессия (§6/S9)
   ============================================================ */
export const session = {
  /* Продление = повторное подтверждение гражданином (§6/S9c), поэтому это
     не отдельный вызов, а тот же consent.request на 60с. */
  async extend() {
    await delay();
    net();
    return { ttlMs: 60_000 };
  },

  /* Завершение приёма: «сервер» отзывает доступ. После этого citizen.get()
     отдаёт 403 на всё — даже если бы в UI где-то остался старый экран. */
  async end() {
    grant = { scopes: [], grantedAt: null, at: {}, via: null };
    consent.abort();
    identify.abort();

    // Указатель на гражданина — тоже доступ, пусть и косвенный: оставленный
    // current после приёма означал бы, что следующий citizen.get() (например,
    // из зависшего экрана) знает, кого спрашивать. Скоупы отозваны, так что
    // ответом всё равно будет 403 — но полагаться на один замок там, где можно
    // закрыть оба, в этом файле не принято.
    current = null;
    target = null;
    otpPhone = '';

    // Состояние «сервера» изменилось — сообщаем. Без этого аудит §13 в
    // демо-панели показывал бы число скоупов на момент своей последней
    // перерисовки: она случается на dispatch(REVOKED), то есть ЗА 200ms до
    // того, как доступ реально отозван. Панель честно рисовала «выдано 4»
    // при уже стёртой сессии — и выглядело это как утечка, которой нет.
    // Аудит, который врёт, хуже отсутствующего (см. demo.js).
    emit();
    return { ok: true };
  },
};

/* ============================================================
   Электронная очередь центра (#/idle — «Очередь центра» и «Окно»)

   Решает здесь «сервер», а не экран: какие талоны окно может вызвать,
   какие действия доступны вызванному талону, куда его можно перевести и
   каким результатом закрыть приём. Каждое действие приходит с флагом
   enabled и, если оно недоступно, с причиной — кодом и параметрами, а
   подпись к ним АРМ берёт из словаря (queue.reason.*). Экран рисует ровно
   тот набор кнопок, который прислали, и в том порядке, в котором прислали:
   первое действие — главное.

   Сервер же перепроверяет действие при вызове. Экран мог показать кнопку
   секунду назад, а за эту секунду соседнее окно забрало талон, — такой
   вызов падает с ACTION_UNAVAILABLE и той же причиной, а не проходит молча.
   ============================================================ */
const queueListeners = new Set();
/* kind: 'data' — изменились талоны (перерисовать на месте), 'mode' — демо
   сменило сценарий (загрузить заново, со скелетоном). */
const queueEmit = (kind = 'data') => queueListeners.forEach(fn => fn(kind));

let tickets = [];
let queueSeq = {};
let kioskTurn = 0;
let queueMode = 'normal';      // normal · loading · error — сценарии демо-панели
let queueWaiters = [];         // запросы, которые висят в сценарии «Загрузка»
let deskWindow = 1;            // окно этого рабочего места — для привязки заявлений

function seedQueue() {
  const now = Date.now();
  tickets = QUEUE_TICKETS.map(seed => ({
    id: `t-${seed.no}`,
    no: seed.no,
    zone: QUEUE_ZONE_BY_LETTER[seed.no[0]],
    service: seed.service,
    status: seed.status,
    window: seed.window ?? null,
    from: seed.from ?? null,
    issuedAt: now - seed.age * 1000,
    // Талон, вызванный соседним окном, вызван недавно — гражданин идёт к окну.
    calledAt: seed.status === 'called' ? now - 40_000 : null,
    recalls: 0,
    startedAt: null,
    apps: [],
    result: null,
  }));
  queueSeq = {};
  for (const tk of tickets) {
    const letter = tk.no[0];
    queueSeq[letter] = Math.max(queueSeq[letter] || 0, Number(tk.no.slice(1)));
  }
}
seedQueue();

const ticketById = id => tickets.find(tk => tk.id === id);
const isOpenWindow = no => TSON_DASHBOARD.center.windows.find(w => w.no === no)?.status === 'serving';
const windowsForZone = zone => Object.entries(WINDOW_ZONES)
  .filter(([no, zones]) => zones.includes(zone) && isOpenWindow(Number(no)))
  .map(([no]) => Number(no));

/* Талон окна — тот, что вызван к нему или уже на приёме. Одновременно у окна
   один талон: второй вызов при живом первом — это два человека у одного
   окна. */
const currentOf = win => tickets.find(tk =>
  tk.window === win && (tk.status === 'called' || tk.status === 'serving'));

const inQueue = tk => tk.status === 'waiting' || tk.status === 'transferred' || tk.status === 'called';

const act = (id, reason = null) => ({ id, enabled: !reason, reason });

/* Можно ли этому окну вызвать талон. Причины — в порядке того, что оператор
   должен узнать первым: талон уже у другого окна важнее того, что окно и так
   занято своим. */
function callAction(tk, win) {
  if (tk.status === 'called' && tk.window !== win) {
    return act('call', { code: 'CALLED_ELSEWHERE', params: { window: tk.window } });
  }
  if (tk.status === 'transferred' && tk.window !== win) {
    return act('call', { code: 'ASSIGNED_ELSEWHERE', params: { window: tk.window } });
  }
  if (!(WINDOW_ZONES[win] || []).includes(tk.zone)) {
    return act('call', { code: 'OTHER_ZONE', params: { zone: tk.zone, windows: windowsForZone(tk.zone).join(', ') } });
  }
  const busy = currentOf(win);
  if (busy) return act('call', { code: 'WINDOW_BUSY', params: { no: busy.no } });
  return act('call');
}

function transferAction(tk, win) {
  const open = transferTargets(tk, win).some(target => target.enabled);
  return act('transfer', open ? null : { code: 'NO_TARGET', params: { zone: tk.zone } });
}

/* Набор действий зависит от состояния талона — это и есть контракт:
   вызванному — приём, повтор, неявка, перевод; принятому — завершение,
   новый приём и перевод; чужому — только вызов (или причина, почему нет). */
function actionsFor(tk, win) {
  const mine = tk.window === win && (tk.status === 'called' || tk.status === 'serving');
  if (!mine) return [callAction(tk, win)];

  if (tk.status === 'called') {
    return [
      act('start'),
      act('recall', tk.recalls < QUEUE_RECALLS ? null : { code: 'RECALL_LIMIT', params: { n: QUEUE_RECALLS + 1 } }),
      // Неявку отмечают после повторного вызова: с первого объявления
      // гражданин мог его просто не услышать.
      act('noShow', tk.recalls >= 1 ? null : { code: 'RECALL_FIRST', params: {} }),
      transferAction(tk, win),
    ];
  }
  return [act('finish'), act('restart'), transferAction(tk, win)];
}

/* Куда можно перевести талон. Список — все окна центра, кроме своего:
   оператору важно видеть и то, почему соседнее окно не подходит. */
function transferTargets(tk, win) {
  return TSON_DASHBOARD.center.windows
    .filter(w => w.no !== win)
    .map(w => {
      const base = { no: w.no, waiting: tickets.filter(x => x.status === 'transferred' && x.window === w.no).length };
      if (w.status === 'closed') return { ...base, enabled: false, reason: { code: 'TARGET_CLOSED', params: {} } };
      if (w.status === 'break') return { ...base, enabled: false, reason: { code: 'TARGET_BREAK', params: {} } };
      if (!(WINDOW_ZONES[w.no] || []).includes(tk.zone)) {
        return { ...base, enabled: false, reason: { code: 'TARGET_ZONE', params: { zone: tk.zone } } };
      }
      return { ...base, enabled: true, reason: null };
    });
}

function resultOptions(tk) {
  const results = tk.issued ? ['issued', ...VISIT_RESULTS] : VISIT_RESULTS;
  return results.map(id => {
    if (id === 'accepted') {
      return tk.apps.length
        ? { id, enabled: true, reason: null, app: tk.apps[tk.apps.length - 1] }
        : { id, enabled: false, reason: { code: 'NO_APPLICATION', params: {} } };
    }
    return { id, enabled: true, reason: null };
  });
}

/* То, что уходит в АРМ: копия без внутренних полей и с услугой по имени. */
function publicTicket(tk, win) {
  return {
    id: tk.id, no: tk.no, zone: tk.zone,
    service: { id: tk.service, name: SERVICE[tk.service]?.name || tk.service },
    status: tk.status, window: tk.window, from: tk.from,
    issuedAt: tk.issuedAt, calledAt: tk.calledAt, startedAt: tk.startedAt,
    recalls: tk.recalls, maxRecalls: QUEUE_RECALLS,
    actions: win ? actionsFor(tk, win) : [],
  };
}

/* Следующий для окна: сначала талоны, переведённые именно к нему (гражданин
   уже отстоял очередь у другого окна), потом самый давний из тех, что окно
   может вызвать. */
function nextFor(win) {
  const callable = tickets.filter(tk => inQueue(tk) && callAction(tk, win).enabled);
  return (callable.find(tk => tk.window === win) || callable[0])?.id ?? null;
}

async function queueGate() {
  await delay();
  net();
  while (queueMode === 'loading') await new Promise(resolve => queueWaiters.push(resolve));
  if (queueMode === 'error') throw new ApiError('QUEUE_DOWN', 'Сервис очереди не отвечает');
}

function mustAllow(tk, win, id) {
  if (!tk) throw new ApiError('TICKET_GONE', 'Талона уже нет в очереди');
  const a = actionsFor(tk, win).find(x => x.id === id);
  if (!a) throw new ApiError('ACTION_UNAVAILABLE', 'Действие недоступно', { reason: { code: 'STATE_CHANGED', params: {} } });
  if (!a.enabled) throw new ApiError('ACTION_UNAVAILABLE', 'Действие недоступно', { reason: a.reason });
}

function issueTicket(service) {
  const zone = zoneForService(service);
  const letter = Object.keys(QUEUE_ZONE_BY_LETTER).find(l => QUEUE_ZONE_BY_LETTER[l] === zone) || 'A';
  queueSeq[letter] = (queueSeq[letter] || 0) + 1;
  const no = `${letter}${String(queueSeq[letter]).padStart(3, '0')}`;
  const tk = {
    id: `t-${no}`, no, zone, service, status: 'waiting', window: null, from: null,
    issuedAt: Date.now(), calledAt: null, recalls: 0, startedAt: null, apps: [], result: null,
  };
  tickets.push(tk);
  return tk;
}

/* Зона новой услуги — по тем же правилам, что у терминала: регистрация
   актов и учёта — в зону B, консультационные — в C, остальное — документы. */
function zoneForService(service) {
  const seed = QUEUE_TICKETS.find(x => x.service === service);
  return seed ? QUEUE_ZONE_BY_LETTER[seed.no[0]] : 'docs';
}

export const queue = {
  onChange(fn) { queueListeners.add(fn); return () => queueListeners.delete(fn); },

  /* Всё, что нужно главной окна, одним ответом: очередь центра, талон
     своего окна и тот, кого сервер предлагает вызвать следующим. */
  async state(win) {
    deskWindow = win;
    await queueGate();
    const current = currentOf(win);
    return {
      tickets: tickets
        .filter(tk => inQueue(tk) && tk !== current)
        .sort((a, b) => a.issuedAt - b.issuedAt)
        .map(tk => publicTicket(tk, win)),
      current: current ? publicTicket(current, win) : null,
      nextId: nextFor(win),
      normMin: QUEUE_NORM_MIN,
    };
  },

  async call(id, win) {
    await queueGate();
    const tk = ticketById(id);
    if (!tk || !inQueue(tk)) throw new ApiError('TICKET_GONE', 'Талона уже нет в очереди');
    const a = callAction(tk, win);
    if (!a.enabled) throw new ApiError('ACTION_UNAVAILABLE', 'Действие недоступно', { reason: a.reason });
    Object.assign(tk, { status: 'called', window: win, calledAt: Date.now(), recalls: 0 });
    queueEmit();
    return publicTicket(tk, win);
  },

  async recall(id, win) {
    await queueGate();
    const tk = ticketById(id);
    mustAllow(tk, win, 'recall');
    tk.recalls += 1;
    tk.calledAt = Date.now();
    queueEmit();
    return publicTicket(tk, win);
  },

  async noShow(id, win) {
    await queueGate();
    const tk = ticketById(id);
    mustAllow(tk, win, 'noShow');
    Object.assign(tk, { status: 'no_show', result: 'no_show' });
    queueEmit();
    return { ok: true };
  },

  /* «Начать приём» и «Начать приём заново» — один вызов: сервер отмечает,
     что гражданин у окна, и отдаёт талон, который поедет в шапку приёма. */
  async start(id, win) {
    await queueGate();
    const tk = ticketById(id);
    if (!tk) throw new ApiError('TICKET_GONE', 'Талона уже нет в очереди');
    const a = actionsFor(tk, win).find(x => x.id === 'start' || x.id === 'restart');
    if (!a) throw new ApiError('ACTION_UNAVAILABLE', 'Действие недоступно', { reason: { code: 'STATE_CHANGED', params: {} } });
    if (tk.status !== 'serving') Object.assign(tk, { status: 'serving', startedAt: Date.now() });
    queueEmit();
    return publicTicket(tk, win);
  },

  async targets(id, win) {
    await queueGate();
    const tk = ticketById(id);
    if (!tk) throw new ApiError('TICKET_GONE', 'Талона уже нет в очереди');
    return transferTargets(tk, win);
  },

  async transfer(id, win, to) {
    await queueGate();
    const tk = ticketById(id);
    mustAllow(tk, win, 'transfer');
    const target = transferTargets(tk, win).find(x => x.no === Number(to));
    if (!target?.enabled) {
      throw new ApiError('TRANSFER_UNAVAILABLE', 'Перевод в это окно недоступен', { reason: target?.reason });
    }
    Object.assign(tk, {
      status: 'transferred', from: win, window: target.no,
      calledAt: null, recalls: 0, startedAt: null,
    });
    queueEmit();
    return { ok: true, window: target.no };
  },

  async results(id) {
    await queueGate();
    const tk = ticketById(id);
    if (!tk) throw new ApiError('TICKET_GONE', 'Талона уже нет в очереди');
    return resultOptions(tk);
  },

  async finish(id, win, result) {
    await queueGate();
    const tk = ticketById(id);
    if (!tk || tk.status !== 'serving' || tk.window !== win) {
      throw new ApiError('ACTION_UNAVAILABLE', 'Действие недоступно', { reason: { code: 'STATE_CHANGED', params: {} } });
    }
    const option = resultOptions(tk).find(x => x.id === result);
    if (!option?.enabled) throw new ApiError('RESULT_UNAVAILABLE', 'Этот результат недоступен', { reason: option?.reason });
    const prev = shift.snapshot(win);
    Object.assign(tk, { status: 'done', result });
    if (['accepted', 'consultation', 'issued'].includes(result)) {
      const { applications, consultations, issued, avgMin, visits, recent } = prev;
      const minutes = Math.max(1, Math.round((Date.now() - tk.startedAt) / 60000));
      const today = { applications, consultations, issued, min: Math.round((visits * avgMin + minutes) / (visits + 1)) };
      today[{ accepted: 'applications', consultation: 'consultations', issued: 'issued' }[result]]++;
      const no = result === 'issued' ? tk.issued : result === 'accepted' ? option.app : null;
      const rows = no ? [{ no, status: result === 'issued' ? 'issued' : 'filed' }, ...recent.filter(r => r.no !== no)] : recent;
      shifts.set(Number(win), { today, recent: rows.slice(0, 10) });
    }
    queueEmit();
    return { ok: true };
  },

  /* Очередь по зонам для панели руководителя (#/dashboard-center) — из тех
     же талонов, с которыми работает окно оператора, а не из отдельной
     фикстуры (правило 49): вызвал оператор талон — у руководителя в его
     зоне стало на одного меньше. Ждут — талоны «ожидает» и «переведён»;
     вызванный уже идёт к окну и не ждёт. Синхронно: это чтение того же
     состояния сервера, а свои сценарии загрузки и ошибки у панели — в
     демо-группе «Дашборд». */
  zonesNow() {
    const now = Date.now();
    const zones = Object.values(QUEUE_ZONE_BY_LETTER).map(id => {
      const ages = tickets
        .filter(tk => tk.zone === id && (tk.status === 'waiting' || tk.status === 'transferred'))
        .map(tk => now - tk.issuedAt);
      return {
        id,
        waiting: ages.length,
        long: ages.filter(age => age > QUEUE_NORM_MIN * 60_000).length,
        ageSum: ages.reduce((sum, age) => sum + age, 0),
      };
    });
    const waiting = zones.reduce((sum, z) => sum + z.waiting, 0);
    const ageSum = zones.reduce((sum, z) => sum + z.ageSum, 0);
    return {
      zones: zones.map(({ ageSum: zoneSum, ...z }) => ({ ...z, waitMin: z.waiting ? zoneSum / z.waiting / 60_000 : null })),
      waiting,
      // Среднее по центру — взвешенное по людям, а не среднее трёх средних.
      waitMin: waiting ? ageSum / waiting / 60_000 : null,
      normMin: QUEUE_NORM_MIN,
    };
  },

  /* Только для демо-панели (§11.5): событие START играет машину «в лоб»,
     минуя экран, но приём всё равно должен идти по талону — иначе шапка
     приёма показывала бы пустоту, которой в жизни не бывает. Берёт талон
     своего окна, иначе следующего; пустую очередь пополняет терминалом. */
  takeForDemo(win = 1) {
    let tk = currentOf(win) || ticketById(nextFor(win));
    if (!tk) tk = issueTicket(QUEUE_KIOSK[kioskTurn++ % QUEUE_KIOSK.length]);
    Object.assign(tk, {
      status: 'serving', window: win,
      calledAt: tk.calledAt || Date.now(), startedAt: Date.now(),
    });
    queueEmit();
    return publicTicket(tk, win);
  },
};

/* Заявление, принятое в приёме, привязывается к талону окна: по нему сервер
   разрешает результат «Заявление принято». */
function attachApplication(no) {
  const tk = tickets.find(x => x.window === deskWindow && x.status === 'serving');
  if (tk) tk.apps.push(no);
}

/* Сценарии очереди для демо-панели. «Пустая» убирает всех, кто ждёт, но
   талон своего окна оставляет: гражданин у окна никуда не делся. */
sim.queueMode = () => queueMode;
sim.setQueueMode = mode => {
  queueMode = mode === 'loading' || mode === 'error' ? mode : 'normal';
  const mine = currentOf(deskWindow);
  if (mode === 'empty') tickets = tickets.filter(tk => tk === mine || !inQueue(tk));
  // «Обычная» после «Пустой» возвращает очередь фикстуры, не трогая талон окна.
  if (mode === 'normal' && !tickets.some(tk => tk.status === 'waiting')) {
    seedQueue();
    if (mine) tickets = [...tickets.filter(tk => tk.no !== mine.no), mine];
  }
  queueWaiters.splice(0).forEach(resolve => resolve());
  queueEmit('mode');
  emit();
};
sim.resetQueue = () => {
  shifts.clear();
  queueMode = 'normal';
  seedQueue();
  queueWaiters.splice(0).forEach(resolve => resolve());
  queueEmit('mode');
  emit();
};
sim.issueTicket = () => {
  issueTicket(QUEUE_KIOSK[kioskTurn++ % QUEUE_KIOSK.length]);
  queueEmit();
};

/* ============================================================
   Утилиты мока
   ============================================================ */
const rnd = () => Math.random().toString(36).slice(2, 10);

/* Проверка самого ввода, без похода в реестр. Отдаёт нормализованные цифры —
   номер дальше живёт в одном виде, откуда бы его ни набрали. */
function validContact(contact) {
  const d = digits(contact);
  if (d.length !== 9) throw new ApiError('BAD_CONTACT', 'Телефон — 9 цифр после +992');
  return d;
}

const maskPhone = d => `•••• ${d.slice(-4, -2)} ${d.slice(-2)}`;

/* Тот же вид, в каком телефоны лежат в реестре: «+992 90 123 45 67».
   Совпадение формата не косметика — REGISTRY.byPhone сравнивает по цифрам,
   но оператор сверяет глазами, и запись, отформатированная иначе, читалась бы
   как чужая. */
const fmtPhone = v => {
  const d = digits(v);
  return `+992 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7, 9)}`;
};

/* Маска ФИО для откликов «сервера» (§2.3.5). Раньше здесь стояла строка
   'А***в Ф.' — она была правдой ровно для одного гражданина в моке. С
   реестром из нескольких записей константа начала бы врать про имя человека
   у окна, а маска существует именно для того, чтобы про имя не соврать. */
function maskFull(full) {
  const [last = '', first = ''] = String(full || '').split(/\s+/);
  const short = last.length > 2 ? `${last[0]}***${last.slice(-1)}` : last;
  return `${short}${first ? ` ${first[0]}.` : ''}`;
}

/* Значение «бумажного» токена (§4, README «Как читать токены»). data-url —
   отдельный документ, var(--doc-paper) внутри него не разрешится, поэтому
   читаем из :root в момент вызова и подставляем строкой. Фолбэк — именованный
   цвет, а не hex: сырых hex в js/ быть не должно (§11.2, Д-22). */
function docToken(name, fallback) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

/* Страница-плейсхолдер для превью скана: SVG в data-url. Настоящее
   изображение сюда придёт от драйвера сканера.

   Серые прямоугольники — это не пять разных серых, а одна краска (--doc-ink)
   с разной прозрачностью: чем плотнее, тем «жирнее» строка на листе. Раньше
   здесь стояли пять сырых hex, подобранных на глаз, и лист жил своей
   палитрой мимо токенов «бумаги». */
function pagePng(n) {
  const paper = docToken('--doc-paper', 'white');
  const ink = docToken('--doc-ink', 'black');

  const bar = (x, y, w, h, o, r = 2) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" `
    + `fill="${ink}" fill-opacity="${o}"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297">
    <rect width="210" height="297" fill="${paper}"/>
    ${bar(14, 16, 80, 8, 0.16)}
    ${bar(14, 34, 182, 4, 0.1)}
    ${bar(14, 44, 182, 4, 0.1)}
    ${bar(14, 54, 120, 4, 0.1)}
    ${bar(140, 16, 56, 70, 0.08, 3)}
    ${bar(14, 80, 110, 4, 0.1)}
    ${bar(14, 90, 150, 4, 0.1)}
    ${bar(14, 120, 182, 4, 0.1)}
    ${bar(14, 130, 182, 4, 0.1)}
    ${bar(14, 140, 90, 4, 0.1)}
    <text x="105" y="270" text-anchor="middle"
          font-size="9" fill="${ink}" fill-opacity="0.32">СТРАНИЦА ${n}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/* Разворот паспорта для превью S2b. Не тот же плейсхолдер, что у документов
   заявления, и это принципиально: оператор кладёт в сканер РАЗВОРОТ 125×88, а
   не лист А4, и первое, что он должен увидеть на экране, — что снялось именно
   то. Отсюда пропорции, окно фотографии и полоса MRZ внизу: по ним разворот
   узнаётся с расстояния, без подписи.

   Страница 2 — регистрация (прописка): те же токены бумаги, но вместо MRZ
   рамки штампов. Именно с неё берётся адрес, и пустая она означает, что
   адресу в форме взяться неоткуда. */
function passportPng(page = 1) {
  const paper = docToken('--doc-paper', 'white');
  const ink = docToken('--doc-ink', 'black');

  const bar = (x, y, w, h, o, r = 1) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" `
    + `fill="${ink}" fill-opacity="${o}"/>`;

  const box = (x, y, w, h, o) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="none" `
    + `stroke="${ink}" stroke-opacity="${o}" stroke-width="0.6"/>`;

  const mrz = (y, text) =>
    `<text x="8" y="${y}" font-size="4.4" letter-spacing="0.5"`
    + ` fill="${ink}" fill-opacity="0.42">${text}</text>`;

  const body = page === 1
    ? [
        box(10, 12, 34, 44, 0.22),                        // окно фотографии
        bar(16, 50, 22, 2, 0.1),
        bar(52, 12, 40, 3.5, 0.16),                       // ТОҶИКИСТОН
        bar(52, 22, 74, 2.6, 0.1), bar(52, 28, 52, 2.6, 0.1),
        bar(52, 36, 62, 2.6, 0.1), bar(52, 42, 40, 2.6, 0.1),
        bar(52, 50, 70, 2.6, 0.1),
        bar(134, 12, 46, 3.5, 0.14),                      // правая страница
        bar(134, 22, 84, 2.6, 0.1), bar(134, 28, 60, 2.6, 0.1),
        bar(134, 36, 76, 2.6, 0.1), bar(134, 42, 48, 2.6, 0.1),
        box(196, 12, 40, 26, 0.18),                       // герб / голограмма
        mrz(72, 'P&lt;TJKNAZARZODA&lt;&lt;GULNORA&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;'),
        mrz(80, 'B45678901&lt;5TJK9611033F3106194&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;06'),
      ]
    : [
        bar(10, 12, 52, 3.2, 0.16),                       // «Қайди суроға»
        box(10, 22, 108, 30, 0.2), bar(16, 30, 78, 2.4, 0.1), bar(16, 36, 62, 2.4, 0.1),
        box(96, 26, 24, 22, 0.28),                        // штамп
        box(130, 22, 108, 30, 0.2), bar(136, 30, 84, 2.4, 0.1), bar(136, 36, 54, 2.4, 0.1),
        box(216, 26, 24, 22, 0.28),
        bar(10, 62, 90, 2.4, 0.08), bar(130, 62, 72, 2.4, 0.08),
      ];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 88">
    <rect width="250" height="88" rx="3" fill="${paper}"/>
    <line x1="125" y1="4" x2="125" y2="84" stroke="${ink}" stroke-opacity="0.12" stroke-width="0.5"/>
    ${body.join('')}
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/* Минимальный валидный PDF (§11.3 — «фейковый PDF»). Base-14 Helvetica умеет
   только WinAnsi, поэтому заголовок транслитерируем: настоящий PDF со
   встроенным шрифтом соберёт бэкенд, а прототипу нужен файл, который
   открывается и печатается. */
function buildPdf(title, no) {
  const text = `eKhizmat  ·  ${translit(title)}  ·  No ${no}`;
  const stream = `BT /F1 14 Tf 56 780 Td (${text.replace(/[()\\]/g, '\\$&')}) Tj ET`;

  const objs = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]'
      + '/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>',
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>',
    `<</Length ${stream.length}>>\nstream\n${stream}\nendstream`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objs.forEach((o, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });

  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`
    + offsets.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
    + `trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;

  return pdf;
}

const TRANSLIT = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i',
  й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
  у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '',
  э: 'e', ю: 'yu', я: 'ya',
};

function translit(s) {
  return [...s].map(ch => {
    const low = ch.toLowerCase();
    const tr = TRANSLIT[low];
    if (tr === undefined) return ch;
    return ch === low ? tr : tr.charAt(0).toUpperCase() + tr.slice(1);
  }).join('');
}

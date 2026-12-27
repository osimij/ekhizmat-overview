/* ============================================================
   state-runner.js — открывает АРМ сразу в нужном состоянии: /tson/?state=<id>.

   Сценарии лежат в states.js, здесь их руки: нажать, ввести, дождаться.
   Время внутри состояния принадлежит сценарию: задержки мок-сервера
   пропускаются, а на готовом экране часы стоят. Поэтому «Загрузка» не
   догружается, тост не исчезает, а приём не истекает, пока на них смотрят.
   Первый клик по экрану возвращает обычный ход времени.

   Модуль подгружается только при ?state=, в рабочую сборку экранов не входит.
   ============================================================ */
import * as api from './mock/api.js';
import { SERVICE, CATEGORIES, CITIZENS, SCOPE_ORDER, BASE_SCOPES, OPERATORS, TSONS } from './mock/data.js';
import { dispatch, getState } from './store.js';
import { setRole } from './role.js';
import { maskName } from './ui.js';
import { t } from './i18n.js';
import { STATES } from './states.js';

const { sim, queue, shift, consent } = api;
const PATIENCE = 6000;          // сколько ждём элемент, прежде чем признать сценарий сломанным
const SKIPPABLE = 1600;         // задержки мока и анимаций; тосты живут дольше и остаются

/* ---------- время ---------- */
const real = {
  now: Date.now.bind(Date),
  set: window.setTimeout.bind(window),
  clear: window.clearTimeout.bind(window),
  every: window.setInterval.bind(window),
};
let ahead = 0;                  // насколько часы сценария впереди настоящих
let stoppedAt = null;
let hurry = true;
const parked = new Map();       // таймеры, сработавшие при остановленных часах
const pending = new Set();      // короткие таймеры, которых ещё ждёт экран

function ownTime() {
  Date.now = () => stoppedAt ?? real.now() + ahead;
  window.setTimeout = (fn, ms = 0, ...args) => {
    const quick = hurry && ms <= SKIPPABLE;
    const id = real.set(() => {
      pending.delete(id);
      if (stoppedAt === null) fn(...args);
      else parked.set(id, () => fn(...args));
    }, quick ? 0 : ms);
    if (quick) pending.add(id);
    return id;
  };
  window.clearTimeout = id => { pending.delete(id); parked.delete(id); real.clear(id); };
  window.setInterval = (fn, ms, ...args) => real.every(() => { if (stoppedAt === null) fn(...args); }, ms);
}
function freeze() { stoppedAt ??= Date.now(); }
function thaw() {
  if (stoppedAt === null) return;
  ahead = stoppedAt - real.now();
  stoppedAt = null;
  for (const [id, run] of [...parked]) { parked.delete(id); run(); }
}

const pause = ms => new Promise(done => real.set(done, ms));
async function until(check, what) {
  for (const start = real.now(); real.now() - start < PATIENCE; await pause(16)) {
    const value = check();
    if (value) return value;
  }
  throw new Error(`не дождались: ${what}`);
}
/* Экран «устоялся», когда короткие ожидания кончились и новых не появилось. */
async function settle() {
  for (let calm = 0; calm < 3; await pause(16)) {
    calm = pending.size && stoppedAt === null ? 0 : calm + 1;
  }
}

/* ---------- руки оператора ---------- */
const shown = el => el.getClientRects().length > 0 && !el.closest('.is-exiting');
const all = selector => [...document.querySelectorAll(selector)].filter(shown);
const free = el => !el.disabled && el.getAttribute('aria-disabled') !== 'true' && el.getAttribute('aria-busy') !== 'true';
const see = selector => until(() => all(selector)[0], selector);
const words = text => text.replace(/\s+/g, ' ').trim();

async function click(selector, index = 0) {
  (await until(() => { const el = all(selector)[index]; return el && free(el) && el; }, selector)).click();
}
/* Кнопка по ключу словаря: сценарий не зависит от языка. Открытое окно
   важнее экрана под ним, точное имя важнее похожего. */
async function press(key) {
  const name = words(t(key));
  const button = await until(() => {
    const layered = all('#layers button');
    const found = (layered.length ? layered : all('button')).filter(free);
    return found.find(b => words(b.textContent) === name) || found.find(b => b.getAttribute('aria-label') === name)
      || found.find(b => words(b.textContent).startsWith(name));
  }, `кнопка «${name}»`);
  button.click();
}
async function type(selector, value) {
  const input = await see(selector);
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
async function choose(selector, value) {
  const select = await see(selector);
  select.value = value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  await settle();
}
async function code(digits) {
  await see('.otp__cell');
  const cells = all('.otp__cell');
  [...digits].forEach((digit, i) => {
    cells[i].value = digit;
    cells[i].dispatchEvent(new Event('input', { bubbles: true }));
  });
}
/* Остановить часы или включить сбой ровно к вызову метода мок-сервера. */
function before(group, method, act) {
  const original = api[group][method];
  api[group][method] = function (...args) {
    api[group][method] = original;
    act();
    return original.apply(this, args);
  };
}
const fault = (key, on = true) => sim.setFault(key, on);
function hinder(group, method, { freeze: stop, fault: key }) {
  if (stop) before(group, method, freeze);
  if (key) before(group, method, () => fault(key));
}

/* ---------- дорога до экрана ---------- */
const who = maskName(CITIZENS[0].profile.full);
/* Паспорта для поиска: первый есть в реестре, второго нет ни у кого. */
const KNOWN = 'A12345678';
const UNKNOWN = 'A93240902';
/* Обязательные поля, которых реестр не знает. */
const ANSWERS = { 'fam-cert': { purpose: 'bank' } };

async function loginCode() {
  await type('#l-pass', 'demo');
  await click('[data-act="login-next"]');
  await see('.otp');
}
async function idle({ ready = true } = {}) {
  const desk = TSONS[0];
  dispatch('MFA_OK', { operator: { login: OPERATORS[0].login, name: OPERATORS[0].name } });
  dispatch('BIND_OK', { bind: { tson: desk.id, tsonName: desk.name, window: desk.windows[0] } });
  if (!ready) return;
  await see('.s-queue__row:not(.s-queue__row--skel)');
  await settle();
}
async function reception({ ticket = true } = {}) {
  await idle({ ready: false });
  dispatch('START', { ticket: ticket ? queue.takeForDemo(TSONS[0].windows[0]) : null });
  await see('#identify-by-passport');
}
async function call() {
  await click('.s-window [data-action="call"]');
  await see('.s-window [data-action="recall"]');
  await settle();
}
async function recall() {
  await click('.s-window [data-action="recall"]');
  await settle();
}
async function clearZone(zone) {
  const win = TSONS[0].windows[0];
  for (const ticket of (await queue.state(win)).tickets.filter(x => x.zone === zone)) {
    await queue.call(ticket.id, win);
    await queue.recall(ticket.id, win);
    await queue.noShow(ticket.id, win);
  }
}
async function transfer(trouble = {}) {
  await idle();
  await call();
  if (trouble.freeze) freeze();
  if (trouble.fault) fault(trouble.fault);
  await click('.s-window [data-action="transfer"]');
}
async function lookup(kind, value) {
  await click(`#identify-by-${kind}`);
  await type('.s-identify__form [name="lookup"]', value);
  await click('.s-identify__form [type="submit"]');
}
async function found(trouble = {}) {
  await reception();
  hinder('identify', 'qr', trouble);
  await lookup('passport', KNOWN);
  await see('.s-identify__methods');
}
async function smsCode() {
  await found();
  await click('#identify-tab-otp');
  await press('identify.smsSend');
  await see('.otp');
}

/* desk — регистрация с главной, без талона. */
async function enroll({ desk = false } = {}) {
  if (desk) {
    await idle();
    await click('.s-idle__register');
  } else {
    await reception();
    dispatch('NOT_REGISTERED');
  }
  await see('.s-enroll__phone');
}
async function enrollCode(phone = '905550001', { desk = false } = {}) {
  await enroll({ desk });
  await type('.s-enroll__phone [name="phone"]', phone);
  await click('.s-enroll__phone [type="submit"]');
  await see('.otp');
}
async function passport(from) {
  await enrollCode(undefined, from);
  await code('123456');
  await see('.scanner');
}
async function scanPassport(from) {
  await passport(from);
  await press('enroll.scan');
  await see('.s-enroll__stage .scanner[data-state="shot"]');
  await settle();
  await click('.s-enroll__page', 1);
  await press('enroll.scan');
  await until(() => !document.querySelector('.s-enroll__page-state'), 'оба разворота');
  await settle();
}
async function enrollFace({ desk, ...trouble } = {}) {
  await scanPassport({ desk });
  if (trouble.fault) fault(trouble.fault);
  hinder('enroll', 'faceMatch', { freeze: trouble.freeze });
  await press('enroll.next');
  await see('.facescan');
}
async function faceTwice() {
  await enrollFace({ fault: 'face' });
  await press('enroll.faceRetry');
  await see('.s-enroll__manual');
}

async function registered() {
  await enrollFace({ desk: true });
  await press('enroll.submit');
  await click('.s-enroll-confirm .check__input');
  await click('.s-enroll-confirm .btn--primary');
  await see('.ekh-toast');
  await see('.s-idle__main');
  await settle();
}

/* Услуга из талона; service — подменить её, чтобы показать недоступную. */
async function verified(service) {
  await idle({ ready: false });
  const ticket = queue.takeForDemo(TSONS[0].windows[0]);
  if (service) ticket.service = { id: service, name: SERVICE[service].name };
  dispatch('START', { ticket });
  dispatch('VERIFY', { method: 'qr', maskedName: who });
  await see('.s-service');
}
/* Каталог на шаге «Услуга» открывают, только когда услугу меняют. */
async function catalogue({ fault: key } = {}) {
  await session('fam-cert');
  await settle();
  if (key) fault(key);
  dispatch('CHANGE_SERVICE');
  await see('.s-catalog__cats');
}
const search = query => type('.s-catalog .field__wrap--search input', query);
async function emptyCategory() {
  const busy = new Set(Object.values(SERVICE).map(x => x.cat));
  await click('.s-catalog__cat', CATEGORIES.findIndex(c => !busy.has(c.id)));
}
async function guest() {
  await reception();
  dispatch('GUEST');
  await see('.s-service');
}
async function guestForm() {
  await guest();
  await press('catalog.start');
  await see('.s-form__form');
}
async function ask(service) {
  dispatch('ID_SENT', { service, scopes: service ? SERVICE[service].scopes : BASE_SCOPES });
  await see('.s-consent__card');
}
async function awaitConsent() {
  await verified();
  await ask('fam-cert');
  await until(() => sim.pending.consent, 'запрос согласия');
}
function grant(service) {
  dispatch('GRANTED', consent.approve(getState().consent.scopes, service));
}
async function session(service, options) {
  await reception(options);
  dispatch('VERIFY', { method: 'qr', maskedName: who });
  await ask(service);
  grant(service);
}
async function data(tab, trouble = {}) {
  await session();
  if (trouble.freeze) freeze();
  dispatch('GOTO', { step: 'data' });
  if (tab) await click('.s-data .tab', SCOPE_ORDER.indexOf(tab));
}
async function scope({ send = false } = {}) {
  await data('income');
  await press('data.request');
  await see('.s-scope');
  if (!send) return;
  await press('scope.send');
  await until(() => sim.pending.scope, 'запрос доступа');
}

async function form(service, options) {
  await session(service, options);
  await see('.s-form__form');
  await settle();
}
async function again(service) {
  dispatch('CHANGE_SERVICE');
  await ask(service);
  grant(service);
}
async function draft() {
  await form('fam-cert');
  await type('[name="phone"]', '935557788');
  await choose('[name="purpose"]', 'school');
  await press('form.saveDraft');
  await until(() => all('.s-form__saved')[0]?.textContent, 'черновик');
  await again('fam-cert');
  await see('.s-form__form .banner--info');
  await settle();
}
async function docs(service, index = 0) {
  await form(service);
  if (service === 'marriage') {
    dispatch('GOTO', { step: 'docs' });         // паспорт невесты в эту форму вписывают руками
  } else {
    for (const [name, value] of Object.entries(ANSWERS[service] || {})) await choose(`[name="${name}"]`, value);
    await press('form.next');
  }
  await see('.s-docs');
  if (index) await click('.s-docs__item', index);
  await settle();
}
async function scanDoc({ service = 'marriage', index = 1, pages = 1 } = {}) {
  await docs(service, index);
  await press('docs.scan');
  await see('.s-docs__stage .scanner[data-state="shot"]');
  for (let n = 2; n <= pages; n += 1) {
    await click('.thumb--add');
    await until(() => all('.thumb').length === n + 1, `страница ${n}`);
  }
  await settle();
}
async function submit(trouble = {}) {
  await press('desk.review');
  await click('.s-review .check__input');
  if (trouble.freeze) freeze();
  if (trouble.fault) fault(trouble.fault);
  await press('docs.submit');
}
async function result(service, { advance = 0, ...trouble } = {}) {
  await docs(service);
  if (all('.s-docs__stage .scanner[data-state="empty"]').length) {      // доступа к документам услуга не просит — паспорт сканируют
    await press('docs.scan');
    await see('.s-docs__stage .scanner[data-state="shot"]');
    await settle();
  }
  hinder('result', 'pdf', trouble);
  await submit();
  await see('.s-result');
  for (let i = 0; i < advance; i += 1) await click('.s-result .demo-row button');
  await settle();
}
async function priorCase(service) {
  await result(service);
  await again(service);
}
// На итоге приём завершает кнопка внизу экрана, на остальных шагах — в шапке.
async function endVisit() { await click('.topbar__finish:not([hidden]), .s-result__foot .btn--primary'); }
async function finish({ ticket = true, ...trouble } = {}) {
  await form('fam-cert', { ticket });
  if (trouble.freeze) freeze();
  if (trouble.fault) fault(trouble.fault);
  await endVisit();
}
async function extend({ send = false } = {}) {
  await form('fam-cert');
  skip(29 * 60_000 + 5000);
  await see('.ekh-dialog');
  if (!send) return;
  await press('extend.yes');
  await until(() => sim.pending.consent, 'запрос продления');
}
async function dashboard(kind, mode = 'normal') {
  await idle({ ready: false });
  setRole(kind === 'center' ? 'supervisor' : 'leadership');
  open(`#/dashboard-${kind}`);
  await see('.dashboard');
  window.dispatchEvent(new CustomEvent('tson:dash-scenario', { detail: mode }));
  await settle();
}
function skip(ms) { ahead += ms; }
function open(hash) { location.replace(hash); }   // без записи в истории: «назад» на странице состояний не должен её листать

const hands = {
  KNOWN, UNKNOWN,
  see, click, press, type, choose, code, until, settle, freeze, skip, open, fault, sim, shift, dispatch,
  q: selector => all(selector)[0] || null,
  has: selector => all(selector).length > 0,
  loginCode, idle, reception, call, recall, clearZone, transfer, lookup, found, smsCode,
  enroll, enrollCode, passport, scanPassport, enrollFace, faceTwice,
  registered, verified, catalogue, search, emptyCategory, guest, guestForm, consent: awaitConsent, session, data, scope,
  form, draft, docs, scanDoc, submit, result, priorCase, endVisit, finish, extend, dashboard,
};

/* ---------- запуск ---------- */
export async function openState(id, boot, { onTouch = () => {} } = {}) {
  const target = STATES.find(x => x.id === id);
  const root = document.documentElement;
  const report = (status, error = null) => {
    root.dataset.state = status;
    window.frameElement?.dispatchEvent(new CustomEvent('ekh:state', { detail: { id, status, error } }));
  };
  root.dataset.state = 'opening';               // путь к состоянию не показываем (app.css)
  if (target) ownTime();
  // Во фрейме страницы /tson/states/ экран не отбирает у неё клавиатуру.
  const { focus } = HTMLElement.prototype;
  if (window.frameElement) HTMLElement.prototype.focus = () => {};
  await boot();
  if (!target) { report('failed', `нет состояния «${id}»`); return; }
  try {
    await target.run(hands);
    await settle();
    freeze();
    report('ready');
  } catch (error) {
    console.error(`states: «${id}» не открылось —`, error);
    report('failed', error.message);
  }
  hurry = false;
  wakeOnTouch(() => { HTMLElement.prototype.focus = focus; onTouch(); });
}

/* Экран оживает, как только к нему прикоснулись. Демо-панель рядом, но не
   экран: её закрывают и листают, не сдвигая состояние с места. */
function wakeOnTouch(onTouch) {
  const wake = event => {
    const panel = event.target.closest?.('.demo, .ekh-demo-tools');
    if (!event.isTrusted || (panel && !event.target.closest('[data-live]'))) return;
    if (event.type === 'keydown' && /^(Arrow|Escape|Shift|Control|Alt|Meta|`)/.test(event.key)) return;
    removeEventListener('pointerdown', wake, true);
    removeEventListener('keydown', wake, true);
    thaw();
    onTouch();
  };
  addEventListener('pointerdown', wake, true);
  addEventListener('keydown', wake, true);
}

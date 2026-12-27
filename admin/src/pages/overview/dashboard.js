import { useSyncExternalStore } from 'react';
import { toast } from '/design-system/js/toast.js';
import { getLang, getThemeChoice, setLang, setTheme } from '/design-system/js/preferences.js';
import { openDialog } from '/design-system/js/dialog.js';
import { connectSession } from './dashboard-session.js';
import { people, lookup, keyOf, visible, blocked } from './dashboard-data.js';
import { local, icon, button, filters, labels, t, setLanguage, queue, byType, status } from './dashboard-ui.js';
import { card, confirmation, addItem } from './dashboard-cards.js';

const params = new URLSearchParams(location.search);
let role = Object.keys(people).find((k) => params.get('login') === k + '.demo') || 'admin';
const defaults = { type: 'all', agency: 'all', period: 'week', work: 'all' };
let f = Object.fromEntries(
  Object.entries(filters).map(([name, values]) => [
    name,
    values.includes(params.get(name)) ? params.get(name) : defaults[name],
  ]),
);
let db, session, pending, dialog, trigger;
let path = [];

function setQuery(name, value) {
  const url = new URL(location.href);
  if (value === defaults[name]) url.searchParams.delete(name);
  else url.searchParams.set(name, value);
  history.replaceState(history.state, '', url);
}
// One session per tab, shared by the shell, the overview and its dialogs.
const listeners = new Set();
let snapshot;
let failure;
function render() {
  snapshot = { db, role, filters: { ...f }, failure, lang: getLang(), theme: getThemeChoice() };
  listeners.forEach((listener) => listener());
}
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getSnapshot = () => snapshot;
export function useDashboard() {
  return useSyncExternalStore(subscribe, getSnapshot);
}
export function switchRole(next) {
  if (pending) return;
  dialog?.close();
  role = next;
  f = { ...defaults };
  setQuery('login', role + '.demo');
  for (const [key, value] of Object.entries(f)) setQuery(key, value);
  render();
  scrollTo(0, 0);
}
export function updateFilter(name, value) {
  f[name] = value;
  setQuery(name, value);
  render();
}
export function changeLanguage(value) {
  setLang(value);
  setQuery('lang', value);
}
export function changeTheme(choice) {
  setTheme(choice);
  setQuery('theme', choice);
}
export function closeCard() {
  dialog?.close();
}
function restore(el) {
  const root = document.querySelector('#adminDashboard');
  if (!root) return;
  const next = [...root.querySelectorAll('[data-op]')].find(
    (b) => b.dataset.op === el.dataset.op && b.dataset.key === el.dataset.key,
  );
  (next || root.querySelector('h1'))?.focus({ preventScroll: true });
}
function show(screen, replace = false) {
  if (!dialog) {
    trigger = document.activeElement;
    dialog = openDialog({
      title: '',
      wide: true,
      closeLabel: t('Закрыть', 'Пӯшидан'),
      onClose() {
        path = [];
        dialog = null;
        if (!trigger.isConnected) restore(trigger);
      },
    });
    dialog.element.classList.add('dash-dialog');
    dialog.element.addEventListener('click', dashboardClick);
    dialog.element.addEventListener('submit', (e) => {
      e.preventDefault();
      e.target.querySelector('[data-op=save],.btn-pri')?.click();
    });
    dialog.element.addEventListener('input', (e) => {
      if (e.target.name === 'reason')
        dialog.element.querySelector('[data-op=confirm]').disabled = !e.target.value.trim();
    });
  }
  if (replace) path.pop();
  path.push(screen);
  paint();
}
function paint() {
  const { op, key, message, confirm } = path.at(-1);
  const x = labels(),
    el = dialog.element;
  const data = confirm ? confirmation(db, role, confirm, key) : card(db, role, f, op, key);
  const [title, content] = data || [x.denied, ''];
  el.querySelector('h2').innerHTML = title;
  el.querySelector('.ekh-dialog__body').innerHTML =
    `<div class="dash-content">${message ? `<p role="status">${message}</p>` : ''}${content}
    ${path.length > 1 && !confirm ? button('back', icon('chev-l') + x.back) : ''}</div>`;
  el.scrollTop = 0;
  (el.querySelector('textarea[name=reason]') || el).focus({ preventScroll: true });
  if (confirm === 'return') el.querySelector('[data-op=confirm]').disabled = true;
}
function error(message, field) {
  const el = dialog.element;
  const target = el.querySelector('.dash-error');
  if (target) target.textContent = message;
  else
    el.querySelector('.dash-content').insertAdjacentHTML(
      'afterbegin',
      `<p role="alert" class="dash-error">${message}</p>`,
    );
  if (field) {
    field.setAttribute('aria-invalid', 'true');
    (field.closest('.ekh-select') || field).insertAdjacentHTML(
      'afterend',
      `<span class="dash-error" id="dashFieldError">${message}</span>`,
    );
    field.setAttribute('aria-describedby', 'dashFieldError');
    field.focus();
    if (target) target.textContent = '';
  }
}
function change(command) {
  if (pending) return;
  pending = { ...command, role };
  session.send(pending);
}
function receive(data) {
  db = data.db;
  render();
  const current = path.at(-1);
  if (!data.result) {
    if (current?.op === 'notice') paint();
    if (current?.op === 'version') {
      const v = lookup(db, current.key);
      if (
        !visible(v, role) ||
        current.revision !== v.history.length ||
        v.status !== current.state ||
        blocked(db, v) !== current.block
      ) {
        openVersion(
          current.key,
          true,
          t(
            'Состояние изменилось. Показаны актуальные данные.',
            'Ҳолат тағйир ёфт. Маълумоти ҷорӣ нишон дода шудааст.',
          ),
        );
      }
    }
    return;
  }
  const cmd = pending;
  pending = null;
  if (!dialog || !cmd) return;
  const { error: issue, key } = data.result;
  const x = labels();
  if (issue === 'stale' && cmd.action === 'recover') {
    show({ op: 'service', key: cmd.key, message: t('Состояние уже изменилось.', 'Ҳолат аллакай тағйир ёфт.') }, true);
    return;
  }
  if (issue === 'stale') {
    openVersion(cmd.key, true, t('Версия уже обработана.', 'Версия аллакай баррасӣ шуд.'));
    return;
  }
  if (issue) {
    const field = dialog.element.querySelector(
      issue === 'occupied' ? '[name=login]' : issue === 'binding' ? '[name=bpmn]' : '[name=role]',
    );
    error(issue === 'occupied' ? t('Логин уже занят', 'Логин аллакай истифода мешавад') : x[issue], field);
    return;
  }
  if (cmd.action === 'read') {
    const n = db.notifications.find((n) => n.id === cmd.key && n.role === role);
    if (!n) return;
    if (role === 'admin') show({ op: n.event === 'conflict' ? 'identity' : 'service', key: n.key });
    else openVersion(n.key);
  } else if (cmd.action === 'account') {
    show({ op: 'identity', key, message: status('ok', t('Учётная запись создана', 'Ҳисоб сохта шуд')) }, true);
  } else if (cmd.action === 'recover') {
    show({ op: 'service', key: cmd.key, message: status('ok', x.recover) }, true);
  } else if (cmd.action === 'delete') {
    dialog.close();
    toast(t('Черновик удалён', 'Сиёҳнавис нест шуд'), { kind: 'success', closeLabel: t('Закрыть', 'Пӯшидан') });
  } else {
    const next = role === 'approver' && queue(db, role).find((v) => byType(v, f));
    const link = next ? button('next', t('Следующая версия', 'Версияи навбатӣ'), keyOf(next)) : '';
    if (current?.confirm) path.pop();
    openVersion(key, true, status('ok', x[cmd.action]) + link);
  }
}
function openVersion(key, replace = false, message = '') {
  const v = lookup(db, key);
  show(
    { op: 'version', key, revision: v?.history.length, state: v?.status, block: v && blocked(db, v), message },
    replace,
  );
}
function readFields() {
  const form = dialog.element.querySelector('form');
  form.querySelectorAll('[aria-invalid]').forEach((el) => {
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-describedby');
  });
  form.querySelector('#dashFieldError')?.remove();
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  for (const [name, value] of data)
    if (!value.trim()) {
      error(
        t('Заполните поле', 'Майдонро пур кунед'),
        [...form.elements].find((el) => el.name === name && !el.value.trim()),
      );
      return;
    }
  const fields = Object.fromEntries([...data].map(([name, value]) => [name, value.trim()]));
  if (fields.item) {
    fields.items = data.getAll('item').map((value) => value.trim());
    delete fields.item;
  }
  // Retain both translations of untouched fields when saving from one locale.
  const original = lookup(db, path.at(-1).key);
  if (original) {
    const preserve = (value, previous) => (value === local(previous) ? previous : value);
    fields.name = preserve(fields.name, original.name);
    if (fields.items) fields.items = fields.items.map((value, i) => preserve(value, original.items[i]));
    if (fields.description) fields.description = preserve(fields.description, original.description);
  }
  return fields;
}
export function dashboardClick(e) {
  const target = e.target.closest('[data-op]');
  if (!target || pending) return;
  const { op, key } = target.dataset;
  const current = path.at(-1);
  if (op === 'retry') {
    connect();
    return;
  }
  if (op === 'tab' || op === 'work') {
    const filter = op === 'tab' ? 'type' : 'work';
    updateFilter(filter, filter === 'work' && f.work === key ? 'all' : key);
  } else if (op === 'back') {
    path.pop();
    paint();
  } else if (op === 'version' || op === 'next') openVersion(key, op === 'next');
  else if (op === 'add') addItem(dialog.element.querySelector('.dash-items'), key);
  else if (op === 'zoom') {
    const flow = dialog.element.querySelector('.dash-flow');
    flow.style.zoom = Math.max(0.75, Math.min(1.75, (Number(flow.style.zoom) || 1) + (key === 'in' ? 0.25 : -0.25)));
  } else if (op === 'read') change({ action: op, key: Number(key) });
  else if (op === 'recover') change({ action: op, key });
  else if (['account', 'save', 'submit', 'create'].includes(op)) {
    const fields = readFields();
    if (fields) change({ action: op, fields, key: current.key, revision: current.revision, type: key });
  } else if (['return', 'delete', 'publish', 'retire', 'revise'].includes(op)) {
    show({ ...current, message: '', confirm: op });
  } else if (op === 'confirm' || op === 'approve') {
    const reason = dialog.element.querySelector('[name=reason]')?.value;
    change({ action: op === 'approve' ? op : key, key: current.key, revision: current.revision, reason });
  } else show({ op, key });
}
window.addEventListener('ekh:preferences', () => {
  setLanguage(getLang());
  render();
});
function failed() {
  failure =
    pending?.action === 'publish'
      ? t('Результат публикации неизвестен. Обновите данные.', 'Натиҷаи нашр маълум нест. Маълумотро нав кунед.')
      : t('Не удалось загрузить данные', 'Боркунии маълумот имконнопазир аст');
  session?.close();
  session = pending = db = null;
  dialog?.close();
  render();
}
function connect() {
  failure = null;
  render();
  session = connectSession(receive, failed);
}
window.addEventListener('pagehide', () => session?.close());
window.addEventListener('pageshow', (e) => {
  if (e.persisted) connect();
});
connect();

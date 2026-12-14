import { agencies, people, types, isReturned, accessible } from './dashboard-data.js';
import { getLang } from '/design-system/js/preferences.js';

let language = getLang() === 'tg' ? 'tg' : 'ru';
export function setLanguage(lang) {
  language = lang === 'tg' ? 'tg' : 'ru';
}
export const t = (ru, tg) => (language === 'ru' ? ru : tg);
export const local = (value) => (typeof value === 'string' ? value : value?.[language] || value?.ru || value?.tg || '');
export const esc = (value) =>
  String(value ?? '').replace(
    /[&<>'"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[c],
  );
export const text = (value) => esc(local(value));
export const icon = (name) => `<svg aria-hidden="true"><use href="/design-system/assets/icons.svg#i-${name}"/></svg>`;
export const button = (op, label, key = '', style = 'btn btn--quiet btn-sm') =>
  `<button type="button" class="${style}" data-op="${op}" data-key="${esc(key)}">${label}</button>`;
export const small = (value) => `<small>${value}</small>`;
export const labels = () => ({
  admin: t('Администратор', 'Маъмур'),
  editor: t('Редактор', 'Муҳаррир'),
  approver: t('Согласующий', 'Мувофиқакунанда'),
  publisher: t('Публикатор', 'Ношир'),
  all: t('Все', 'Ҳама'),
  JUS: local(agencies.JUS),
  MIA: local(agencies.MIA),
  TAX: local(agencies.TAX),
  LND: local(agencies.LND),
  service: t('Услуга', 'Хизмат'),
  form: t('Форма', 'Шакл'),
  bpmn: t('Процесс BPMN', 'Раванди BPMN'),
  services: t('Услуги', 'Хизматҳо'),
  forms: t('Формы', 'Шаклҳо'),
  bpmns: t('Процессы BPMN', 'Равандҳои BPMN'),
  planned: t('По реестру', 'Дар феҳрист'),
  total: t('Всего заведено', 'Ҳамагӣ ворид шуд'),
  published: t('Опубликовано', 'Нашршуда'),
  ok: t('Работают', 'Кор мекунанд'),
  limited: t('Работают с ограничениями', 'Бо маҳдудият кор мекунанд'),
  down: t('Недоступны', 'Дастнорас'),
  unknown: t('Нет данных о работе', 'Маълумоти кор нест'),
  registry: t('Реестр услуг', 'Феҳристи хизматҳо'),
  accounts: t('Учётные записи', 'Ҳисобҳои корбарон'),
  agency: t('Ведомство', 'Идора'),
  type: t('Тип объекта', 'Навъи объект'),
  draft: t('Черновик', 'Сиёҳнавис'),
  review: t('На согласовании', 'Дар мувофиқасозӣ'),
  approved: t('Согласована', 'Мувофиқа шуд'),
  archived: t('В архиве', 'Дар бойгонӣ'),
  retired: t('Выведена из эксплуатации', 'Аз истифода бароварда шуд'),
  changed: t('Версия изменилась после согласования', 'Версия пас аз мувофиқа тағйир ёфт'),
  returned: t('На доработке', 'Барои такмил'),
  blocked: t('Выпуск заблокирован', 'Нашр манъ аст'),
  ready: t('Готовы к публикации', 'Омодаи нашр'),
  open: t('В работе', 'Дар кор'),
  late: t('Просрочено', 'Муҳлат гузашт'),
  submitted: t('Подано', 'Пешниҳод шуд'),
  completed: t('Выдан результат', 'Натиҷа дода шуд'),
  rejected: t('Отклонено', 'Рад шуд'),
  validation: t('Проверка документов', 'Санҷиши ҳуҷҷатҳо'),
  processing: t('Рассмотрение заявления', 'Баррасии дархост'),
  day: t('Сегодня', 'Имрӯз'),
  week: t('7 дней', '7 рӯз'),
  month: t('30 дней', '30 рӯз'),
  checked: t('Последняя проверка', 'Санҷиши охирин'),
  since: t('Начало сбоя', 'Оғози мушкилот'),
  affected: t('Затронуто заявлений', 'Дархостҳои зарардида'),
  time: t('Обновлено', 'Навсозӣ'),
  notice: t('Уведомления', 'Огоҳиҳо'),
  help: t('Как это работает', 'Чӣ тавр кор мекунад'),
  good: t('Проверки пройдены', 'Санҷишҳо гузаштанд'),
  binding: t('Нужна опубликованная версия процесса BPMN', 'Версияи нашршудаи раванди BPMN лозим аст'),
  create: t('Создан черновик', 'Сиёҳнавис сохта шуд'),
  save: t('Сохранено', 'Сабт шуд'),
  submit: t('Отправлено на согласование', 'Барои мувофиқа фиристода шуд'),
  repeat: t('Повторная подача', 'Пешниҳоди такрорӣ'),
  return: t('Возвращено на доработку', 'Барои такмил баргардонда шуд'),
  approve: t('Согласовано', 'Мувофиқа шуд'),
  publish: t('Опубликовано', 'Нашр шуд'),
  retire: t('Выведена из эксплуатации', 'Аз истифода бароварда шуд'),
  revise: t('Новая редакция', 'Таҳрири нав'),
  incident: t('Сбой', 'Носозӣ'),
  recover: t('Работа восстановлена', 'Кор барқарор шуд'),
  conflict: t('Несовместимые полномочия', 'Ваколатҳои номувофиқ'),
  staff: t('Табельный номер', 'Рақами корманд'),
  author: t('Автор', 'Муаллиф'),
  role: t('Роль', 'Нақш'),
  scope: t('Область доступа', 'Доираи дастрасӣ'),
  login: t('Логин', 'Логин'),
  view: t('Посмотреть', 'Дидан'),
  edit: t('Продолжить', 'Идома'),
  fix: t('Исправить', 'Ислоҳ'),
  back: t('Назад', 'Бозгашт'),
  noData: t('Ничего не найдено', 'Чизе ёфт нашуд'),
  denied: t('Доступ ограничен', 'Дастрасӣ маҳдуд аст'),
  editorHome: t('Моя работа', 'Кори ман'),
  approverHome: t('Ожидают согласования', 'Интизори мувофиқа'),
  publisherHome: t('К публикации', 'Барои нашр'),
  adminHome: t('Состояние каталога', 'Вазъи феҳрист'),
  mine: t('Мои черновики', 'Сиёҳнависҳои ман'),
  versions: t('Подготовка версий', 'Омодасозии версияҳо'),
  preparing: t('Всего в подготовке', 'Ҳамагӣ дар омодасозӣ'),
  newService: t('Создать услугу', 'Сохтани хизмат'),
  newForm: t('Создать форму', 'Сохтани шакл'),
  newProcess: t('Добавить процесс BPMN', 'Иловаи раванди BPMN'),
});
export const filters = {
  agency: ['all', ...Object.keys(agencies)],
  type: ['all', ...types],
  period: ['day', 'week', 'month'],
  work: ['all', 'returned', 'mine', 'review'],
};
export const empty = (title = labels().noData, detail = t('Измените фильтр.', 'Филтрро иваз кунед.')) =>
  `<div class="dashboard-empty"><svg class="ekh-ill" aria-hidden="true"><use href="/design-system/assets/illustrations.svg#ill-account-my-applications"/></svg><b>${title}</b>${small(detail)}</div>`;
const glyphs = {
  ok: 'check',
  limited: 'clock',
  down: 'x',
  unknown: 'info',
  published: 'check',
  draft: 'edit',
  review: 'clock',
  approved: 'check',
  blocked: 'x',
  returned: 'edit',
  retired: 'pause',
};
export const status = (state, label) =>
  `<span class="dash-state" data-tone="${state}">${icon(glyphs[state] || 'info')}${label || labels()[state]}</span>`;
export const copy = (title, meta) => `<span class="dash-copy"><strong>${title}</strong>${small(meta)}</span>`;
export const row = (op, key, content) => button(op, content + icon('chev-r'), key, 'dash-row');
export const list = (rows) => `<div class="dash-list">${rows.join('')}</div>`;
export const titleOf = (v) => `${text(v.name)} · v${v.n}`;
export const by = (v) => people[v.author] || t('Редактор ведомства', 'Муҳаррири идора');
export const inAgency = (item, f) => f.agency === 'all' || item.agency === f.agency;
export const byType = (v, f) => f.type === 'all' || v.type === f.type;
export const healthKeys = ['total', 'published', 'ok', 'limited', 'down', 'unknown'];
export const preparationStages = ['draft', 'review', 'approved'];
export function versionsAtStage(db, f, key) {
  return db.versions.filter(
    (v) => inAgency(v, f) && byType(v, f) &&
      (key === 'preparing' ? preparationStages.includes(v.status) : v.status === key),
  );
}
export const matches = (s, key) =>
  key === 'planned' ? s.planned : key === 'total' ? s.latest : key === 'published' ? s.active : s.health === key;
export const scopeName = (agency) => (agency === 'all' ? t('Все ведомства', 'Ҳамаи идораҳо') : text(agencies[agency]));
export const current = (v) => (v.status === 'draft' && isReturned(v) ? 'returned' : v.status);
const reviewOrder = (items) =>
  items
    .filter((v) => v.status === 'review')
    .sort((a, b) => (a.submittedOrder || 0) - (b.submittedOrder || 0) || a.at.localeCompare(b.at));
export function queue(db, role) {
  const items = accessible(db, role);
  if (role === 'approver') return reviewOrder(items);
  if (role === 'publisher') return items.filter((v) => v.status === 'approved');
  return items
    .filter((v) => v.author === role && preparationStages.includes(v.status))
    .sort(
      (a, b) =>
        Number(isReturned(b)) - Number(isReturned(a)) ||
        preparationStages.indexOf(a.status) - preparationStages.indexOf(b.status) ||
        b.at.localeCompare(a.at),
    );
}
export function applications(db, f, key) {
  const days = { day: 1, week: 7, month: 30 }[f.period];
  return db.applications.filter(
    (a) =>
      inAgency(a, f) &&
      (key === 'submitted'
        ? a.submitted < days
        : key === 'open'
          ? a.status === 'open'
          : key === 'late'
            ? a.late > 0
            : a.status === key && a.finished < days),
  );
}

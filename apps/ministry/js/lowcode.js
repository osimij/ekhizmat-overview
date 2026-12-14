const STORAGE_KEY = 'ekh.demo.lowcode.v2';
const PRIMARY_SERVICE_ID = 'ngo-registration';

const MAIN_AUDIT = [
  {
    type: 'created',
    at: '12.08.2026 · 10:18',
    title: { ru: 'Услуга создана', tg: 'Хизмат сохта шуд' },
    text: { ru: 'Фаррух Ниёзов создал черновик услуги', tg: 'Фаррух Ниёзов сиёҳнависи хизматро сохт' },
  },
  {
    type: 'edited',
    at: '12.08.2026 · 16:05',
    title: { ru: 'Настроены поля и маршрут', tg: 'Майдонҳо ва масир танзим шуданд' },
    text: { ru: 'Добавлены 6 полей, сроки и уведомления', tg: '6 майдон, муҳлат ва огоҳиҳо илова шуданд' },
  },
  {
    type: 'submitted',
    at: '13.08.2026 · 09:42',
    title: { ru: 'Отправлено на рассмотрение', tg: 'Ба баррасӣ фиристода шуд' },
    text: { ru: 'Версия 1.0 передана Service Approver', tg: 'Версияи 1.0 ба Service Approver супурда шуд' },
  },
];

const DEFAULT_STATE = {
  role: 'reviewer',
  serviceVersion: '1.0',
  audience: ['person', 'guest'],
  status: 'in_review',
  comments: [],
  changedSections: ['Описание', 'Поля заявления', 'Маршрут', 'Уведомления'],
  serviceName: { ru: 'Регистрация некоммерческой организации', tg: 'Бақайдгирии ташкилоти ғайритиҷоратӣ' },
  agencyName: { ru: 'Министерство юстиции', tg: 'Вазорати адлия' },
  formFields: [
    { id: 'org-name', label: { ru: 'Название организации', tg: 'Номи ташкилот' }, type: 'text', required: true },
    {
      id: 'legal-form',
      label: { ru: 'Организационно-правовая форма', tg: 'Шакли ташкилию ҳуқуқӣ' },
      type: 'select',
      required: true,
    },
    { id: 'contact', label: { ru: 'Контактное лицо', tg: 'Шахси тамос' }, type: 'text', required: true },
    { id: 'phone', label: { ru: 'Номер телефона', tg: 'Рақами телефон' }, type: 'text', required: true },
    { id: 'charter', label: { ru: 'Устав организации', tg: 'Оинномаи ташкилот' }, type: 'file', required: true },
    { id: 'address', label: { ru: 'Юридический адрес', tg: 'Суроғаи ҳуқуқӣ' }, type: 'text', required: false },
  ],
  review: null,
  publishedAt: null,
  audit: MAIN_AUDIT,
  queueStates: {},
};

const INITIAL_QUEUE_STATES = {
  'land-extract': {
    status: 'resubmitted',
    version: '1.2',
    review: null,
    publishedAt: null,
    comments: [
      {
        id: 'land-c1',
        author: 'reviewer',
        body: {
          ru: 'Укажите источник данных и срок актуальности выписки.',
          tg: 'Манбаи маълумот ва муҳлати эътибори иқтибосро нишон диҳед.',
        },
        anchor: { ru: 'Результат услуги', tg: 'Натиҷаи хизмат' },
        at: '12.08 · 11:16',
      },
      {
        id: 'land-c2',
        author: 'agency-author',
        body: {
          ru: 'Источник и срок добавлены в описание результата.',
          tg: 'Манбаъ ва муҳлат ба тавсифи натиҷа илова шуданд.',
        },
        anchor: { ru: 'Результат услуги', tg: 'Натиҷаи хизмат' },
        at: '13.08 · 08:54',
        reply: true,
      },
    ],
    audit: [
      {
        type: 'created',
        at: '08.08.2026 · 09:12',
        title: { ru: 'Услуга создана', tg: 'Хизмат сохта шуд' },
        text: { ru: 'Мехринисо Саидова создала черновик', tg: 'Меҳринисо Саидова сиёҳнависро сохт' },
      },
      {
        type: 'submitted',
        at: '11.08.2026 · 15:30',
        title: { ru: 'Версия 1.1 отправлена на проверку', tg: 'Версияи 1.1 ба санҷиш фиристода шуд' },
        text: { ru: 'Все обязательные поля заполнены', tg: 'Ҳамаи майдонҳои ҳатмӣ пур шуданд' },
      },
      {
        type: 'changes',
        at: '12.08.2026 · 11:16',
        title: { ru: 'Запрошена доработка', tg: 'Такмил дархост шуд' },
        text: { ru: 'Комментарий к результату услуги', tg: 'Шарҳ ба натиҷаи хизмат' },
      },
      {
        type: 'resubmitted',
        at: '13.08.2026 · 08:55',
        title: { ru: 'Версия 1.2 отправлена повторно', tg: 'Версияи 1.2 такроран фиристода шуд' },
        text: { ru: 'Автор внёс исправления', tg: 'Муаллиф ислоҳот ворид кард' },
      },
    ],
  },
  'construction-permit': {
    status: 'approved',
    version: '2.1',
    publishedAt: null,
    review: { by: 'Зарина Хакимова', at: '13.08.2026 · 10:05' },
    comments: [
      {
        id: 'permit-c1',
        author: 'reviewer',
        body: { ru: 'Исправлена формулировка основания для отказа.', tg: 'Ибораи асос барои рад ислоҳ шуд.' },
        anchor: { ru: 'Условия отказа', tg: 'Шартҳои рад' },
        at: '12.08 · 14:08',
      },
    ],
    audit: [
      {
        type: 'created',
        at: '03.08.2026 · 13:40',
        title: { ru: 'Услуга создана', tg: 'Хизмат сохта шуд' },
        text: {
          ru: 'Далер Шарипов создал новую версию действующей услуги',
          tg: 'Далер Шарипов версияи нави хизмати амалкунандаро сохт',
        },
      },
      {
        type: 'submitted',
        at: '11.08.2026 · 09:20',
        title: { ru: 'Версия 2.0 отправлена на проверку', tg: 'Версияи 2.0 ба санҷиш фиристода шуд' },
        text: { ru: 'Изменены маршрут и перечень документов', tg: 'Масир ва рӯйхати ҳуҷҷатҳо тағйир ёфт' },
      },
      {
        type: 'changes',
        at: '12.08.2026 · 14:08',
        title: { ru: 'Запрошена доработка', tg: 'Такмил дархост шуд' },
        text: { ru: 'Уточнить условия отказа', tg: 'Шартҳои радро дақиқ кардан' },
      },
      {
        type: 'resubmitted',
        at: '13.08.2026 · 09:18',
        title: { ru: 'Версия 2.1 отправлена повторно', tg: 'Версияи 2.1 такроран фиристода шуд' },
        text: { ru: 'Замечание исправлено автором', tg: 'Эзоҳ аз ҷониби муаллиф ислоҳ шуд' },
      },
      {
        type: 'approved',
        at: '13.08.2026 · 10:05',
        title: { ru: 'Услуга подтверждена', tg: 'Хизмат тасдиқ шуд' },
        text: { ru: 'Service Approver: Зарина Хакимова', tg: 'Service Approver: Зарина Ҳакимова' },
      },
    ],
  },
  'family-certificate': {
    status: 'published',
    version: '3.0',
    publishedAt: '12.08.2026 · 17:30',
    review: { by: 'Зарина Хакимова', at: '12.08.2026 · 16:52' },
    comments: [],
    audit: [
      {
        type: 'created',
        at: '05.08.2026 · 10:10',
        title: { ru: 'Версия 3.0 создана', tg: 'Версияи 3.0 сохта шуд' },
        text: { ru: 'Нилуфар Каримова обновила описание и форму', tg: 'Нилуфар Каримова тавсиф ва шаклро нав кард' },
      },
      {
        type: 'submitted',
        at: '11.08.2026 · 13:44',
        title: { ru: 'Отправлено на проверку', tg: 'Ба санҷиш фиристода шуд' },
        text: { ru: 'Версия 3.0', tg: 'Версияи 3.0' },
      },
      {
        type: 'approved',
        at: '12.08.2026 · 16:52',
        title: { ru: 'Услуга подтверждена', tg: 'Хизмат тасдиқ шуд' },
        text: { ru: 'Проверка завершена без замечаний', tg: 'Санҷиш бе эзоҳ анҷом ёфт' },
      },
      {
        type: 'published',
        at: '12.08.2026 · 17:30',
        title: { ru: 'Услуга опубликована', tg: 'Хизмат нашр шуд' },
        text: { ru: 'Service Publisher: Комрон Алиев', tg: 'Service Publisher: Комрон Алиев' },
      },
    ],
  },
};

const TRANSITIONS = {
  draft: { SAVE_STAGE: 'stage', SEND_REVIEW: 'in_review' },
  stage: { SAVE_STAGE: 'stage', SEND_REVIEW: 'in_review' },
  in_review: { REQUEST_CHANGES: 'changes_requested', APPROVE: 'approved' },
  changes_requested: { SAVE_STAGE: 'changes_requested', RESUBMIT: 'resubmitted' },
  resubmitted: { REQUEST_CHANGES: 'changes_requested', APPROVE: 'approved' },
  approved: { PUBLISH: 'published' },
  published: {},
};

let state = load();
const listeners = new Set();
/* the URL's ?lang= only reflects how the page was first opened — once the switcher
   fires bp:langchange, that's the live language, even if the URL never changes */
let langOverride = null;
document.addEventListener('bp:langchange', (event) => {
  langOverride = (event.detail && event.detail.lang) || langOverride;
});
const lang = () => {
  if (langOverride) return langOverride;
  try {
    return new URLSearchParams(location.search).get('lang') || localStorage.getItem('ekh.preferences.lang') || 'tg';
  } catch (e) {
    return 'tg';
  }
};
function clone(value) {
  return JSON.parse(JSON.stringify(value));
}
function load() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      ...DEFAULT_STATE,
      ...stored,
      audience: Array.isArray(stored.audience) ? stored.audience : [...DEFAULT_STATE.audience],
      audit: Array.isArray(stored.audit) ? stored.audit : clone(MAIN_AUDIT),
      queueStates: { ...clone(INITIAL_QUEUE_STATES), ...(stored.queueStates || {}) },
    };
  } catch (e) {
    return {
      ...DEFAULT_STATE,
      audience: [...DEFAULT_STATE.audience],
      audit: clone(MAIN_AUDIT),
      queueStates: clone(INITIAL_QUEUE_STATES),
    };
  }
}
function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {}
}
function notify() {
  listeners.forEach((fn) => fn(state));
  window.dispatchEvent(new CustomEvent('ekh:lowcode', { detail: state }));
}
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY) {
    state = load();
    notify();
  }
});

export function getLowCodeState() {
  return state;
}
export function subscribeLowCode(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function workflowFor(id) {
  if (id === PRIMARY_SERVICE_ID)
    return {
      status: state.status,
      version: String(state.serviceVersion),
      comments: state.comments || [],
      review: state.review,
      publishedAt: state.publishedAt,
      audit: state.audit || [],
    };
  return state.queueStates[id] || clone(INITIAL_QUEUE_STATES[id]);
}
function commitWorkflow(id, workflow) {
  if (id === PRIMARY_SERVICE_ID) {
    state = {
      ...state,
      status: workflow.status,
      serviceVersion: workflow.version,
      comments: workflow.comments || [],
      review: workflow.review || null,
      publishedAt: workflow.publishedAt || null,
      audit: workflow.audit || [],
    };
  } else {
    state = { ...state, queueStates: { ...state.queueStates, [id]: workflow } };
  }
  persist();
  notify();
}
function timeNow() {
  return new Intl.DateTimeFormat(lang() === 'ru' ? 'ru-RU' : 'tg-TJ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(new Date())
    .replace(',', ' ·');
}
function eventCopy(type) {
  const ru = {
    changes: ['Возвращено на доработку', 'Service Approver оставил замечания'],
    approved: ['Услуга подтверждена', 'Версия передана Service Publisher'],
    published: ['Услуга опубликована', 'Версия доступна гражданам'],
    resubmitted: ['Отправлено повторно', 'Автор внёс исправления'],
  };
  const tg = {
    changes: ['Барои такмил баргардонида шуд', 'Service Approver эзоҳ гузошт'],
    approved: ['Хизмат тасдиқ шуд', 'Версия ба Service Publisher супурда шуд'],
    published: ['Хизмат нашр шуд', 'Версия ба шаҳрвандон дастрас аст'],
    resubmitted: ['Такроран фиристода шуд', 'Муаллиф ислоҳот ворид кард'],
  };
  const pair = (lang() === 'ru' ? ru : tg)[type] || [type, ''];
  return { title: pair[0], text: pair[1] };
}

export function dispatchLowCode(event, payload = {}) {
  /* Ведомство создаёт форму с нуля: общий процесс должен встать в черновик, а
     не в демо-состояние «на рассмотрении», иначе только что созданная форма
     открывается уже запертой для правки. */
  if (event === 'NEW_DRAFT') {
    state = {
      ...DEFAULT_STATE,
      status: 'draft',
      serviceVersion: '1.0',
      serviceName: { ru: '', tg: '' },
      formFields: [],
      audience: ['person'],
      comments: [],
      review: null,
      publishedAt: null,
      audit: [],
      queueStates: clone(INITIAL_QUEUE_STATES),
    };
    persist();
    notify();
    return state;
  }
  if (event === 'RESET') {
    state = {
      ...DEFAULT_STATE,
      audience: [...DEFAULT_STATE.audience],
      comments: [],
      audit: clone(MAIN_AUDIT),
      queueStates: clone(INITIAL_QUEUE_STATES),
    };
    persist();
    notify();
    return state;
  }
  if (event === 'SET_ROLE') {
    state = { ...state, role: payload.role };
    persist();
    notify();
    return state;
  }
  if (event === 'UPDATE_SERVICE') {
    state = {
      ...state,
      formConfig: payload.formConfig ? clone(payload.formConfig) : state.formConfig,
      serviceName: { ...(state.serviceName || DEFAULT_STATE.serviceName), ...(payload.serviceName || {}) },
      formFields: Array.isArray(payload.formFields) ? payload.formFields : state.formFields || DEFAULT_STATE.formFields,
    };
    persist();
    notify();
    return state;
  }
  if (event === 'SET_AUDIENCE') {
    const audience = state.audience.includes(payload.value)
      ? state.audience.filter((value) => value !== payload.value)
      : [...state.audience, payload.value];
    if (audience.length) state = { ...state, audience };
    persist();
    notify();
    return state;
  }

  const serviceId = payload.serviceId || PRIMARY_SERVICE_ID;
  const workflow = {
    ...workflowFor(serviceId),
    comments: [...(workflowFor(serviceId).comments || [])],
    audit: [...(workflowFor(serviceId).audit || [])],
  };
  if (event === 'ADD_COMMENT') {
    const body = String(payload.body || '').trim();
    if (!body) return state;
    workflow.comments.push({
      id: `c-${Date.now()}`,
      author: state.role,
      body,
      anchor: payload.anchor || (lang() === 'ru' ? 'Общее' : 'Умумӣ'),
      at: timeNow(),
      reply: state.role === 'agency-author',
    });
    commitWorkflow(serviceId, workflow);
    return state;
  }
  if (event === 'REPLY') {
    const body = String(payload.body || '').trim();
    if (!body) return state;
    workflow.comments.push({
      id: `c-${Date.now()}`,
      author: 'agency-author',
      body,
      anchor: payload.anchor || (lang() === 'ru' ? 'Общее' : 'Умумӣ'),
      at: timeNow(),
      reply: true,
    });
  }
  const next = TRANSITIONS[workflow.status]?.[event];
  if (next) {
    if (event === 'SEND_REVIEW' || event === 'RESUBMIT') state.submissionId = crypto.randomUUID();
    workflow.status = next;
    const type =
      event === 'REQUEST_CHANGES'
        ? 'changes'
        : event === 'APPROVE'
          ? 'approved'
          : event === 'PUBLISH'
            ? 'published'
            : event === 'RESUBMIT'
              ? 'resubmitted'
              : '';
    if (type) {
      const copy = eventCopy(type);
      workflow.audit.push({ type, at: timeNow(), title: copy.title, text: copy.text });
    }
    if (event === 'RESUBMIT') workflow.version = (Number(workflow.version) + 0.1).toFixed(1);
    if (event === 'APPROVE') workflow.review = { by: payload.actor || 'Зарина Хакимова', at: timeNow() };
    if (event === 'PUBLISH') workflow.publishedAt = timeNow();
  }
  commitWorkflow(serviceId, workflow);
  return state;
}

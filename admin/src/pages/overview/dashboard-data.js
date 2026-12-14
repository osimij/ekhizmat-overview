// Demonstration records. Route outcomes and acceptance are supplied facts, never
// inferred from application volume or a successful publication.
const pair = (ru, tg) => ({ ru, tg });
export const agencies = {
  JUS: pair('Министерство юстиции', 'Вазорати адлия'),
  MIA: pair('МВД', 'ВКД'),
  TAX: pair('Налоговый комитет', 'Кумитаи андоз'),
  LND: pair('Земельный комитет', 'Кумитаи замин'),
};
export const people = {
  admin: 'Аброр Каримов',
  editor: 'Нилуфар Каримова',
  approver: 'Фаррух Ниёзов',
  publisher: 'Комрон Алиев',
};
const names = {
  JUS: [
    'Регистрация рождения|Бақайдгирии таваллуд',
    'Справка о составе семьи|Маълумотномаи ҳайати оила',
    'Регистрация брака|Бақайдгирии никоҳ',
    'Повторное свидетельство о рождении|Шаҳодатномаи такрории таваллуд',
    'Перемена имени|Иваз кардани ном',
    'Справка о семейном положении|Маълумотномаи вазъи оилавӣ',
    'Регистрация некоммерческой организации|Бақайдгирии ташкилоти ғайритиҷоратӣ',
    'Выписка из архива ЗАГС|Иқтибос аз бойгонии САҲШ',
    'Регистрация усыновления|Бақайдгирии фарзандхонӣ',
    'Регистрация доверенности|Бақайдгирии ваколатнома',
    'Выписка из реестра нотариусов|Иқтибос аз феҳристи нотариусҳо',
  ],
  MIA: [
    'Замена ID-карты|Иваз кардани ID-корт',
    'Справка о судимости|Маълумотномаи доғи судӣ',
    'Регистрация по месту жительства|Бақайдгирӣ дар ҷойи истиқомат',
    'Замена водительских прав|Иваз кардани шаҳодатномаи ронандагӣ',
    'Проверка штрафов|Санҷиши ҷаримаҳо',
    'Регистрация автомобиля|Бақайдгирии автомобил',
    'Выдача загранпаспорта|Додани шиносномаи хориҷӣ',
    'Временная регистрация|Бақайдгирии муваққатӣ',
    'Снятие с учёта|Аз қайд баровардан',
    'Замена техпаспорта|Иваз кардани шиносномаи техникӣ',
  ],
  TAX: [
    'Справка об отсутствии задолженности|Маълумотномаи набудани қарз',
    'Регистрация ИП|Сабти соҳибкори инфиродӣ',
    'Справка о доходах|Маълумотномаи даромад',
    'Налоговая декларация|Эъломияи андоз',
    'Сверка платежей|Муқоисаи пардохтҳо',
    'Получение ИНН|Гирифтани РМА',
    'Возврат переплаты|Баргардонидани маблағи изофӣ',
    'Оформление патента|Гирифтани патент',
    'Выписка из реестра ИП|Иқтибос аз феҳристи соҳибкорон',
    'Прекращение деятельности ИП|Қатъи фаъолияти соҳибкор',
  ],
  LND: [
    'Выписка из земельного реестра|Иқтибос аз феҳристи замин',
    'Кадастровый план|Нақшаи кадастрӣ',
    'Регистрация участка|Бақайдгирии қитъа',
    'Уточнение границ участка|Муайян кардани ҳудуди қитъа',
    'Справка о площади участка|Маълумотномаи масоҳати қитъа',
    'Присвоение адреса|Додани суроға',
    'Регистрация аренды|Бақайдгирии иҷора',
    'Раздел участка|Тақсими қитъа',
    'Объединение участков|Муттаҳид кардани қитъаҳо',
    'Согласование межевого плана|Мувофиқаи нақшаи марзҳо',
  ],
};
const incidents = {
  'JUS-01': {
    health: 'down',
    step: pair('Веб и ЦОН · подача заявления', 'Веб ва МХА · сабти дархост'),
    reason: pair('Нет ответа от реестра ЗАГС', 'Феҳристи САҲШ ҷавоб намедиҳад'),
    since: '09:12',
    affected: 14,
  },
  'MIA-01': {
    health: 'limited',
    step: pair('Веб · проверка документа', 'Веб · санҷиши ҳуҷҷат'),
    reason: pair('Недоступна проверка паспорта', 'Санҷиши шиноснома дастнорас аст'),
    since: '09:46',
    affected: 5,
  },
  'TAX-01': {
    health: 'limited',
    step: pair('ЦОН · выдача результата', 'МХА · додани натиҷа'),
    reason: pair('Уточняется', 'Муайян мешавад'),
    since: '10:05',
    affected: 2,
  },
  'LND-01': {
    health: 'unknown',
    step: pair('Веб · получение выписки', 'Веб · гирифтани иқтибос'),
    reason: pair('Срок действия проверки истёк', 'Муҳлати санҷиш гузашт'),
    checked: '13.12 · 09:30',
  },
};
const stamp = '14.12.2026 · 10:30';
export const types = ['service', 'form', 'bpmn'];
export const keyOf = (v) => v.id + ':' + v.n;
export const visible = (v, role) =>
  v &&
  (role === 'admin' ||
    (v.agency === 'JUS' && (role !== 'editor' || v.author === 'editor' || v.status === 'published')));
export const live = (db, id) => db.versions.find((v) => v.id === id && v.status === 'published');
export const lookup = (db, key) => db.versions.find((v) => keyOf(v) === key);
export const accessible = (db, role) => db.versions.filter((v) => visible(v, role));
export const blocked = (db, v) =>
  v.type === 'service' &&
  ['form', 'bpmn'].some((type) => {
    const component = lookup(db, v[type]);
    return !component || component.type !== type || !['published', 'archived'].includes(component.status);
  });
export const isReturned = (v) => v.status === 'draft' && Boolean(v.reason);
export function catalog(db) {
  return db.services.map((s) => {
    const active = live(db, s.id);
    const latest = db.versions.findLast((v) => v.id === s.id);
    return {
      ...s,
      name: (active || latest)?.name || s.name,
      active,
      latest,
      health: active ? s.check?.health || 'unknown' : null,
    };
  });
}
function version(id, type, name, status = 'draft', n = 1, time = '09:00') {
  const agency = id.split('-')[0];
  const at = '14.12 · ' + time;
  const v = { id, type, name, status, n, agency, at, author: agency === 'JUS' ? 'editor' : 'other', history: [] };
  if (type === 'service') {
    v.form = agency + '-B:1';
    v.bpmn = agency + '-P:1';
    v.description = pair(
      'Заявитель подаёт заявление с документом, удостоверяющим личность. Результат приходит в личный кабинет.',
      'Аризадиҳанда бо ҳуҷҷати шахсият дархост медиҳад. Натиҷа ба ҳуҷраи шахсӣ меояд.',
    );
  } else if (type === 'form') {
    v.items = [
      pair('Фамилия и имя', 'Насаб ва ном'),
      pair('Дата рождения', 'Санаи таваллуд'),
      pair('Место рождения', 'Ҷойи таваллуд'),
    ];
  } else {
    v.items = [
      pair('Приём заявления', 'Қабули дархост'),
      pair('Проверка документов', 'Санҷиши ҳуҷҷатҳо'),
      pair('Выдача результата', 'Додани натиҷа'),
    ];
  }
  if (status === 'review' || status === 'approved')
    v.history.push({ event: 'submit', by: 'editor', at: status === 'review' ? at : '13.12 · 16:10' });
  if (status === 'approved') v.history.push({ event: 'approve', by: 'approver', at });
  if (status === 'published') v.history.push({ event: 'publish', by: 'publisher', at: '10.12 · 11:25' });
  return v;
}

export function seed() {
  const db = {
    sequence: 0,
    versions: [],
    services: [],
    accounts: [],
    notifications: [],
    applications: [],
    updated: stamp,
  };
  for (const role of Object.keys(people)) {
    db.accounts.push({
      staff: String(1001 + db.accounts.length),
      name: people[role],
      role,
      login: role + '.demo',
      agency: role === 'admin' ? 'all' : 'JUS',
    });
  }
  for (const [agency, list] of Object.entries(names)) {
    const form = pair('Заявление на регистрацию', 'Ариза барои бақайдгирӣ');
    const process = pair('Обработка заявления', 'Коркарди дархост');
    db.versions.push(
      version(agency + '-B', 'form', form, 'published'),
      version(agency + '-P', 'bpmn', process, 'published'),
    );
    list.forEach((entry, i) => {
      const id = agency + '-' + String(i + 1).padStart(2, '0');
      const name = pair(...entry.split('|'));
      const s = { id, agency, name, planned: true, accepted: i < 5 };
      db.services.push(s);
      if (i === list.length - 1 && agency !== 'JUS') return;
      const status = i < 6 ? 'published' : id === 'JUS-07' ? 'review' : id === 'JUS-08' ? 'approved' : 'draft';
      const v = version(id, 'service', name, status, 1, '09:50');
      if (id === 'JUS-08') v.bpmn = 'JUS-R:1';
      if (i < 6) s.check = { checked: '14.12 · 10:28', health: 'ok', ...incidents[id] };
      db.versions.push(v);
    });
    // Register events and current queues have independent time bases.
    for (let i = 0; i < 92; i++) {
      const status = ['completed', 'completed', 'completed', 'rejected', 'open'][i % 5];
      db.applications.push({
        id: agency + '-' + (3201 + i),
        agency,
        status,
        submitted: i % 32,
        finished: status === 'open' ? null : Math.max(0, (i % 32) - 2),
        late: status === 'open' && i === 4 ? 6 : 0,
        stage: i % 2 ? 'validation' : 'processing',
      });
    }
  }
  const revision = (id, status, time) => {
    const prev = live(db, id);
    const v = version(id, prev.type, prev.name, status, 2, time);
    db.versions.push(v);
    return v;
  };
  const draft = revision('JUS-01', 'draft', '10:02');
  draft.description = pair(
    'Родитель подаёт заявление с медицинской справкой. Свидетельство поступает в личный кабинет.',
    'Волид бо маълумотномаи тиббӣ дархост медиҳад. Шаҳодатнома ба ҳуҷраи шахсӣ меояд.',
  );
  db.versions.push(
    version('JUS-A', 'form', pair('Сведения о ребёнке', 'Маълумот дар бораи кӯдак'), 'review', 1, '08:10'),
  );
  revision('JUS-B', 'review', '08:25').items.push(pair('Адрес регистрации', 'Суроғаи бақайдгирӣ'));
  db.versions.push(
    version('JUS-C', 'form', pair('Запрос справки о семье', 'Дархости маълумотномаи оила'), 'review', 1, '08:40'),
  );
  revision('JUS-P', 'review', '09:05').items[1] = pair('Сверка с реестром ЗАГС', 'Муқоиса бо феҳристи САҲШ');
  db.versions.push(
    version('JUS-R', 'bpmn', pair('Выдача архивной выписки', 'Додани иқтибоси бойгонӣ'), 'review', 1, '09:25'),
    version('JUS-D', 'form', pair('Данные представителя', 'Маълумоти намоянда'), 'approved', 1, '09:31'),
    version('JUS-S', 'bpmn', pair('Проверка доверенности', 'Санҷиши ваколатнома'), 'approved', 1, '09:42'),
    version('JUS-E', 'form', pair('Согласие родителей', 'Розигии волидон')),
  );
  // A historical delivery from a previous assignment has no readable payload.
  db.notifications.push({ id: 1, role: 'approver', event: 'submit', key: 'MIA-01:1', at: '10.12 · 09:00', read: true });
  for (const s of db.services.filter((s) => s.check?.since))
    notify(db, 'admin', 'incident', s.id, s.check.since, s.check.step);
  for (const v of db.versions) {
    if (v.status === 'review') notify(db, 'approver', 'submit', keyOf(v), v.at);
    if (v.status === 'approved') notify(db, 'publisher', blocked(db, v) ? 'blocked' : 'approve', keyOf(v), v.at);
  }
  return db;
}
function notify(db, role, event, key, at, reason) {
  db.notifications.unshift({ id: db.notifications.length + 1, role, event, key, at, reason, read: false });
}

// Only these transitions are allowed. A stale dialog has to match the same
// version AND revision, including after a return and resubmission.
export function actions(db, v, role) {
  if (!visible(v, role)) return [];
  if (role === 'approver' && v.status === 'review') return ['return', 'approve'];
  if (role === 'publisher') {
    if (v.status === 'approved' && !blocked(db, v)) return ['publish'];
    if (v.status === 'published' && v.type === 'service') return ['retire'];
  }
  if (role === 'editor') {
    if (v.status === 'draft')
      return v.disposable && !v.history.some((h) => h.event === 'submit')
        ? ['delete', 'save', 'submit']
        : ['save', 'submit'];
    if (['approved', 'published'].includes(v.status) && !db.versions.some((o) => o.id === v.id && o.n > v.n))
      return ['revise'];
  }
  return [];
}
export function apply(db, command) {
  const { role, action, key, fields, revision } = command;
  const now = new Date();
  const at = now
    .toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    .replace(',', ' ·');
  if (action === 'read') {
    const note = db.notifications.find((n) => n.role === role && n.id === key);
    if (note) note.read = true;
    return {};
  }
  if (action === 'account' && role === 'admin') {
    const login = fields.login.toLowerCase();
    if (db.accounts.some((a) => a.login === login)) return { error: 'occupied' };
    const existing = db.accounts.find((a) => a.staff === fields.staff && a.role !== fields.role);
    if (existing) {
      notify(db, 'admin', 'conflict', existing.login, at);
      return { error: 'conflict' };
    }
    db.accounts.push({ ...fields, login });
    return { key: login };
  }
  if (action === 'recover' && role === 'admin') {
    const s = db.services.find((s) => s.id === key);
    if (!s?.check?.since || !live(db, key)) return { error: 'stale' };
    s.check = { health: 'ok', checked: at };
    db.updated = at;
    notify(db, 'admin', 'recover', key, at);
    return {};
  }
  let v = lookup(db, key);
  if (action === 'create' && role === 'editor' && types.includes(command.type)) {
    const id = 'JUS-' + crypto.randomUUID().slice(0, 8).toUpperCase();
    v = version(id, command.type, fields.name);
    v.disposable = true;
    if (v.type === 'service') db.services.push({ id, name: v.name, agency: v.agency });
    db.versions.push(v);
  } else if (!v || revision !== v.history.length || !actions(db, v, role).includes(action)) {
    return { error: 'stale' };
  }
  const previousBlocks = db.versions.filter((o) => o.status === 'approved' && blocked(db, o));
  if (action === 'delete') {
    db.updated = at;
    db.versions = db.versions.filter((o) => o !== v);
    db.services = db.services.filter((s) => s.id !== v.id);
    return {};
  }
  if (action === 'revise') {
    if (v.status === 'approved') {
      v.status = 'changed';
      v.history.push({ event: 'changed', by: role, at });
    }
    v = { ...v, n: v.n + 1, history: [], reason: null, status: 'draft', author: role, disposable: false };
    db.versions.push(v);
  }
  if (['create', 'save', 'submit'].includes(action)) {
    if (v.type === 'service' && action === 'submit' && blocked(db, { ...v, ...fields })) return { error: 'binding' };
    v.name = fields.name;
    if (v.type === 'service') {
      v.description = fields.description;
      v.form = fields.form;
      v.bpmn = fields.bpmn;
    } else v.items = fields.items;
  }
  const repeat = v.history.some((h) => h.event === 'submit');
  if (action === 'submit') {
    v.submittedOrder = ++db.sequence;
    v.status = 'review';
    v.reason = null;
    notify(db, 'approver', repeat ? 'repeat' : 'submit', key, at);
  }
  if (action === 'return') {
    if (!command.reason?.trim()) return { error: 'reason' };
    v.status = 'draft';
    v.reason = command.reason.trim();
    notify(db, 'editor', 'return', key, at, v.reason);
  }
  if (action === 'approve') {
    v.status = 'approved';
    notify(db, 'editor', 'approve', key, at);
    notify(db, 'publisher', blocked(db, v) ? 'blocked' : 'approve', key, at);
  }
  if (action === 'publish') {
    const previous = live(db, v.id);
    if (previous) previous.status = 'archived';
    v.status = 'published';
    if (v.type === 'service') db.services.find((s) => s.id === v.id).check = null;
    notify(db, 'editor', 'publish', key, at);
    for (const o of previousBlocks) if (!blocked(db, o)) notify(db, 'publisher', 'ready', keyOf(o), at);
  }
  if (action === 'retire') v.status = 'retired';
  v.at = at;
  v.history.push({ event: action, by: role, at, reason: command.reason });
  db.updated = at;
  return { key: keyOf(v) };
}

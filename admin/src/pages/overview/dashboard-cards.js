import {
  actions,
  agencies,
  people,
  visible,
  lookup,
  keyOf,
  live,
  blocked,
  catalog,
  accessible,
} from './dashboard-data.js';
import {
  labels,
  t,
  text,
  esc,
  small,
  button,
  icon,
  row,
  list,
  copy,
  status,
  titleOf,
  by,
  scopeName,
  applications,
  versionsAtStage,
  inAgency,
  matches,
  empty,
} from './dashboard-ui.js';

const primary = 'btn btn-pri';
const danger = 'btn btn-danger';
const actionBar = (...actions) => `<div class="dash-actions">${actions.join('')}</div>`;
const fact = (label, value) => `<div class="dash-fact"><span>${label}</span><strong>${value}</strong></div>`;
const block = (title, body) => `<section class="dash-block"><h3>${title}</h3>${body}</section>`;
const options = (name, title, choices, value) =>
  `<label>${title}<span class="ekh-select"><select name="${name}" required>${choices.map(([key, label]) => `<option value="${esc(key)}" ${key === value ? 'selected' : ''}>${label}</option>`).join('')}</select>${icon('chev-d')}</span></label>`;
const field = (name, title, value = '', extra = '') =>
  `<label>${title}<input class="input" name="${name}" value="${text(value)}" maxlength="120" required ${extra}></label>`;
const form = (content) =>
  `<form autocomplete="off" class="dash-edit">${content}<p role="alert" class="dash-error"></p></form>`;
const eventLine = (h) => copy(labels()[h.event] + (h.reason ? ' · ' + esc(h.reason) : ''), people[h.by] + ' · ' + h.at);
const itemTitle = (type) => (type === 'form' ? t('Поле', 'Майдон') : t('Шаг', 'Қадам'));
const viewLink = (v) => button('version', labels()[v.type] + ' · ' + titleOf(v), keyOf(v), 'dash-link');

function adminCard(db, f, op, key) {
  const x = labels(),
    services = catalog(db);
  if (op === 'accounts') {
    const create = button('newAccount', icon('user-add') + t('Создать учётную запись', 'Сохтани ҳисоб'), '', primary);
    return [
      x.accounts,
      create +
        list(
          db.accounts.map((a) =>
            row(
              'identity',
              a.login,
              copy(
                esc(a.name) + ' · ' + esc(a.login),
                [x[a.role], scopeName(a.agency), t('Активна', 'Фаъол')].join(' · '),
              ),
            ),
          ),
        ),
    ];
  }
  if (op === 'identity') {
    const a = db.accounts.find((a) => a.login === key);
    return (
      a && [
        esc(a.name),
        fact(x.login, esc(a.login)) +
          fact(x.staff, esc(a.staff)) +
          fact(x.role, x[a.role]) +
          fact(x.scope, scopeName(a.agency)) +
          status('ok', t('Активна', 'Фаъол')),
      ]
    );
  }
  if (op === 'newAccount') {
    const title = t('Создать учётную запись', 'Сохтани ҳисоб');
    return [
      title,
      form(
        field('name', t('Имя и фамилия', 'Ном ва насаб')) +
          field('staff', x.staff, '', 'pattern="[0-9]{4,10}" placeholder="1005" inputmode="numeric"') +
          field('login', x.login, '', 'pattern="[A-Za-z0-9._]{3,40}"') +
          small(t('3–40 латинских букв, цифр, точек или подчёркиваний.', '3–40 ҳарфи лотинӣ, рақам, нуқта ё зерхат.')) +
          options(
            'role',
            x.role,
            Object.keys(people).map((k) => [k, x[k]]),
            'editor',
          ) +
          options(
            'agency',
            x.scope,
            ['all', ...Object.keys(agencies)].map((k) => [k, scopeName(k)]),
            'JUS',
          ) +
          button('account', title, '', primary),
      ),
    ];
  }
  if (op === 'catalog') {
    const [metric, agency = f.agency] = key.split('.');
    const rows = services.filter((s) => inAgency(s, { agency }) && matches(s, metric));
    return [
      (metric === 'total' ? x.registry : x[metric]) + ' · ' + rows.length,
      small(scopeName(agency)) +
        (rows.length
          ? list(
              rows.map((s) =>
                row(
                  'service',
                  s.id,
                  copy(
                    text(s.name),
                    [x[s.agency], s.id, s.health ? x[s.health] : x[s.latest?.status || 'planned']].join(' · '),
                  ),
                ),
              ),
            )
          : empty()),
    ];
  }
  if (op === 'service') {
    const s = services.find((s) => s.id === key);
    if (!s) return;
    const c = s.check;
    let body = small(s.id + ' · ' + x[s.agency]);
    if (s.active) {
      body += status(s.health);
      if (c?.step)
        body += fact(t('Канал и шаг', 'Канал ва қадам'), text(c.step)) + fact(t('Причина', 'Сабаб'), text(c.reason));
      if (c?.since) body += fact(x.since, c.since);
      if (c?.affected != null) body += fact(x.affected, c.affected);
      body += fact(x.checked, c?.checked || t('Проверки ещё не было', 'Ҳанӯз санҷида нашудааст'));
      if (c?.since)
        body += button('recover', icon('refresh') + t('Смоделировать восстановление', 'Намоиши барқароршавӣ'), key);
    }
    const versions = db.versions.filter((v) => v.id === key);
    body += versions.length
      ? list(versions.map((v) => row('version', keyOf(v), copy(titleOf(v), x[v.status]))))
      : small(t('Услуга ещё не заведена', 'Хизмат ҳанӯз ворид нашудааст'));
    return [text(s.name), body];
  }
  if (op === 'stage') {
    const items = versionsAtStage(db, f, key);
    const versionRow = (v) => {
      const meta = [x[v.type], x[v.agency]];
      if (key === 'preparing') meta.push(x[v.status]);
      return row('version', keyOf(v), copy(titleOf(v), meta.join(' · ')));
    };
    return [
      x[key] + ' · ' + items.length,
      items.length ? list(items.map(versionRow)) : empty(),
    ];
  }
  if (op === 'apps') {
    const items = applications(db, f, key);
    return [
      x[key] + ' · ' + items.length,
      items.length
        ? list(
            items.map((a) =>
              copy(
                '№ ' + a.id + ' · ' + x[a.agency],
                (a.status === 'open' ? x[a.stage] : x[a.status]) +
                  (a.late ? ' · ' + x.late + ' ' + a.late + t(' ч', ' соат') : ''),
              ),
            ),
          )
        : empty(),
    ];
  }
}

function editFields(db, v) {
  const x = labels();
  let html = field('name', t('Название', 'Ном'), v.name);
  if (v.type === 'service') {
    html += `<label>${t('Условия и маршрут', 'Шартҳо ва масир')}<textarea name="description" class="input" required maxlength="1200">${text(v.description)}</textarea></label>`;
    for (const type of ['form', 'bpmn']) {
      const choices = accessible(db, 'editor').filter(
        (o) => o.type === type && (o.status === 'published' || keyOf(o) === v[type]),
      );
      html += options(
        type,
        x[type],
        choices.map((o) => [keyOf(o), titleOf(o) + ' · ' + x[o.status]]),
        v[type],
      );
    }
  } else {
    html += `<div class="dash-items">${v.items.map((item, i) => field('item', itemTitle(v.type) + ' ' + (i + 1), item)).join('')}</div>`;
    html += button('add', icon('plus') + itemTitle(v.type), v.type);
  }
  return html;
}
export function addItem(container, type) {
  container.insertAdjacentHTML('beforeend', field('item', itemTitle(type) + ' ' + (container.children.length + 1)));
  container.lastElementChild.querySelector('input').focus();
}
function preview(db, v, role) {
  const x = labels();
  if (v.type === 'service') {
    return block(
      t('Условия и маршрут', 'Шартҳо ва масир'),
      `<p>${text(v.description)}</p>` +
        ['form', 'bpmn']
          .map((type) => lookup(db, v[type]))
          .filter((o) => visible(o, role))
          .map(viewLink)
          .join(''),
    );
  }
  if (v.type === 'form') {
    return block(
      t('Предпросмотр формы', 'Пешнамоиши шакл'),
      v.items.map((label) => `<label>${text(label)}<input class="input" disabled></label>`).join(''),
    );
  }
  const teams = [t('Оператор', 'Оператор'), t('Специалист', 'Мутахассис'), t('Реестр', 'Феҳрист')];
  const tasks = v.items.map(
    (item, i) =>
      `<details><summary>${i + 1}. ${text(item)}</summary>${small(t('Исполнитель', 'Иҷрокунанда') + ' · ' + teams[Math.min(i, 2)])}</details>`,
  );
  return block(
    t('Схема BPMN', 'Нақшаи BPMN'),
    actionBar(
      button('zoom', '− ' + t('Уменьшить', 'Хурд кардан'), 'out'),
      button('zoom', '+ ' + t('Увеличить', 'Калон кардан'), 'in'),
    ) + `<div class="dash-flow">${tasks.join(icon('chev-d'))}</div>`,
  );
}
function changes(db, v) {
  const prev = db.versions.find((o) => o.id === v.id && o.n === v.n - 1);
  if (!prev) return small(t('Первая версия', 'Версияи аввал'));
  const changes = [];
  const compare = (key, a, b) => {
    if (a !== b) changes.push(fact(key, (a || '—') + ' → ' + b));
  };
  compare(t('Название', 'Ном'), text(prev.name), text(v.name));
  if (v.type === 'service') {
    compare(t('Условия', 'Шартҳо'), text(prev.description), text(v.description));
    for (const type of ['form', 'bpmn'])
      compare(labels()[type], titleOf(lookup(db, prev[type])), titleOf(lookup(db, v[type])));
  } else v.items.forEach((item, i) => compare(itemTitle(v.type) + ' ' + (i + 1), text(prev.items[i]), text(item)));
  return block(
    t('Изменения с версии', 'Тағйирот аз версияи') + ' v' + prev.n,
    changes.join('') || small(t('Содержание не менялось', 'Мундариҷа тағйир наёфт')),
  );
}
function versionCard(db, role, key) {
  const v = lookup(db, key),
    x = labels();
  if (!visible(v, role)) return;
  const allowed = actions(db, v, role);
  const active = live(db, v.id);
  const stop = blocked(db, v);
  const context = [x[v.type], v.id, x[v.agency], by(v), v.at];
  const signature = v.status === 'approved' ? v.history.findLast((h) => h.event === 'approve') : null;
  if (signature) context.push(x.approve + ' · ' + people[signature.by]);
  let html =
    small(context.join(' · ')) +
    actionBar(
      status(v.status),
      v.reason ? status('returned') : '',
      stop ? status('blocked') : '',
      active && active.n !== v.n ? small(t('Действует', 'Амал мекунад') + ' v' + active.n) : '',
    );
  if (v.status === 'changed') html += viewLink(db.versions.findLast((o) => o.id === v.id));
  if (v.reason)
    html += block(
      t('Что нужно исправить', 'Чиро ислоҳ кардан лозим аст'),
      eventLine(v.history.findLast((h) => h.event === 'return')),
    );

  const check =
    v.type === 'form'
      ? t('Поля формы', 'Майдонҳои шакл')
      : v.type === 'bpmn'
        ? t('Связность шагов', 'Пайвасти қадамҳо')
        : t('Привязки, маршрут и тестовый сценарий', 'Пайвандҳо, масир ва санҷиши озмоишӣ');
  html += stop ? status('blocked', x.binding + ' · ' + by(v)) : status('ok', check + ' · ' + x.good);
  if (allowed.includes('save')) {
    html += form(
      editFields(db, v) +
        actionBar(
          button('save', t('Сохранить', 'Сабт кардан')),
          button('submit', t('Отправить на согласование', 'Барои мувофиқа фиристодан'), '', primary),
        ),
    );
  } else {
    html += changes(db, v);
  }
  if (v.type !== 'service' || !allowed.includes('save')) html += preview(db, v, role);
  if (v.type !== 'service') {
    const related = accessible(db, role).filter((o) => o.type === 'service' && o[v.type] === key);
    if (related.length) html += block(t('Связанные услуги', 'Хизматҳои пайваст'), related.map(viewLink).join(''));
  }
  if (v.history.length) html += block(t('История', 'Таърих'), v.history.slice().reverse().map(eventLine).join(''));
  const commands = {
    approve: t('Согласовать', 'Мувофиқа кардан'),
    return: t('Вернуть на доработку', 'Барои такмил баргардондан'),
    retire: t('Вывести из эксплуатации', 'Аз истифода баровардан'),
    publish: t('Опубликовать', 'Нашр кардан'),
    revise: t('Создать новую редакцию', 'Сохтани таҳрири нав'),
    delete: t('Удалить', 'Нест кардан'),
  };
  const buttons = allowed
    .filter((a) => commands[a])
    .map((a) => button(a, commands[a], key, ['approve', 'publish'].includes(a) ? primary : undefined));
  if (buttons.length) html += actionBar(...buttons);
  return [titleOf(v), html];
}

export function confirmation(db, role, op, key) {
  const v = lookup(db, key);
  if (!actions(db, v, role).includes(op)) return;
  const service = v.type === 'service';
  const [label, hint] = {
    return: [t('Вернуть на доработку', 'Барои такмил баргардондан'), ''],
    delete: [
      t('Удалить', 'Нест кардан'),
      t('Черновик будет удалён без возможности восстановления.', 'Сиёҳнавис бе имкони барқарорсозӣ нест мешавад.'),
    ],
    revise: [
      t('Создать черновик', 'Сохтани сиёҳнавис'),
      v.status === 'approved'
        ? t(
            'Разрешение на выпуск утратит силу. Новую версию нужно согласовать заново.',
            'Иҷозати нашр бекор мешавад. Версияи навро аз нав мувофиқа кунед.',
          )
        : t('Действующая версия останется доступна.', 'Версияи амалкунанда дастрас мемонад.'),
    ],
    retire: [
      t('Вывести из эксплуатации', 'Аз истифода баровардан'),
      t(
        'Новые подачи закроются. Ранее поданные заявления продолжат обрабатываться по своей версии.',
        'Қабули дархостҳои нав баста мешавад. Дархостҳои қаблӣ бо версияи худ коркард мешаванд.',
      ),
    ],
    publish: [
      t('Опубликовать', 'Нашр кардан'),
      service
        ? t(
            `Версия v${v.n} станет действующей для всех новых заявлений. Ранее поданные заявления сохранят свою версию.`,
            `Версияи v${v.n} барои ҳамаи дархостҳои нав амал мекунад. Дархостҳои пешина версияи худро нигоҳ медоранд.`,
          )
        : t(
            'Версия станет доступна для привязки. Действующие услуги сохранят прежние версии компонентов.',
            'Версия барои пайваст дастрас мешавад. Хизматҳои амалкунанда версияҳои қаблиро нигоҳ медоранд.',
          ),
    ],
  }[op];
  const question = t('Что нужно исправить?', 'Чиро ислоҳ кардан лозим аст?');
  return [
    label + ' · ' + titleOf(v) + '?',
    form(
      (op === 'return'
        ? `<label>${question}<textarea name="reason" required maxlength="800" class="input"></textarea></label>`
        : `<p>${hint}</p>`) +
        actionBar(
          button('back', t('Отмена', 'Бекор кардан')),
          button('confirm', label, op, ['delete', 'retire'].includes(op) ? danger : primary),
        ),
    ),
  ];
}
export function card(db, role, f, op, key) {
  const x = labels();
  if (op === 'version') return versionCard(db, role, key);
  if (op === 'new' && role === 'editor') {
    const title = { service: x.newService, form: x.newForm, bpmn: x.newProcess }[key];
    return [
      title,
      form(
        editFields(db, { type: key, items: ['', ''] }) +
          button('create', t('Сохранить черновик', 'Сабти сиёҳнавис'), key, primary),
      ),
    ];
  }
  if (op === 'notice') {
    const notes = db.notifications.filter((n) => n.role === role);
    const rows = notes.map((n) => {
      const v = lookup(db, n.key);
      const s = db.services.find((s) => s.id === n.key);
      if (role !== 'admin' && !visible(v, role)) return row('read', n.id, copy(x.denied, n.at));
      const title = visible(v, role) ? titleOf(v) : role === 'admin' ? (s ? text(s.name) : esc(n.key)) : x.denied;
      const event = [x[n.event], n.reason && text(n.reason), n.at].filter(Boolean).join(' · ');
      return row('read', n.id, copy(title, (n.read ? '' : t('Не прочитано', 'Нохонда') + ' · ') + event));
    });
    return [
      x.notice,
      rows.length
        ? list(rows)
        : empty(
            t('Уведомлений пока нет', 'Ҳоло огоҳӣ нест'),
            t('Здесь появятся новые события.', 'Рӯйдодҳои нав дар ин ҷо пайдо мешаванд.'),
          ),
    ];
  }
  if (op === 'help') {
    return [
      x.help,
      Object.keys(people)
        .map((name, i) =>
          copy(
            x[name] + ' · ' + name + '.demo',
            [
              t(
                'Проверяет доступность услуг и управляет учётными записями.',
                'Дастрасии хизматҳоро месанҷад ва ҳисобҳоро идора мекунад.',
              ),
              t('Готовит версии и исправляет замечания.', 'Версияҳоро омода мекунад ва эродҳоро ислоҳ мекунад.'),
              t(
                'Проверяет изменения, согласует или возвращает с причиной.',
                'Тағйиротро месанҷад, мувофиқа мекунад ё бо сабаб бармегардонад.',
              ),
              t(
                'Выпускает согласованные версии. Выпуск формы или BPMN не меняет действующую услугу.',
                'Версияҳои мувофиқашударо нашр мекунад. Нашри шакл ё BPMN хизмати амалкунандаро тағйир намедиҳад.',
              ),
            ][i],
          ),
        )
        .join('') +
        small(
          t(
            'Демо работает в открытых вкладках обзора. Используйте вымышленные данные. Чтение уведомлений не закрывает задачи.',
            'Намоиш дар варақаҳои кушода кор мекунад. Аз маълумоти сохта истифода баред. Хондани огоҳӣ вазифаро намебандад.',
          ),
        ),
    ];
  }
  if (role === 'admin') return adminCard(db, f, op, key);
}

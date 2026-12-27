/* ============================================================
   Операционная панель центра (#/dashboard-center).

   Экран сравнения, а не чтения: руководитель смотрит на него между делом и
   должен за секунду понять, где сейчас плохо. Поэтому один факт рисуется один
   раз (design-guide §10 правило 6), а всё, что можно открыть, открывается там,
   где по нему кликнули (§5).

   Показатели центра — это показатели оператора, сложенные по окнам: визиты,
   заявления, консультации, выдачи, среднее время обслуживания. Те же пять
   слов, что на «Главной смены» оператора (словарь stats.*), и та же строка
   данных: руководитель видит в таблице ровно то, что оператор окна видит у
   себя. Итоги в карточках не хранятся, а складываются из строк таблицы
   (centerTotals) — иначе они разойдутся (правило 49).
   ============================================================ */
import { h, mount, icon, scene, statusIcon, drawerLayer, filterSelect } from '../ui.js';
import { t } from '../i18n.js';
import { TSON_DASHBOARD, visitsOf } from '../mock/data.js';
import { fmtMinutes } from '../format.js';
import { getCenterContext } from '../role.js';
import { queue, shift } from '../mock/api.js';

/* Обычное состояние тихое: восемь зелёных кругов подряд прятали бы одно окно на
   перерыве. */
const statusTone = { serving: 'neutral', break: 'warning', closed: 'neutral' };

/* Порядок показателей — один на карточки центра, колонки таблицы и
   «Главную смены» оператора: визиты, их три исхода, время. */
const STAT_IDS = ['visits', 'applications', 'consultations', 'issued', 'avg'];

/* Итоги центра из строк окон. Среднее время — взвешенное по визитам: окно,
   принявшее девять человек, не должно тянуть среднее так же, как окно с
   двадцатью пятью. */
export function centerTotals(rows, period) {
  const t0 = { visits: 0, applications: 0, consultations: 0, issued: 0, minSum: 0 };
  for (const row of rows) {
    const p = row[period];
    if (!p) continue;
    const v = visitsOf(p);
    t0.visits += v;
    t0.applications += p.applications;
    t0.consultations += p.consultations;
    t0.issued += p.issued;
    t0.minSum += p.min * v;
  }
  return { ...t0, min: t0.visits ? t0.minSum / t0.visits : 0 };
}

const share = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

function statText(id, p) {
  if (id === 'visits') return String(visitsOf(p));
  if (id === 'avg') { const m = fmtMinutes(p.min); return m.value + m.unit; }
  return String(p[id]);
}

/* Колонка таблицы называется так же, как карточка: «Визиты», «Заявления»…
   Только среднее время в шапке короче — «Ср. время», иначе колонка шире
   своих значений вдвое. */
function colLabel(key) {
  if (key === 'avg') return t('stats.avgShort');
  if (STAT_IDS.includes(key)) return t(`stats.${key}`);
  return t(`dash.center.${key}`);
}
const statusGlyph = { serving: 'check', break: 'pause', closed: 'x-strong' };

/* Наплыв для сценария «Высокая очередь» (демо-панель): +12 человек в первой
   зоне, из них 8 ждут дольше нормы. */
const HIGH_SURGE = { waiting: 12, long: 8, waitMin: 19 };

/* Ожидание — целыми минутами, как у оператора в очереди и как среднее время
   обслуживания в KPI: «9 мин», а не «08:40». Секунды на табло «сейчас»
   менялись бы на каждой перерисовке и читались как время дня. Никто не
   ждёт — прочерк: среднее по пустой зоне не ноль, а отсутствие. */
function waitText(min) {
  if (min === null || min === undefined) return '–';
  if (min < 1) return t('queue.waitLess');
  const m = fmtMinutes(min);
  return m.value + m.unit;
}

function waitValue(min) {
  if (min === null || min === undefined) return '–';
  if (min < 1) return t('queue.waitLess');
  const m = fmtMinutes(min);
  return [m.value, h('span', { class: 'kpi__unit' }, m.unit)];
}

/* Период — не персональные данные, поэтому его можно держать в адресе (§7):
   перезагрузка и ссылка возвращают на то, что человек смотрел. Разрешён
   ровно один параметр и ровно два значения — маршрутизатор ЦОН выселяет всё
   подозрительное из хеша, и белый список здесь не формальность. */
const PERIODS = ['today', 'week'];

function readPeriod() {
  const q = location.hash.split('?')[1];
  const v = new URLSearchParams(q || '').get('period');
  return PERIODS.includes(v) ? v : 'today';
}

function writePeriod(value) {
  const base = location.hash.split('?')[0];
  history.replaceState(null, '', value === 'today' ? base : `${base}?period=${value}`);
}

/* Загрузка повторяет готовый экран: пять карточек, два графика, таблица. Одна на
   обе панели, поэтому страница не прыгает ни там, ни там. */
export function dashboardSkeleton() {
  const skel = cls => h('div', { class: `skel dashboard-skel dashboard-skel--${cls}` });
  return h('div', { class: 'dashboard-overview', 'aria-busy': 'true' },
    h('div', { class: 'dashboard-kpis' }, ...STAT_IDS.map(() => skel('kpi'))),
    h('div', { class: 'dashboard-grid' }, skel('panel'), skel('panel')),
    skel('table'));
}

export function renderDashboardCenter(host) {
  let period = readPeriod();
  /* Сценарии (высокая очередь, пусто, загрузка, ошибка) — симуляция, и живёт
     она в демо-панели, а не в рабочей шапке экрана (§11.5). Раньше это был
     обычный на вид фильтр рядом с «Периодом», то есть рабочее место
     предлагало руководителю «выбрать ошибку». */
  let mode = 'normal';
  draw();

  const onHash = () => { period = readPeriod(); draw(); };
  window.addEventListener('tson:dash-scenario', onScenario);
  addEventListener('hashchange', onHash);
  // Очередь живая: терминал выдал талон, окно его вызвало — зоны пересчитываются.
  const offQueue = queue.onChange(() => draw());
  return () => {
    window.removeEventListener('tson:dash-scenario', onScenario);
    removeEventListener('hashchange', onHash);
    offQueue();
  };

  function onScenario(e) { mode = e.detail || 'normal'; draw(); }

  function draw() {
    const d = { ...TSON_DASHBOARD.center, windows: shift.windows() };

    if (mode === 'loading') {
      mount(host, h('div', { class: 'canvas dashboard' },
        dashboardHeader(d),
        dashboardSkeleton()));
      return;
    }

    if (mode === 'error' || mode === 'empty') {
      const isError = mode === 'error';
      const other = period === 'today' ? 'week' : 'today';
      mount(host, h('div', { class: 'canvas dashboard' },
        dashboardHeader(d),
        h('div', { class: 'panel dashboard-state' },
          scene(isError ? 'state-no-connection' : 'state-empty'),
          h('h2', { class: 'h3' }, t(isError ? 'dash.center.errorText' : 'dash.center.emptyText')),
          h('button', {
            class: 'btn btn--secondary',
            // Пустой день предлагает неделю, пустая неделя — сегодня: кнопка
            // всегда меняет то, что на экране.
            onClick: () => { if (!isError) { period = other; writePeriod(period); } mode = 'normal'; draw(); },
          }, t(isError ? 'dash.center.retry' : `dash.center.${other}`)))));
      return;
    }

    /* Очередь по зонам — те же талоны, с которыми работают окна (api.queue,
       правило 49): ни одного числа очереди здесь не хранится. «Высокая
       очередь» из демо-панели — наплыв поверх живых данных в первой зоне,
       а не подмена их константой. */
    const high = mode === 'high';
    const live = queue.zonesNow();
    const queues = live.zones.map((z, i) => {
      const surge = high && i === 0;
      return {
        ...z,
        label: t(`queue.zone.${z.id}`),
        waiting: z.waiting + (surge ? HIGH_SURGE.waiting : 0),
        long: z.long + (surge ? HIGH_SURGE.long : 0),
        waitMin: surge ? HIGH_SURGE.waitMin : z.waitMin,
      };
    });
    const waitingNow = queues.reduce((sum, q) => sum + q.waiting, 0);
    const longWait = queues.reduce((sum, q) => sum + q.long, 0);
    const totals = centerTotals(d.windows, period);

    const nodes = [
      dashboardHeader(d),
      h('div', { class: 'dashboard-overview' },
        h('section', { class: 'dashboard-kpis', 'aria-label': t('dash.center.kpiAria') },
          ...STAT_IDS.map(id => kpiCard(id, totals))),
        h('div', { class: 'dashboard-grid' },
          h('section', { class: 'panel dashboard-section dashboard-queue-section' },
            // Очередь — живое состояние «сейчас», а не итог периода, поэтому
            // её сумма стоит здесь, под заголовком, а не в ряду KPI периода.
            h('div', { class: 'dashboard-queue-head' },
              h('h2', { class: 'h3' }, t('dash.center.queue')),
              h('span', { class: 'small ink-faint' },
                high
                  // Сколько ждут дольше нормы — здесь же словами; цветом говорит
                  // один значок в карточке зоны.
                  ? t('dash.center.queueLong', { n: waitingNow, long: longWait })
                  : t('dash.center.queueNow', { n: waitingNow, wait: waitText(live.waitMin) }))),
            h('div', { class: 'queue-grid' }, ...queues.map((q, i) => queueCard(q, high && i === 0)))),
          h('section', { class: 'panel dashboard-section' },
            h('h2', { class: 'h3' }, t('dash.center.load')),
            barChart(d.hours, high)))),
      h('section', { class: 'panel dashboard-section dashboard-table-section' },
        h('h2', { class: 'h3' }, t('dash.center.windows')),
        windowTable(d.windows, period)),
    ];
    mount(host, h('div', { class: 'canvas dashboard' }, ...nodes));
  }

  function dashboardHeader(d) {
    const context = getCenterContext();
    return h('header', { class: 'dashboard-head' },
      h('h1', { class: 'page-title' }, context?.name || d.name),
      h('div', { class: 'dashboard-controls' },
        filterSelect('dash-period', 'calendar', t('dash.center.period'),
          [['today', t('dash.center.today')], ['week', t('dash.center.week')]],
          period,
          v => { period = v; writePeriod(v); draw(); },
          'dashboard-period-filter')));
  }

  function kpiCard(id, totals) {
    const ctx = {
      visits: t(`dash.center.kpi.visits.ctx.${period}`),
      applications: t('dash.center.kpi.share', { n: share(totals.applications, totals.visits) }),
      consultations: t('dash.center.kpi.share', { n: share(totals.consultations, totals.visits) }),
      issued: t('dash.center.kpi.share', { n: share(totals.issued, totals.visits) }),
      avg: t('dash.center.kpi.avg.ctx'),
    }[id];
    const avg = id === 'avg' ? fmtMinutes(totals.min) : null;

    // Значение первым, подпись второй, контекст третьим (§3 KPI canon).
    return h('article', { class: 'kpi' },
      h('strong', { class: 'kpi__value' },
        avg ? avg.value : String(totals[id]),
        avg ? h('span', { class: 'kpi__unit' }, avg.unit) : null),
      h('span', { class: 'kpi__label' }, t(`stats.${id}`)),
      h('span', { class: 'kpi__context' }, ctx));
  }

  function queueCard(q, isHigh) {
    const waiting = q.waiting;
    return h('button', {
      class: 'queue-card',
      'aria-label': t('dash.center.queueAria', { zone: q.label, n: waiting }),
      onClick: () => openQueueDrawer({ ...q, waiting }),
    },
      h('span', { class: 'queue-card__head' },
        h('span', { class: 'queue-card__name' }, q.label),
        // Тон красный (норма нарушена), глиф — часы (люди ждут). «Крестик»
        // из общей карты означает «закрыто», и на очереди он читался как
        // «зона не работает».
        isHigh ? statusIcon('danger', t('dash.center.long'), { iconName: 'clock' })
          : q.long ? statusIcon('warning', t('dash.center.long')) : null),
      h('span', { class: 'queue-card__metrics' },
        h('strong', {}, String(waiting)),
        h('span', { class: 'small ink-2' }, t('dash.center.waiting')),
        h('span', { class: 'small ink-faint' }, `${t('dash.center.avg')}: ${waitText(q.waitMin)}`)));
  }

  /* Столбики нагрузки. Значение раньше жило только в title — то есть было
     недостижимо без мыши (правило 20). Теперь оно подписано у двух столбиков,
     которые отвечают на реальные вопросы («сколько сейчас» и «где пик»), а
     весь график назван для скринридера одной фразой с числами. */
  function barChart(hours, high) {
    const values = hours.map(v => (high ? Math.min(100, v + 22) : v));
    const peak = Math.max(...values);
    const peakIndex = values.indexOf(peak);
    const nowIndex = values.length - 1;

    return h('div', {
      class: 'bar-chart', role: 'img',
      'aria-label': t('dash.center.loadAria', {
        peak, peakHour: 9 + peakIndex, now: values[nowIndex], nowHour: 9 + nowIndex,
      }),
    }, ...values.map((v, i) => {
      const labelled = i === peakIndex || i === nowIndex;
      return h('div', { class: `bar-chart__item${i === peakIndex ? ' bar-chart__item--peak' : ''}` },
        labelled ? h('span', { class: 'bar-chart__value' }, `${v}%`) : null,
        // Высота — доля от пика: подпись над столбиком свою высоту у него не
        // забирает, иначе самый высокий час рисовался бы ниже соседних.
        h('span', { class: 'bar-chart__bar', style: { '--share': v / peak }, title: `${9 + i}:00 · ${v}%` }),
        h('small', {}, String(9 + i)));
    }));
  }

  /* Строка таблицы сама и есть кнопка. Колонка с одинаковой кнопкой «Детали»
     на каждой из десяти строк была десятикратным повтором одного действия
     (правило 7), а открывала она модал с двумя фактами и вечно выключенной
     кнопкой «Назначить оператора» — контрол, который никогда не сработает,
     учит не доверять контролам (§6). */
  function windowTable(rows, period) {
    const cols = ['window', 'operator', 'state', ...STAT_IDS];
    const labels = Object.fromEntries(cols.map(key => [key, colLabel(key)]));
    return h('div', { class: 'table-wrap' }, h('table', { class: 'data-table window-table' },
      h('thead', {}, h('tr', {},
        ...cols.map(key => h('th', {}, labels[key])),
        h('th', { class: 'data-table__go' }, h('span', { class: 'sr-only' }, t('dash.center.state'))))),
      h('tbody', {}, ...rows.map(row => {
        const p = row[period];
        const open = () => openWindowDrawer(row, p);
        return h('tr', {
          class: 'data-row', tabindex: '0',
          'aria-label': t('dash.center.rowAria', { n: row.no, operator: row.operator }),
          onClick: open,
          onKeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } },
        },
          h('td', { class: 'tnum' }, String(row.no)),
          h('td', {}, row.operator),
          h('td', {}, statusIcon(statusTone[row.status], t(`dash.center.${row.status}`), { iconName: statusGlyph[row.status] })),
          // Закрытое окно за период ничего не сделало — прочерк, а не ряд
          // нулей: ноль читался бы как «работало и никого не приняло».
          ...STAT_IDS.map(id => h('td', { class: 'tnum' }, p ? statText(id, p) : '–')),
          h('td', { class: 'data-table__go' }, icon('chev-r', { size: 20 })));
      }))));
  }

  /* Разбор открывается слоем-ящиком там же, где по нему кликнули. Раньше он
     дописывался <aside>-ом в самый низ страницы — под таблицу окон, за
     пределы экрана: клик по карточке очереди визуально не делал ничего. */
  function openQueueDrawer(q) {
    drawer(q.label, t('dash.center.queue'), [
      kpiStat(String(q.waiting), t('dash.center.waiting'), `${q.long} ${t('dash.center.long')}`, ''),
      kpiStat(waitValue(q.waitMin), t('dash.center.avg'), t('dash.center.sla'), ''),
    ]);
  }

  /* Разбор окна — те же пять показателей, что у оператора на главной:
     визиты и время карточками, три исхода визита — строками под ними. */
  function openWindowDrawer(row, p) {
    const avg = p ? fmtMinutes(p.min) : null;
    drawer(`${t('dash.center.window')} ${row.no}`, row.operator, [
      kpiStat(String(visitsOf(p)), t('stats.visits'), '', ''),
      kpiStat(avg ? [avg.value, h('span', { class: 'kpi__unit' }, avg.unit)] : '–', t('stats.avg'), '', ''),
    ], h('div', { class: 'row g-2' },
      statusIcon(statusTone[row.status], t(`dash.center.${row.status}`), { iconName: statusGlyph[row.status] }),
      h('span', {}, t(`dash.center.${row.status}`))),
    p ? h('div', { class: 'def' },
      ...['applications', 'consultations', 'issued'].map(id => h('div', { class: 'def__row' },
        h('span', { class: 'def__key' }, t(`stats.${id}`)),
        h('span', { class: 'def__val def__val--tnum' }, String(p[id]))))) : null);
  }

  function kpiStat(value, label, context, tone) {
    return h('article', { class: `kpi${tone ? ` kpi--${tone}` : ''}` },
      h('strong', { class: 'kpi__value' }, ...[].concat(value)),
      h('span', { class: 'kpi__label' }, label),
      context ? h('span', { class: 'kpi__context' }, context) : null);
  }

  function drawer(title, eyebrow, stats, extra = null, after = null) {
    let close = () => {};
    const node = h('aside', { class: 'drawer', role: 'dialog', 'aria-modal': 'false', 'aria-label': title },
      h('div', { class: 'drawer__head' },
        h('div', { class: 'stack g-1' },
          h('span', { class: 'label' }, eyebrow),
          h('h2', { class: 'h2--card' }, title)),
        h('button', {
          class: 'btn btn--ghost btn--icon btn--s', 'aria-label': t('common.close'),
          onClick: () => close(),
        }, icon('x', { size: 20 }))),
      extra,
      h('div', { class: 'dashboard-kpis dashboard-kpis--small' }, ...stats),
      after);
    close = drawerLayer(node);
  }
}

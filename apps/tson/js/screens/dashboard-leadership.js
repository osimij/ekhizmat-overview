/* ============================================================
   Сеть центров обслуживания (#/dashboard-leadership).

   Здесь смотрят не «как дела у меня», а «где по сети хуже всего» — и сразу
   уходят в этот центр. Поэтому проблемные центры вынесены отдельной панелью
   НАД таблицей и кликабельны, а не оставлены баннером под ней (§6: тревожное
   состояние обязано отвечать «что делать дальше»).
   ============================================================ */
import { h, mount, icon, scene, statusIcon, filterSelect } from '../ui.js';
import { t } from '../i18n.js';
import { fmtMinutes } from '../format.js';
import { dashboardSkeleton } from './dashboard-center.js';
import { TSON_DASHBOARD } from '../mock/data.js';
import { setCenterContext, setRole, ROLE } from '../role.js';

const PERIODS = ['week', 'month'];

/* Календарная неделя, пн→вс, а не «сегодня минус шесть». Имена из словаря:
   таджикского в Intl у Chrome нет, и дни печатались по-английски. */
const weekdaysMonSun = () => t('dash.network.weekdays').split('|');

/* Как и на панели центра: период и регион — не персональные данные, и адрес
   вправе их помнить (§7). Всё, что не из белого списка, игнорируется. */
function readState(regions) {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  const period = PERIODS.includes(q.get('period')) ? q.get('period') : 'week';
  const region = regions.includes(q.get('region')) ? q.get('region') : 'all';
  return { period, region };
}

function writeState(state) {
  const base = location.hash.split('?')[0];
  const q = new URLSearchParams();
  if (state.period !== 'week') q.set('period', state.period);
  if (state.region !== 'all') q.set('region', state.region);
  const s = q.toString();
  history.replaceState(null, '', s ? `${base}?${s}` : base);
}

const sum = (rows, pick) => rows.reduce((n, row) => n + pick(row), 0);
const percent = n => `${n.toFixed(1).replace('.', ',')}%`;
const minutes = n => { const m = fmtMinutes(n); return m.value + m.unit; };

/* Среднее по центрам взвешено визитами: маленький центр не должен тянуть
   показатель сети так же, как большой. */
/* Остаток округления достаётся последнему дню: дни складываются ровно в итог. */
const byDay = (total, shares) => {
  const days = shares.map(share => Math.round(total * share));
  days[days.length - 1] += total - sum(days, n => n);
  return days;
};
const mean = (rows, key) => sum(rows, row => row[key] * row.visits) / sum(rows, row => row.visits);

function networkKpis(centers) {
  const visits = sum(centers, row => row.visits);
  const wait = fmtMinutes(mean(centers, 'wait'));
  const attention = centers.filter(row => row.status !== 'normal').length;
  return [
    ['visits', visits.toLocaleString('ru-RU'), null, t('dash.network.kpi.visits.ctx')],
    ['sla', percent(mean(centers, 'sla')), null, t('dash.network.kpi.sla.ctx')],
    ['wait', wait.value, wait.unit, t('dash.center.sla')],
    ['active', String(centers.length), null,
      attention ? t('dash.network.kpi.active.ctx', { n: attention }) : t('dash.network.kpi.active.ok')],
    ['csat', mean(centers, 'csat').toFixed(1).replace('.', ','), null, t('dash.network.kpi.csat.ctx')],
  ];
}

/* Доли в сумме всегда дают 100: последняя группа получает остаток. */
function audienceShares(centers) {
  const visits = sum(centers, row => row.visits);
  const of = i => Math.round(sum(centers, row => row.mix[i] * row.visits) / visits);
  const person = of(0), business = of(1);
  return [{ id: 'person', value: person }, { id: 'business', value: business },
    { id: 'guest', value: 100 - person - business }];
}

export function renderDashboardLeadership(host) {
  const d = TSON_DASHBOARD.network;
  // Пары «код → подпись»: в адрес уезжает код, человеку показывается подпись.
  const regions = [...new Set(d.centers.map(row => row.regionId))].map(id => [id, t(`dash.region.${id}`)]);
  const allowed = ['all', ...regions.map(([id]) => id)];
  let mode = 'normal';
  const onScenario = e => { mode = e.detail; draw(); };
  window.addEventListener('tson:dash-scenario', onScenario);
  let state = readState(allowed);
  draw();

  /* Адрес — тоже источник состояния, а не только его отражение (§7): «назад»
     и правка строки вручную обязаны вернуть экран к тому, что в адресе. */
  const onHash = () => { state = readState(allowed); draw(); };
  addEventListener('hashchange', onHash);
  return () => {
    removeEventListener('hashchange', onHash);
    window.removeEventListener('tson:dash-scenario', onScenario);
  };

  function draw() {
    const factor = state.period === 'month' ? d.monthFactor : 1;
    const centers = d.centers
      .filter(row => state.region === 'all' || row.regionId === state.region)
      .map(row => ({ ...row, visits: Math.round(row.visits * factor),
        name: t('dash.network.centerName', { no: row.no, city: t(`dash.city.${row.city}`) }),
        region: t(`dash.region.${row.regionId}`) }));

    const head = h('header', { class: 'dashboard-head' },
      h('h1', { class: 'page-title' }, t('dash.network.title')),
      // «Аудитория» удалена: она прятала столбики в единственной секции
      // распределения и при этом стояла рядом с фильтрами, которые меняют
      // весь экран. Контрол, врущий про свою область действия, хуже
      // отсутствующего (§3, правило 6).
      h('div', { class: 'dashboard-controls' },
        filterSelect('net-period', 'calendar', t('dash.network.period'),
          [['week', t('dash.network.week')], ['month', t('dash.network.month')]],
          state.period, v => { state.period = v; writeState(state); draw(); },
          'dashboard-period-filter'),
        filterSelect('net-region', 'filter', t('dash.network.region'),
          [['all', t('dash.network.all')], ...regions],
          state.region, v => { state.region = v; writeState(state); draw(); })));

    if (mode === 'loading') {
      mount(host, h('div', { class: 'canvas dashboard' }, head, dashboardSkeleton()));
      return;
    }
    if (!centers.length || mode === 'empty' || mode === 'error') {
      const error = mode === 'error';
      mount(host, h('div', { class: 'canvas dashboard' }, head,
        h('div', { class: 'panel dashboard-state', role: 'status' },
          scene(error ? 'state-no-connection' : 'state-nothing-found'),
          h('h2', { class: 'h3' }, t(error ? 'dash.center.errorText' : 'desk.noReports')),
          h('button', { class: 'btn btn--secondary', onClick: () => {
            if (!error) { state = { period: 'week', region: 'all' }; writeState(state); }
            mode = 'normal';
            draw();
          } }, t(error ? 'dash.center.retry' : 'desk.resetFilters')))));
      return;
    }

    const kpis = h('section', { class: 'dashboard-kpis', 'aria-label': 'KPI' },
      ...networkKpis(centers).map(([id, value, unit, ctx]) => h('article', { class: 'kpi' },
        h('strong', { class: 'kpi__value' }, value, unit ? h('span', { class: 'kpi__unit' }, unit) : null),
        h('span', { class: 'kpi__label' }, t(`dash.network.kpi.${id}`)),
        h('span', { class: 'kpi__context' }, ctx))));
    const total = sum(centers, row => row.visits);
    const audiences = audienceShares(centers);

    const trend = h('section', { class: 'panel dashboard-section' },
      h('h2', { class: 'h3' }, t('dash.network.trend')),
      weekChart(byDay(total, d.days)));

    // Три столбика всегда на месте — секция и существует ради сравнения
    // по высоте, а не по длине полосы. Подпись и доля видимы без hover (правило 20).
    const audience = h('section', { class: 'panel dashboard-section' },
      h('h2', { class: 'h3' }, t('dash.network.distribution')),
      h('div', {
        class: 'audience-bars',
        role: 'img',
        'aria-label': t('dash.network.distributionAria', Object.fromEntries(
          audiences.map(a => [a.id, String(a.value)]))),
      }, ...audiences.map(a =>
        h('div', { class: 'audience-bar' },
          // Процент стоит прямо на столбике: число и высота читаются вместе.
          h('span', { class: 'audience-bar__col' },
            h('span', { class: 'audience-bar__value tnum' }, `${a.value}%`),
            h('span', { class: 'audience-bar__fill', style: { '--share': a.value / audiences[0].value } })),
          h('span', { class: 'audience-bar__label' }, t(`dash.audience.${a.id}`))))));

    const tableColumns = ['name', 'visits', 'sla', 'wait', 'load', 'state'];
    const tableLabels = Object.fromEntries(tableColumns.map(key => [key, t(`dash.network.${key}`)]));
    const table = h('section', { class: 'panel dashboard-section dashboard-table-section' },
      h('h2', { class: 'h3' }, t('dash.network.centers')),
      h('div', { class: 'table-wrap' }, h('table', { class: 'data-table network-table' },
        h('thead', {}, h('tr', {},
          ...tableColumns.map(key => h('th', {}, tableLabels[key])),
          h('th', { class: 'data-table__go' }, h('span', { class: 'sr-only' }, t('dash.network.name'))))),
        h('tbody', {}, ...centers.map(centerRow)))));

    mount(host, h('div', { class: 'canvas dashboard' },
      head,
      h('div', { class: 'dashboard-overview' },
        kpis,
        h('div', { class: 'dashboard-grid' }, trend, audience)),
      alertsPanel(centers), table));
  }

  /* Тревоги выводятся из данных, а не записаны словами: пока они были двумя
     захардкоженными строками, они устаревали молча и никуда не вели. */
  function alertsPanel(centers) {
    const problems = centers.filter(row => row.status !== 'normal')
      .sort((a, b) => (b.status === 'danger') - (a.status === 'danger'));   // худшее первым
    if (!problems.length) return null;

    return h('section', { class: 'panel dashboard-section' },
      h('h2', { class: 'h3' }, t('dash.network.alerts')),
      h('div', { class: 'alerts' }, ...problems.map(row => h('button', {
        class: 'alert-row',
        'aria-label': t('dash.network.rowAria', { name: row.name, region: row.region }),
        onClick: () => open(row),
      },
        // Без кружка под знаком: у обоих знаков свой круг, иначе один был бы вдвое легче.
        statusIcon(row.status === 'danger' ? 'danger' : 'warning', t(`dash.network.${row.status}`), { iconName: row.status === 'danger' ? 'alert' : 'clock' }),
        h('span', { class: 'alert-row__text' },
          t(row.status === 'danger' ? 'dash.network.alertLoad' : 'dash.network.alertWait',
            { name: row.name, wait: minutes(row.wait), load: `${row.load}%` })),
        icon('chev-r', { size: 20, cls: 'alert-row__chev' })))));
  }

  /* Горизонтальные полосы пн→вс на всю ширину панели. Вертикальные столбики
     оставляли пустоту по бокам; сплайн — пустоту сверху и снизу. Подпись дня
     и число всегда на месте (правило 20). */
  function weekChart(values) {
    const peak = Math.max(...values);
    const peakIndex = values.indexOf(peak);
    const min = Math.min(...values);
    const deltaPct = ((values.at(-1) - values[0]) / values[0]) * 100;
    const days = weekdaysMonSun();

    return h('div', {
      class: 'week-chart', role: 'img',
      'aria-label': t('dash.network.trendAria', {
        days: values.length,
        min: min.toLocaleString('ru-RU'),
        max: peak.toLocaleString('ru-RU'),
        delta: `${deltaPct > 0 ? '+' : ''}${deltaPct.toFixed(1).replace('.', ',')}%`,
      }),
    }, ...values.map((v, i) =>
      h('div', { class: `week-chart__row${i === peakIndex ? ' week-chart__row--peak' : ''}` },
        h('span', { class: 'week-chart__day' }, days[i]),
        h('span', { class: 'week-chart__track', 'aria-hidden': 'true' },
          h('span', { class: 'week-chart__fill', style: { width: `${(v / peak) * 100}%` } })),
        h('span', { class: 'week-chart__value tnum' }, v.toLocaleString('ru-RU')))));
  }

  function centerRow(row) {
    const tone = row.status === 'danger' ? 'danger' : row.status === 'warning' ? 'warning' : 'neutral';
    return h('tr', {
      class: 'data-row', tabindex: '0',
      'aria-label': t('dash.network.rowAria', { name: row.name, region: row.region }),
      onClick: () => open(row),
      onKeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(row); } },
    },
      h('td', {}, h('b', {}, row.name), h('small', { class: 'ink-faint' }, row.region)),
      h('td', { class: 'tnum' }, row.visits.toLocaleString('ru-RU')),
      h('td', { class: 'tnum' }, percent(row.sla)),
      h('td', { class: 'tnum' }, minutes(row.wait)),
      h('td', { class: 'tnum' }, `${row.load}%`),
      h('td', {}, statusIcon(tone, t(`dash.network.${row.status}`), tone === 'neutral' ? { iconName: 'check' } : {})),
      // Строка ведёт в центр — и это должно быть видно до наведения мыши
      // (правило 20): шеврон стоит там же, где в строках каталога.
      h('td', { class: 'data-table__go' }, icon('chev-r', { size: 20 })));
  }

  function open(row) {
    setCenterContext(row);
    setRole(ROLE.SUPERVISOR);
    location.hash = '#/dashboard-center';
  }
}

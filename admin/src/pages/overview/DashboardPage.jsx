import { Navigate } from 'react-router-dom';
import { useTopBarSearch } from '@/layout/shell';
import { useEffect } from 'react';
import {
  Button,
  ButtonLink,
  Icon,
  Page,
  PageHeader,
  Panel,
  PanelHeader,
  RowItem,
  RowList,
  RowMeta,
  RowTitle,
  StateBlock,
} from '@/components';
import { accessible, agencies, blocked, catalog, isReturned, keyOf, live, people, types } from './dashboard-data';
import {
  applications,
  by,
  byType,
  current,
  filters,
  healthKeys,
  inAgency,
  labels,
  local,
  matches,
  queue,
  scopeName,
  preparationStages,
  versionsAtStage,
  t,
} from './dashboard-ui';
import { closeCard, dashboardClick, updateFilter, useDashboard } from './dashboard';

function Filter({ name, label, value }) {
  const x = labels();
  return (
    <label className="relative inline-flex max-w-full items-center">
      <select
        aria-label={label}
        data-filter={name}
        value={value}
        onChange={(e) => updateFilter(name, e.target.value)}
        className="h-8 max-w-full appearance-none rounded-10 bg-panel pl-3 pr-8 text-13 shadow-raised hover:bg-field-on-panel"
      >
        {filters[name].map((key) => (
          <option key={key} value={key}>
            {name === 'agency' ? scopeName(key) : name === 'type' && key !== 'all' ? x[key + 's'] : x[key]}
          </option>
        ))}
      </select>
      <Icon name="chev-d" size={15} className="pointer-events-none absolute right-2 text-ink-2" />
    </label>
  );
}

function Metric({ id, value, selected, children }) {
  const isHealth = healthKeys.includes(id);
  return (
    <button
      type="button"
      data-op={isHealth ? 'catalog' : 'work'}
      data-key={id}
      data-metric-status={isHealth ? id : undefined}
      aria-pressed={selected}
      className="flex min-h-26 flex-col justify-between gap-2 rounded-18 bg-panel px-4 py-3 text-left shadow-card transition-colors hover:bg-field-on-panel aria-pressed:ring-2 aria-pressed:ring-blue"
    >
      <span className="flex items-center gap-2 text-24 font-medium tabular-nums">
        <span className="big">{value}</span>
        <span className="dash-dot" data-tone={id} />
      </span>
      <span className="flex flex-col gap-1 text-13 text-ink-2">
        {labels()[id]}
        {children}
      </span>
    </button>
  );
}

function ActionRow({ op, id, children, action, name }) {
  return (
    <RowItem className="dash-entry relative hover:bg-hover">
      {children}
      <button
        type="button"
        data-op={op}
        data-key={id}
        aria-label={name}
        className="flex items-center justify-end gap-2 text-13 text-blue-ink after:absolute after:inset-0"
      >
        {action}
        <Icon name="chev-r" size={16} className="text-ink-3" />
      </button>
    </RowItem>
  );
}

function Attention({ items }) {
  const x = labels();
  const health = {
    down: t('Недоступна', 'Дастнорас'),
    limited: t('Работает с ограничениями', 'Бо маҳдудият кор мекунад'),
    unknown: x.unknown,
  };
  const title = t('Требуют внимания', 'Диққат лозим аст');
  return (
    <Panel>
      <PanelHeader
        title={
          <>
            {title} <span className="ml-1 text-ink-3">{items.length}</span>
          </>
        }
      />
      {items.length === 0 ? (
        <StateBlock icon="check" title={t('Сбоев нет', 'Носозӣ нест')} description={x.good} />
      ) : (
        <RowList label={title} meta={[200, 260, 230]} trailing="chevron" className="dash-rows dash-incidents">
          {items.map((s) => {
            const c = s.check;
            return (
              <ActionRow key={s.id} op="service" id={s.id} action={<span className="sr-only">{local(s.name)}</span>}>
                <RowTitle
                  icon={<Icon name="inbox" size={18} />}
                  title={local(s.name)}
                  subtitle={s.id + ' · ' + x[s.agency]}
                />
                <RowMeta
                  primary={<span data-tone={s.health}>{health[s.health]}</span>}
                  secondary={c?.affected != null ? x.affected + ' · ' + c.affected : undefined}
                />
                <RowMeta
                  primary={local(c?.reason) || t('Проверки ещё не было', 'Ҳанӯз санҷида нашудааст')}
                  secondary={local(c?.step) || undefined}
                />
                <span className="flex min-w-0 flex-col gap-0.5 text-12 tabular-nums text-ink-3">
                  {c?.since && <span>{x.since} · {c.since}</span>}
                  {c?.checked && <span>{t('Проверено', 'Санҷиш')} · {c.checked}</span>}
                </span>
              </ActionRow>
            );
          })}
        </RowList>
      )}
    </Panel>
  );
}

function Departments({ services, f }) {
  const x = labels();
  const cols = ['planned', ...healthKeys];
  const headers = {
    ...x,
    total: t('Заведено', 'Ворид шуд'),
    limited: t('С ограничениями', 'Бо маҳдудият'),
    unknown: t('Нет данных', 'Бе маълумот'),
  };
  return (
    <Panel>
      <PanelHeader title={t('По ведомствам', 'Аз рӯи идораҳо')} />
      <table className="dash-table w-full tabular-nums">
        <thead>
          <tr>
            <th>{x.agency}</th>
            {cols.map((k) => (
              <th key={k}>{headers[k]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.keys(agencies)
            .filter((agency) => inAgency({ agency }, f))
            .map((id) => {
              const rows = services.filter((s) => s.agency === id);
              return (
                <tr key={id}>
                  <th scope="row">{x[id]}</th>
                  {cols.map((k) => {
                    const n = rows.filter((s) => matches(s, k)).length;
                    return (
                      <td key={k}>
                        <button
                          data-op="catalog"
                          data-key={k + '.' + id}
                          aria-label={x[id] + ', ' + headers[k] + ' · ' + n}
                          className="w-full rounded-10 py-2 hover:bg-hover hover:text-blue-ink"
                        >
                          <span>{headers[k]}</span>
                          {n}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
        </tbody>
      </table>
    </Panel>
  );
}

function SummaryPanel({ title, filter, op, count, metrics, metricLabel, rows, rowLabel }) {
  const x = labels();
  return (
    <Panel>
      <PanelHeader className="*:self-center" title={title} aside={filter} />
      <div className="dash-activity" role="group" aria-label={metricLabel}>
        {metrics.map((key) => (
          <button type="button" key={key} data-op={op} data-key={key}>
            <span className="text-ink-2">{x[key]}</span>
            <span className="flex items-center gap-2 font-medium tabular-nums">
              {count(key)}
              <Icon name="chev-r" size={14} className="text-ink-3" />
            </span>
          </button>
        ))}
      </div>
      <div className="dash-workload" role="group" aria-label={rowLabel}>
        {Object.entries(rows).map(([key, label]) => (
          <button
            type="button"
            key={key}
            data-op={op}
            data-key={key}
            className="flex min-h-11 w-full items-center justify-between gap-3 border-t border-line-in px-5 py-2 text-left hover:bg-hover focus-visible:-outline-offset-2"
          >
            <span>{label}</span>
            <span className="flex items-center gap-3 font-medium tabular-nums">
              <span data-tone={key}>{count(key)}</span>
              <Icon name="chev-r" size={14} className="text-ink-3" />
            </span>
          </button>
        ))}
      </div>
    </Panel>
  );
}

function AcceptanceProgress({ accepted }) {
  const total = 927;
  const target = 881;
  const percent = ((accepted / total) * 100).toFixed(1).replace('.', ',');
  return (
    <Panel className="grid gap-3 px-5 py-4 tabular-nums">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="h3" id="acceptance-title">
          {t('Принято и доступно', 'Қабулшуда ва дастрас')} · {accepted} {t('из', 'аз')} {total}
        </h2>
        <strong className="whitespace-nowrap text-16 text-blue-ink">{percent} %</strong>
      </div>
      <div className="relative">
        <progress
          className="dash-progress"
          value={accepted}
          max={total}
          aria-labelledby="acceptance-title"
          aria-describedby="acceptance-caption"
        />
        <span
          aria-hidden="true"
          className="absolute -top-0.5 h-3 w-0.5 -translate-x-1/2 rounded-full bg-ink-3"
          style={{ left: `${(target / total) * 100}%` }}
        />
      </div>
      <p id="acceptance-caption" className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-12 text-ink-3">
        <span>KPI-01 · {t('Все ведомства', 'Ҳамаи идораҳо')}</span>
        <span>{t('Цель этапа 5 — не менее', 'Ҳадафи марҳилаи 5 — на кам аз')} {target} (95 %)</span>
      </p>
    </Panel>
  );
}

function AdminView({ db, f }) {
  const x = labels();
  const all = catalog(db);
  const services = all.filter((s) => inAgency(s, f));
  const accepted = all.filter((s) => s.accepted && ['ok', 'limited'].includes(s.health)).length;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Filter name="agency" label={x.agency} value={f.agency} />
        <span className="text-12 text-ink-3">
          {x.time} · {db.updated}
        </span>
      </div>
      <div className="dash-metrics grid auto-rows-fr gap-3">
        {healthKeys.map((k) => (
          <Metric key={k} id={k} value={services.filter((s) => matches(s, k)).length} />
        ))}
      </div>
      <Attention items={services.filter((s) => s.health && s.health !== 'ok')} />
      <Departments services={services} f={f} />
      <div className="dash-pair grid items-start gap-5">
        <SummaryPanel
          title={t('Заявления и сроки', 'Дархостҳо ва муҳлатҳо')}
          filter={<Filter name="period" label={t('Период', 'Давра')} value={f.period} />}
          op="apps"
          count={(key) => applications(db, f, key).length}
          metricLabel={x[f.period]}
          metrics={['submitted', 'completed', 'rejected']}
          rowLabel={t('На текущий момент', 'Дар айни ҳол')}
          rows={{
            open: t('Сейчас в работе', 'Ҳоло дар кор'),
            late: t('Из них просрочено', 'Аз ҷумла муҳлаташон гузаштааст'),
          }}
        />
        <SummaryPanel
          title={x.versions}
          filter={<Filter name="type" label={x.type} value={f.type} />}
          op="stage"
          count={(key) => versionsAtStage(db, f, key).length}
          metricLabel={t('Этапы подготовки', 'Марҳилаҳои омодасозӣ')}
          metrics={preparationStages}
          rowLabel={t('Итоги по версиям', 'Ҷамъбасти версияҳо')}
          rows={{ preparing: x.preparing, published: x.published }}
        />
      </div>
      <AcceptanceProgress accepted={accepted} />
    </>
  );
}

function WorkList({ db, role, rows, title, aside, empty }) {
  const x = labels();
  return (
    <Panel>
      <PanelHeader
        title={
          <>
            {title} <span className="ml-1 text-ink-3">{rows.length}</span>
          </>
        }
        aside={aside}
      />
      {!rows.length ? (
        <StateBlock
          title={empty || x.noData}
          description={
            empty
              ? t('Новые версии появятся здесь.', 'Версияҳои нав дар ин ҷо пайдо мешаванд.')
              : t('Измените фильтр.', 'Филтрро иваз кунед.')
          }
        />
      ) : (
        <RowList label={title} meta={[200]} trailing="actions" className="dash-rows">
          {rows.map((v) => {
            const state = current(v);
            const meta = [x[v.type], x[v.agency]];
            let action = x.view,
              detail = x[state],
              when = v.at,
              note;
            if (role === 'approver') {
              action = t('Проверить', 'Санҷидан');
              detail = by(v);
              meta.push(
                v.history.filter((h) => h.event === 'submit').length > 1
                  ? x.repeat
                  : t('Первичная подача', 'Пешниҳоди аввал'),
              );
            } else if (role === 'publisher' && v.status === 'approved') {
              const stop = blocked(db, v);
              action = stop ? t('Посмотреть причину', 'Дидани сабаб') : t('Открыть к публикации', 'Кушодан барои нашр');
              detail = people.approver;
              note = (
                <span className="text-12" data-tone={stop ? 'blocked' : 'ok'}>
                  {stop ? x.binding : x.good}
                </span>
              );
            } else if (isReturned(v)) {
              action = x.fix;
              detail = people.approver;
              when = v.history.findLast((h) => h.event === 'return').at;
              note = <span className="text-13 text-orange">{v.reason}</span>;
            } else if (v.status === 'draft') {
              action = x.edit;
              const active = live(db, v.id);
              if (active) meta.push(t('Действует', 'Амал мекунад') + ' v' + active.n);
            }
            return (
              <ActionRow
                key={keyOf(v)}
                op="version"
                id={keyOf(v)}
                action={action}
                name={local(v.name) + ' · v' + v.n + ' · ' + action}
              >
                <RowTitle
                  icon={<Icon name={{ form: 'doc', service: 'inbox', bpmn: 'dash' }[v.type]} size={18} />}
                  tone={{ form: 'indigo', service: 'blue', bpmn: 'teal' }[v.type]}
                  title={local(v.name) + ' · v' + v.n}
                  subtitle={meta.join(' · ')}
                  extra={note}
                />
                <RowMeta primary={detail} secondary={when} />
              </ActionRow>
            );
          })}
        </RowList>
      )}
    </Panel>
  );
}

function EditorView({ db, f, items, subset }) {
  const x = labels();
  const returned = subset.filter(isReturned);
  const matchesWork = (v, k) => k === 'all' || (k === 'mine' ? v.status === 'draft' : current(v) === k);
  const separate = returned.length > 0 && f.work === 'all';
  return (
    <>
      {separate && (
        <WorkList db={db} role="editor" rows={returned} title={t('Вернули на доработку', 'Барои такмил баргашт')} />
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        {['returned', 'mine', 'review'].map((k) => (
          <Metric key={k} id={k} value={subset.filter((v) => matchesWork(v, k)).length} selected={k === f.work}>
            {k === 'mine' && (
              <span className="text-12 text-ink-3">
                {t('из них на доработке', 'аз ҷумла барои такмил')} · {returned.length}
              </span>
            )}
          </Metric>
        ))}
      </div>
      <WorkList
        db={db}
        role="editor"
        title={t('Рабочий список', 'Рӯйхати корӣ')}
        aside={<Filter name="type" label={x.type} value={f.type} />}
        empty={!items.length && t('Всё проверено', 'Ҳама санҷида шуд')}
        rows={subset.filter((v) => matchesWork(v, f.work) && (!separate || !isReturned(v)))}
      />
    </>
  );
}

function RoleView({ db, role, f }) {
  const x = labels(),
    items = queue(db, role),
    subset = items.filter((v) => byType(v, f));
  if (role === 'editor') return <EditorView db={db} f={f} items={items} subset={subset} />;
  function arrow(e) {
    const i = filters.type.indexOf(f.type);
    const next = { ArrowLeft: (i + 3) % 4, ArrowRight: (i + 1) % 4, Home: 0, End: 3 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const tab = e.currentTarget.children[next];
    tab.click();
    tab.focus();
  }
  return (
    <>
      <div
        role="tablist"
        onKeyDown={arrow}
        aria-label={x.type}
        className="flex w-fit max-w-full flex-wrap gap-1 rounded-14 bg-track p-1"
      >
        {filters.type.map((k) => (
          <button
            key={k}
            role="tab"
            data-op="tab"
            data-key={k}
            id={'dashTab-' + k}
            aria-controls="dashQueue"
            aria-selected={k === f.type}
            tabIndex={k === f.type ? 0 : -1}
            className="min-h-8 rounded-10 px-3 text-13 text-ink-2 hover:text-ink aria-selected:bg-panel aria-selected:font-medium aria-selected:text-ink aria-selected:shadow-raised"
          >
            {k === 'all' ? x.all : x[k + 's']} · {items.filter((v) => byType(v, { type: k })).length}
          </button>
        ))}
      </div>
      <div id="dashQueue" role="tabpanel" aria-labelledby={'dashTab-' + f.type} className="flex flex-col gap-5">
        {role === 'approver' ? (
          <WorkList
            db={db}
            role={role}
            rows={subset}
            title={t('Очередь согласования', 'Навбати мувофиқасозӣ')}
            empty={!items.length && t('Всё проверено', 'Ҳама санҷида шуд')}
          />
        ) : (
          <>
            {['ready', 'blocked'].map((key) => {
              const rows = subset.filter((v) => blocked(db, v) === (key === 'blocked'));
              return (
                <WorkList
                  key={key}
                  db={db}
                  role={role}
                  rows={rows}
                  title={x[key]}
                  aside={
                    <span className="text-12 text-ink-3">
                      {types.map((k) => x[k + 's'] + ' · ' + rows.filter((v) => v.type === k).length).join('　')}
                    </span>
                  }
                  empty={(!items.length || subset.length > 0) && t('Очередь пуста', 'Навбат холӣ аст')}
                />
              );
            })}
            {['all', 'service'].includes(f.type) && (
              <WorkList
                db={db}
                role={role}
                title={t('Действующие услуги', 'Хизматҳои амалкунанда')}
                rows={accessible(db, role).filter((v) => v.type === 'service' && v.status === 'published')}
              />
            )}
          </>
        )}
      </div>
    </>
  );
}

export function DashboardPage() {
  const { db, role, filters: f, failure } = useDashboard();
  const x = labels(),
    admin = role === 'admin';
  useEffect(() => closeCard, []);
  const actions = admin ? (
    <>
      <ButtonLink
        to={'/services/monitoring' + location.search}
        variant="secondary"
        icon={<Icon name="inbox" size={16} />}
      >
        {x.registry}
      </ButtonLink>
      <Button variant="secondary" data-op="accounts" icon={<Icon name="users" size={16} />}>
        {x.accounts}
      </Button>
    </>
  ) : (
    role === 'editor' &&
    types.map((k, i) => (
      <Button key={k} data-op="new" data-key={k} variant="secondary" icon={<Icon name="plus" size={15} />}>
        {[x.newService, x.newForm, x.newProcess][i]}
      </Button>
    ))
  );
  return (
    <Page>
      <div id="adminDashboard" className="flex flex-col gap-5" onClick={dashboardClick}>
        <PageHeader
          size="lg"
          title={x[role + 'Home']}
          actions={db && actions}
          subtitle={[people[role], x[role], scopeName(admin ? 'all' : 'JUS')].join(' · ')}
        />
        {failure ? (
          <StateBlock
            title={failure}
            role="alert"
            action={<Button data-op="retry">{t('Повторить', 'Такрор')}</Button>}
          />
        ) : !db ? (
          <div aria-busy="true" className="h-32 rounded-18 bg-field" />
        ) : admin ? (
          <AdminView db={db} f={f} />
        ) : (
          <RoleView db={db} role={role} f={f} />
        )}
      </div>
    </Page>
  );
}

// The monitoring register uses the same scope, records and detail cards as the metrics.
export function MonitoredServices() {
  const { db, filters: f, role, failure } = useDashboard();
  const search = useTopBarSearch().toLowerCase().trim();
  const x = labels();
  if (role !== 'admin') return <Navigate to="/" replace />;
  if (!db) return <StateBlock title={failure || t('Загрузка…', 'Боркунӣ…')} />;
  const services = catalog(db).filter((s) => s.latest && inAgency(s, f));
  const rows = services.filter((s) => [local(s.name), s.id, x[s.agency]].join(' ').toLowerCase().includes(search));
  return (
    <Page>
      <div id="adminDashboard" className="flex flex-col gap-5" onClick={dashboardClick}>
        <PageHeader
          title={x.registry}
          subtitle={x.time + ' · ' + db.updated}
          actions={
            <ButtonLink to="/services" variant="secondary" icon={<Icon name="inbox" size={15} />}>
              {t('Все услуги', 'Ҳамаи хизматҳо')}
            </ButtonLink>
          }
        />
        <Panel>
          <PanelHeader
            title={t('Состояние услуг', 'Вазъи хизматҳо') + ' · ' + rows.length}
            aside={<Filter name="agency" value={f.agency} label={x.agency} />}
          />
          {rows.length ? (
            <RowList label={x.registry} meta={[250]} trailing="chevron" className="dash-rows">
              {rows.map((s) => (
                <ActionRow key={s.id} op="service" id={s.id} action={<span className="sr-only">{local(s.name)}</span>}>
                  <RowTitle
                    icon={<Icon name="inbox" size={18} />}
                    title={local(s.name)}
                    subtitle={s.id + ' · ' + x[s.agency]}
                  />
                  <RowMeta
                    primary={x[s.active ? 'published' : s.latest.status] + ' · v' + (s.active || s.latest).n}
                    secondary={s.health && <span data-tone={s.health}>{x[s.health]}</span>}
                  />
                </ActionRow>
              ))}
            </RowList>
          ) : (
            <StateBlock title={x.noData} />
          )}
        </Panel>
      </div>
    </Page>
  );
}

/** Figma 108:2 — Услуги / Проверка услуги (+ dialogs 185:2, 186:2) */
import { useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { Button, ButtonLink, EmptyState, Icon, Page, StatusPill, Tile, type Tone } from '@/components';
import { cn } from '@/lib/cn';
import {
  history, historyStatusLabels, publication, readinessChecks, revisions, sandboxRuns,
  type HistoryStatus, type Revision, type RevisionEntry, type SandboxRun,
} from '@/mocks/services/review';
import { audienceLabels, findService, type PublicationStatus } from '@/mocks/services/services';
import { Panel, ResultMark } from './components/Panel';
import { SandboxRunDetailDialog } from './components/SandboxRunDetailDialog';
import { ServiceVersionFormDialog } from './components/ServiceVersionFormDialog';

const RUNS_PAGE_SIZE = 5;

const statusLabel: Record<PublicationStatus, string> = {
  draft: 'Черновик', review: 'На проверке', approved: 'Согласована', published: 'Опубликована', retired: 'Выведена из эксплуатации',
};
const statusTone: Record<PublicationStatus, Tone> = { draft: 'amber', review: 'blue', approved: 'blue', published: 'green', retired: 'gray' };

export function ServiceReviewPage() {
  const { serviceId } = useParams();
  const service = findService(serviceId);
  const [status, setStatus] = useState<PublicationStatus>(service?.status ?? 'draft');
  const [formVersion, setFormVersion] = useState<number | null>(null);
  const [run, setRun] = useState<SandboxRun | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  if (!service) {
    return (
      <Page>
        <EmptyState
          title="Услуга не найдена"
          description="Услуга удалена или ссылка больше не действует."
          action={<ButtonLink to="/services" variant="secondary">Реестр услуг</ButtonLink>}
        />
      </Page>
    );
  }

  const changeStatus = (next: PublicationStatus, message: string) => {
    service.status = next; // keep the registry in sync for this session
    setStatus(next);
    setFlash(message);
  };

  const metadata: [string, ReactNode][] = [
    ['Услуга', service.title],
    ['Ведомство', service.agency],
    ['Категория', service.category],
    ['Аудитория', audienceLabels[service.audience].replace(/^./, (c) => c.toUpperCase())],
    ['Процесс', `process:svc-${service.code}`],
    ['Версия формы', publication.formRef],
    ['Версия услуги', service.version],
    ['Статус', statusLabel[status]],
    ['Согласовал', publication.approvedBy],
    ['Согласовано', publication.approvedAt],
    ['Опубликовал', status === 'published' ? publication.publishedBy : 'Не указано'],
    ['Опубликовано', status === 'published' ? publication.publishedAt : 'Не указано'],
  ];

  return (
    <Page className="pt-6">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-12 text-blue-ink">Проверка и публикация</p>
          <h1 className="h1 pt-0.5 text-ink">{service.title}</h1>
          <p className="pt-1 text-13 text-ink-2">Проверьте готовность, привязанную форму и данные услуги перед публикацией</p>
        </div>
        <StatusPill tone={statusTone[status]} className="mt-2">{statusLabel[status]}</StatusPill>
      </header>

      {status === 'published' && (
        <div role="status" className="mx-5 mt-5 flex items-center gap-2 rounded-14 bg-field-on-panel px-3 py-3 text-13 text-ink-2">
          <Icon name="info" size={18} className="shrink-0 text-amber-glyph" />
          Опубликованная услуга принадлежит другому ведомству. Показана публичная версия только для чтения.
        </div>
      )}
      {flash && (
        <div role="status" className="mx-5 mt-3 flex items-center gap-2 rounded-14 bg-field-on-panel px-3 py-3 text-13 text-ink">
          <Icon name="check" size={18} className="shrink-0 text-green-solid" />
          {flash}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] items-start gap-4 pt-3">
        <div className="flex min-w-0 flex-col gap-4">
          <ReadinessSection onOpenRun={setRun} />
          <PreviewSection title={service.title} onOpen={() => setFormVersion(service.version)} />
          <RevisionsSection />
          <HistorySection currentVersion={service.version} onViewForm={setFormVersion} />
        </div>

        <aside tabIndex={0} className="xl:sticky xl:top-[72px] xl:max-h-[calc(100dvh-88px)] overflow-auto rounded-18 bg-panel">
          <h3 className="h3 px-4 pb-3 pt-4 text-ink">Данные публикации</h3>
          <dl className="px-4 pb-1">
            {metadata.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[108px_1fr] gap-3 border-t border-line-in py-3">
                <dt className="text-13 text-ink-3">{k}</dt>
                <dd className="break-words text-right text-14 text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>

      <Panel className="mt-5">
        <div className="flex items-center justify-between gap-6 p-4">
          {status === 'review' ? (
            <ActionCopy title="На проверке" text="Проверьте чек-лист готовности и данные услуги, затем согласуйте её или верните автору." />
          ) : status === 'approved' ? (
            <ActionCopy title="Услуга согласована" text="Опубликуйте согласованную редакцию. Сервер повторно проверит обязательные условия готовности." />
          ) : (
            <ActionCopy title="Услуга не находится на проверке" text="Публикация доступна только после отправки готового черновика на проверку." />
          )}
          <div className="flex shrink-0 gap-2">
            {(status === 'review' || status === 'approved') && (
              <Button variant="secondary" onClick={() => changeStatus('draft', 'Услуга возвращена в черновик')}>Вернуть в черновик</Button>
            )}
            {status === 'review' && (
              <Button onClick={() => changeStatus('approved', 'Услуга согласована')}>Согласовать услугу</Button>
            )}
            {status === 'approved' && (
              <Button onClick={() => changeStatus('published', 'Услуга опубликована')}>Опубликовать услугу</Button>
            )}
            <ButtonLink to={`/services/${encodeURIComponent(service.id)}/workbench`} variant="secondary">Кабинет ведомства</ButtonLink>
          </div>
        </div>
      </Panel>

      <SandboxRunDetailDialog run={run} onClose={() => setRun(null)} />
      <ServiceVersionFormDialog version={formVersion} onClose={() => setFormVersion(null)} />
    </Page>
  );
}

function ActionCopy({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <b className="text-14 font-medium text-ink">{title}</b>
      <p className="pt-0.5 text-13 text-ink-3">{text}</p>
    </div>
  );
}

function SectionHead({ title, description, aside, divider }: { title: string; description: string; aside?: ReactNode; divider?: boolean }) {
  return (
    <div className={cn('flex items-start justify-between gap-4 px-4 pb-3 pt-4', divider && 'border-b border-line-in')}>
      <div className="min-w-0">
        <h3 className="h3 text-ink">{title}</h3>
        <p className="pt-0.5 text-13 text-ink-3">{description}</p>
      </div>
      {aside}
    </div>
  );
}

/* ── Чек-лист готовности + История прогонов песочницы ─────────────────── */

function ReadinessSection({ onOpenRun }: { onOpenRun: (r: SandboxRun) => void }) {
  const [page, setPage] = useState(0);
  const pages = Math.ceil(sandboxRuns.length / RUNS_PAGE_SIZE);
  const runs = sandboxRuns.slice(page * RUNS_PAGE_SIZE, (page + 1) * RUNS_PAGE_SIZE);

  return (
    <Panel>
      <SectionHead
        title="Чек-лист готовности"
        description="Проверки сформированы сервером для текущей версии услуги."
        aside={<StatusPill tone="green">Проверки готовности пройдены</StatusPill>}
      />
      <div className="p-4">
        <ul className="flex flex-col gap-2">
          {readinessChecks.map((c, i) => (
            <li key={i} className="flex items-start gap-3 rounded-14 border border-line-in bg-panel px-4 py-3">
              <ResultMark tone={c.tone} />
              <div className="min-w-0">
                <b className="block text-14 font-medium text-ink">{c.title}</b>
                <p className="pt-[3px] text-12 text-ink-3">{c.detail}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-4 border-t border-line-in pt-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <b className="text-14 font-medium text-ink">История прогонов песочницы</b>
              <p className="pt-[3px] text-13 text-ink-3">Сохранённые проверки готовности и эталонные сценарии, сначала новые.</p>
            </div>
            <span className="px-2.5 py-1 text-12 text-ink-3">Прогонов: {sandboxRuns.length}</span>
          </div>

          <ol className="mt-3 overflow-hidden rounded-14 border border-line-in">
            {runs.map((r) => (
              <li key={r.id} className="grid grid-cols-[34px_1fr] gap-3 border-t border-line-in bg-panel p-4 first:border-t-0">
                <ResultMark tone="ok" size={32} />
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <b className="text-13 font-medium text-ink">Эталонный сценарий</b>
                      <StatusPill tone="green">Пройдено на момент запуска</StatusPill>
                    </div>
                    <time className="whitespace-nowrap text-12 text-ink-3">{r.at}</time>
                  </div>
                  <p className="pt-2 text-13 text-ink-2">
                    Сценарий пройден для exact bundle {r.bundle}: форма, DMN (1) и процесс отработали на тестовом наборе
                  </p>
                  <p className="pt-1 text-12 text-ink-3">Сценарий: {r.scenario}</p>
                  <div className="flex items-end justify-between gap-3 pt-3">
                    <div className="flex flex-col gap-1 pl-2 text-12 text-ink-3">
                      <span>Блокирующих: {r.blocking}</span>
                      <span>Не проверено: {r.unchecked}</span>
                    </div>
                    <div className="flex min-w-0 flex-col items-end gap-2">
                      <code className="max-w-[400px] text-right font-mono text-11 text-ink-3">ID прогона: {r.id}</code>
                      <button
                        type="button"
                        onClick={() => onOpenRun(r)}
                        className="min-h-8 rounded-10 px-2.5 py-1.5 text-13 text-blue-ink transition-colors hover:bg-blue-tint"
                      >
                        Открыть отчёт
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ol>

          {pages > 1 && (
            <nav aria-label="Страницы истории прогонов песочницы" className="flex items-center justify-end gap-3 pt-3">
              <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Назад</Button>
              <span className="text-13 text-ink-2">Страница {page + 1} из {pages}</span>
              <Button size="sm" variant="secondary" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Далее</Button>
            </nav>
          )}
        </div>
      </div>
    </Panel>
  );
}

/* ── Предпросмотр формы ───────────────────────────────────────────────── */

function PreviewSection({ title, onOpen }: { title: string; onOpen: () => void }) {
  return (
    <Panel>
      <SectionHead divider title="Предпросмотр формы" description="Откройте одноразовый серверный предпросмотр формы, привязанной к этой услуге." />
      <div className="flex items-center gap-4 p-4">
        <Tile tone="blue" size={48}><Icon name="eye" size={22} /></Tile>
        <div className="min-w-0 flex-1">
          <b className="block truncate text-14 font-medium text-ink">{title}</b>
          <p className="truncate text-13 text-ink-3">{publication.formRef}</p>
        </div>
        <Button size="sm" variant="secondary" icon={<Icon name="arrow-ur" size={16} />} onClick={onOpen}>Открыть предпросмотр</Button>
      </div>
    </Panel>
  );
}

/* ── Изменения карточки услуги ────────────────────────────────────────── */

function RevisionsSection() {
  return (
    <Panel>
      <SectionHead title="Изменения карточки услуги" description="Согласуйте изменения регламента, тарифа и формы до применения к действующей карточке." />
      <div className="flex flex-col gap-4 p-4">
        {revisions.map((r, i) => <RevisionCard key={i} revision={r} />)}
      </div>
    </Panel>
  );
}

function RevisionCard({ revision: r }: { revision: Revision }) {
  return (
    <article className="flex flex-col gap-4 border border-line p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <b className="text-14 font-medium text-ink">{r.title}</b>
          <span className="text-13 text-ink-3">Автор: {r.author}</span>
        </div>
        <span className="text-13 text-ink-3">{r.state}</span>
      </div>
      <div className="grid grid-cols-2 items-start gap-3">
        <Payload title="Предыдущее значение" entries={r.previous} />
        <Payload title="Применённое значение" entries={r.applied} />
      </div>
    </article>
  );
}

function Payload({ title, entries }: { title: string; entries: RevisionEntry[] }) {
  return (
    <div className="self-stretch border border-line-in bg-bg p-3">
      <h4 className="text-13 font-medium text-ink">{title}</h4>
      <dl className="flex flex-col gap-2 pt-2">
        {entries.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[118px_minmax(0,1fr)] gap-2">
            <dt className="text-13 text-ink-3">{k}</dt>
            <dd className="break-words text-13 text-ink">{v ?? '—'}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ── История версий и статусов ────────────────────────────────────────── */

const historyTone = (s: HistoryStatus): Tone =>
  s === 'published' ? 'green' : s === 'review' ? 'blue' : 'gray';

function HistorySection({ currentVersion, onViewForm }: { currentVersion: number; onViewForm: (v: number) => void }) {
  return (
    <Panel>
      <SectionHead
        divider
        title="История версий и статусов"
        description="Переходы услуги в порядке, установленном серверным журналом."
        aside={
          <div className="flex shrink-0 flex-col items-end gap-3">
            <span className="text-13 text-ink-3">Записей: {history.length}</span>
            <Button size="sm" variant="secondary" aria-label={`Посмотреть форму версии ${currentVersion}`} onClick={() => onViewForm(currentVersion)}>
              Форма версии {currentVersion}
            </Button>
          </div>
        }
      />
      <ol className="px-4">
        {history.map((h, i) => (
          <li key={i} className="grid grid-cols-[12px_1fr] gap-3 border-t border-line-in py-4 first:border-t-0">
            <span className="mt-[5px] size-2.5 rounded-full border-2 border-blue bg-panel" />
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-3">
                <b className="text-14 font-medium text-ink">Версия {h.version}</b>
                <time className="text-12 text-ink-3">{h.at}</time>
              </div>
              <div className="flex h-9 items-center gap-2 pt-3">
                {h.from && (
                  <>
                    <StatusPill tone={historyTone(h.from)}>{historyStatusLabels[h.from]}</StatusPill>
                    <span aria-hidden className="text-13 text-ink-3">→</span>
                  </>
                )}
                <StatusPill tone={historyTone(h.to)}>{historyStatusLabels[h.to]}</StatusPill>
              </div>
              <dl className="grid grid-cols-[134px_1fr] gap-3 pt-3 text-13">
                <dt className="text-ink-3">Автор</dt>
                <dd className="text-ink">{h.author}</dd>
              </dl>
              <div className="flex justify-end pt-3">
                <Button size="sm" variant="secondary" onClick={() => onViewForm(h.version)}>Посмотреть форму</Button>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

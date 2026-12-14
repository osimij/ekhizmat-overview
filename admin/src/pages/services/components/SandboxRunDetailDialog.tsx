/** Figma 185:2 — Услуги — Отчёт тестового прогона (ServiceSandboxRunDetailDialog.tsx) */
import { Modal, StatusPill } from '@/components';
import { runReport, type SandboxRun } from '@/mocks/services/review';
import { ResultMark } from './Panel';

export function SandboxRunDetailDialog({ run, onClose }: { run: SandboxRun | null; onClose: () => void }) {
  const { target, stages } = runReport;
  return (
    <Modal
      open={run !== null}
      onClose={onClose}
      width={900}
      className="max-h-[calc(100vh-40px)] overflow-y-auto"
      title="Отчёт прогона песочницы"
      description="Просмотрите сохранённый сервером отчёт этого прогона."
    >
      {run && (
        <div className="flex flex-col gap-4">
          {/* ServiceSandboxTargetSummary */}
          <section className="flex flex-col gap-2 rounded-14 border border-line-in p-4">
            <b className="text-12 font-medium text-ink">Проверенная конфигурация</b>
            <p className="text-12 text-ink-3">Точный релиз</p>
            <dl className="flex flex-col gap-2">
              {([
                ['Идентификатор релиза', target.releaseId],
                ['Хеш манифеста', target.manifestDigest],
                ['Версия тарифа', target.tariffVersion],
                ['Отпечаток конфигурации', target.fingerprint],
              ] as const).map(([k, v]) => (
                <div key={k}>
                  <dt className="text-12 text-ink-3">{k}</dt>
                  <dd className="break-all font-mono text-11 text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="text-12 text-ink-3">Exact target не изменился во время прогона: {run.bundle}</p>
            <p className="text-12 text-ink-3">
              Сервер выбирает кандидата даже при 0%, иначе — базовый релиз. Каждая проверка выбирает конфигурацию заново; изменённая или неопубликованная версия услуги может дать предварительный отчёт.
            </p>
          </section>

          {/* Run summary */}
          <section className="grid grid-cols-[34px_1fr] gap-3 rounded-14 border border-line-in p-4">
            <ResultMark tone="ok" size={32} />
            <div className="flex flex-col gap-[5px]">
              <div className="flex items-center gap-2">
                <b className="text-14 font-medium text-ink">Эталонный сценарий</b>
                <StatusPill tone="green">Пройдено на момент запуска</StatusPill>
              </div>
              <p className="text-13 text-ink-2">
                Сценарий пройден для exact bundle {run.bundle}: форма, DMN (1) и процесс отработали на тестовом наборе
              </p>
              <time className="text-12 text-ink-3">{run.at}</time>
              <code className="font-mono text-11 text-ink-3">ID прогона: {run.id}</code>
            </div>
          </section>

          {/* ScenarioReport */}
          <section className="flex flex-col gap-3 rounded-14 border border-line-in p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="h3 text-ink">Отчёт эталонного сценария</h3>
                <p className="pt-[3px] text-12 text-ink-3">Сохранённые результаты этапов формы, правила и процесса.</p>
              </div>
              <span className="px-[9px] py-1 text-12 text-ink-2">Пройдено на момент запуска</span>
            </div>
            <ul className="grid grid-cols-3 gap-3">
              {stages.map((s) => (
                <li key={s.title} className="flex gap-3 rounded-14 border border-line-in bg-panel p-3">
                  <ResultMark tone={s.tone} size={28} />
                  <div className="flex min-w-0 flex-col gap-1">
                    <b className="text-13 font-medium text-ink">{s.title}</b>
                    <span className="text-12 text-ink-3">{s.result}</span>
                    <p className="text-12 text-ink-3">{s.detail}</p>
                    {s.code && <code className="break-words font-mono text-11 text-ink-2">{s.code}</code>}
                    {s.note && <small className="text-12 text-ink-3">{s.note}</small>}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <p className="text-center text-12 text-ink-3">
            Этот неизменяемый отчёт backend отражает только конфигурацию на момент прогона и не обновляется при изменении услуги.
          </p>
        </div>
      )}
    </Modal>
  );
}

// Figma 142:207 — DocumentTemplatePlaceholdersPanel («Проверка подстановок»)
import { useState, type ReactNode } from 'react';
import { Icon, Select } from '@/components';
import { cn } from '@/lib/cn';
import { contextContracts, knownDocumentPlaceholders, serverOwnedPlaceholders } from '@/mocks/templates/placeholders';
import type { DocumentTemplate } from '@/mocks/templates/types';
import { analyzePlaceholders } from '../lib/markup';
import { Disclosure, Notice, SectionCard, Tokens } from './ui';

export function PlaceholdersPanel({ template }: { template: DocumentTemplate }) {
  const [selected, setSelected] = useState<number | null>(null);
  const historical = [...template.versions].sort((a, b) => b.number - a.number).filter((v) => v.number !== template.currentVersion);
  const version = template.versions.find((v) => v.number === (selected ?? template.currentVersion))!;
  const report = analyzePlaceholders(version.body);
  const hasIssues = report.unknown.length + report.malformed.length > 0;
  const blocking = hasIssues && version.state !== 'PUBLISHED';
  const contract = contextContracts.find((c) => c.ref === template.contractRef);
  const formPlaceholders = report.declared.filter((n) => n.startsWith('form.'));
  const required = contract?.placeholders ?? [];

  return (
    <SectionCard
      title="Проверка подстановок"
      description="Проверяет имена подстановок во всех заполненных языках до согласования и публикации."
      aside={
        <label className="flex min-w-[190px] flex-col gap-1">
          <span className="text-12 text-ink-3">Редакция</span>
          <Select value={selected ?? ''} onChange={(e) => setSelected(e.target.value ? Number(e.target.value) : null)} className="[&>select]:font-medium">
            <option value="">Текущая редакция · v{template.currentVersion}</option>
            {historical.map((v) => <option key={v.number} value={v.number}>Версия {v.number}</option>)}
          </Select>
        </label>
      }
    >
      <div
        role="status"
        className={cn(
          'mt-4 flex items-center gap-3 rounded-14 bg-field-on-panel px-4 py-3 text-ink',
        )}
      >
        <Icon name={hasIssues ? 'info' : 'check'} size={20} className={cn('shrink-0', blocking ? 'text-red-solid' : hasIssues ? 'text-amber-glyph' : 'text-green-solid')} />
        <span className="min-w-0 flex-1">
          <b className="block text-14 font-medium">
            {blocking ? 'Ошибки подстановок блокируют публикацию' : hasIssues ? 'В опубликованной редакции изменился каталог подстановок' : 'Блокирующих ошибок подстановок нет'}
          </b>
          <small className="block pt-0.5 text-12">
            {blocking
              ? `Найдено неизвестных или некорректных записей: ${report.unknown.length + report.malformed.length}.`
              : hasIssues
                ? 'Это только предупреждение живой проверки. Оно не доказывает, что уже опубликованная редакция не работает.'
                : 'Все синтаксически корректные подстановки поддерживаются сервисом документов.'}
          </small>
        </span>
        <span className="text-12">Версия {version.number}</span>
      </div>

      {contract && (
        <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-14 border border-line-in px-4 py-3 text-13">
          <b className="font-medium text-ink">Контракт контекста</b>
          <code className="font-mono text-12 text-ink-2">{contract.ref}</code>
          <span className="text-12 text-ink-3">{contract.title}{contract.verificationPathTemplate ? ` · ${contract.verificationPathTemplate}` : ''}</span>
        </div>
      )}
      {formPlaceholders.length > 0 && !contract && (
        <Notice tone="warning" className="mt-3">Подстановки полей формы нельзя полностью проверить здесь. Сверьте точные имена полей в предпросмотре до согласования.</Notice>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Group title={`Объявленные подстановки · ${report.declared.length}`} description="Все синтаксически корректные имена из разметки на разных языках." empty="В этой редакции подстановки не объявлены." values={report.declared} />
        <div className="grid gap-3">
          <Group danger={report.unknown.length > 0} title={`Неизвестные имена · ${report.unknown.length}`} description="Корректно записанные имена, которые сервис документов не заполняет." empty="Неизвестных имён нет." values={report.unknown} />
          <Group danger={report.malformed.length > 0} title={`Некорректные фрагменты · ${report.malformed.length}`} description="Фрагменты в фигурных скобках, не соответствующие синтаксису подстановки." empty="Некорректных фрагментов нет." values={report.malformed} />
        </div>
      </div>

      <Disclosure size="sm" className="mt-3 rounded-14 border border-line-in px-4 py-3" summary={`Каталог поддерживаемых подстановок · ${knownDocumentPlaceholders.length}`}>
        <p className="pt-1 text-12 text-ink-3">Каталог получен из конфигурации backend и не зашит в панели.</p>
        <div className="pt-3">
          <Tokens
            values={knownDocumentPlaceholders}
            hint={(v): ReactNode => (
              <>
                {required.includes(v) && <small className="text-11 text-blue-ink">Обязательна в каждом обязательном языке</small>}
                {serverOwnedPlaceholders.includes(v) && <small className="text-11 text-ink-3">Значение подставит сервис документов</small>}
              </>
            )}
          />
        </div>
      </Disclosure>
    </SectionCard>
  );
}

function Group({ title, description, empty, values, danger }: { title: string; description: string; empty: string; values: string[]; danger?: boolean }) {
  return (
    <section className={cn('rounded-14 border p-4', danger ? 'border-red-solid/40 bg-bg' : 'border-line-in bg-bg')}>
      <h3 className="text-13 font-medium text-ink">{title}</h3>
      <p className="pt-1 text-12 text-ink-3">{description}</p>
      <div className="pt-3">
        {values.length ? <Tokens size="sm" values={values} /> : <span className="text-12 text-ink-3">{empty}</span>}
      </div>
    </section>
  );
}

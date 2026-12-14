// Figma 142:2 — Шаблоны / Карточка шаблона документа
import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button, ButtonLink, Icon, Page, StatusPill } from '@/components';
import { LANGS, type DocumentTemplate } from '@/mocks/templates/types';
import {
  documentStatusLabel, documentStatusTone, formatDate, langTitle, purposeLabel, scopeLabel, UNASSIGNED_HELP, versionStateLabel,
} from './lib/labels';
import { approvalAvailability, canEditDocument, canRender, canRetire, canReturnForRework, canSubmitReview, publicationAvailability } from './lib/permissions';
import { currentBody, useDocument } from './lib/store';
import { EyebrowHeader, MetaList, Notice, SectionCard, StateBlock, Tag } from './components/ui';
import { PlaceholdersPanel } from './components/PlaceholdersPanel';
import { EditTemplateDialog } from './components/EditTemplateDialog';
import { PreviewTemplateDialog } from './components/PreviewTemplateDialog';
import { RenderSampleDialog } from './components/RenderSampleDialog';
import { ApproveDialog, PublishDialog, RetireDialog, ReturnDialog, SubmitReviewDialog } from './components/LifecycleDialogs';

type DialogKey = 'edit' | 'preview' | 'render' | 'submit' | 'approve' | 'publish' | 'retire' | 'return';

export function DocumentTemplateDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const template = useDocument(id);
  const [dialog, setDialog] = useState<DialogKey | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const open = (key: DialogKey) => { setSuccess(null); setDialog(key); };
  const close = () => setDialog(null);
  const done = (message: string) => { setDialog(null); setSuccess(message); };

  return (
    <Page className="pt-6!">
      <Link to="/document-templates" className="inline-flex min-h-8 items-center gap-1.5 rounded-10 pr-2 text-13 text-ink-2 hover:text-ink">
        <Icon name="chev-l" size={15} />
        Реестр шаблонов документов
      </Link>

      {!template ? (
        <StateBlock title="Не удалось загрузить шаблон документа" description={`Шаблон документа ${id} не найден.`} />
      ) : (
        <>
          {success && <Notice tone="success" className="mt-2">{success}</Notice>}
          <div className="pt-0.5">
            <ButtonLink variant="secondary" to={`/document-templates/${encodeURIComponent(template.id)}/builder`}>Конструктор бланка</ButtonLink>
          </div>
          <DetailContent template={template} onOpen={open} />

          {dialog === 'edit' && <EditTemplateDialog open template={template} onClose={close} onSaved={done} />}
          {dialog === 'preview' && (
            <PreviewTemplateDialog open template={template} onClose={close} onEdit={canEditDocument(template) ? () => setDialog('edit') : undefined} />
          )}
          {dialog === 'render' && <RenderSampleDialog open template={template} onClose={close} />}
          {dialog === 'submit' && <SubmitReviewDialog open template={template} onClose={close} onDone={done} />}
          {dialog === 'approve' && <ApproveDialog open template={template} onClose={close} onDone={done} />}
          {dialog === 'publish' && <PublishDialog open template={template} onClose={close} onDone={done} />}
          {dialog === 'retire' && <RetireDialog open template={template} onClose={close} onDone={done} />}
          {dialog === 'return' && <ReturnDialog open template={template} onClose={close} onDone={done} />}
        </>
      )}
    </Page>
  );
}

function DetailContent({ template: t, onOpen }: { template: DocumentTemplate; onOpen: (k: DialogKey) => void }) {
  const approval = approvalAvailability(t);
  const publication = publicationAvailability(t);
  const body = currentBody(t);

  return (
    <>
      <div className="pt-4">
        <EyebrowHeader
          eyebrow="Результирующий документ"
          title={t.nameRu}
          subtitle={t.code}
          mono
          aside={
            <>
              <StatusPill tone={documentStatusTone(t.status)}>{documentStatusLabel[t.status]}</StatusPill>
              <Button size="sm" variant="secondary" onClick={() => onOpen('preview')}>Предпросмотр</Button>
              {canRender(t) && <Button size="sm" variant="secondary" onClick={() => onOpen('render')}>Создать образец</Button>}
              {canEditDocument(t) && <Button size="sm" variant="secondary" onClick={() => onOpen('edit')}>Изменить шаблон</Button>}
              {canSubmitReview(t) && <Button size="sm" onClick={() => onOpen('submit')}>Отправить на согласование</Button>}
              {canReturnForRework(t) && <Button size="sm" variant="secondary" onClick={() => onOpen('return')}>Вернуть на доработку</Button>}
              {approval.visible && (
                <BlockedAction note={approval.blocked ? 'Вашу редакцию должен согласовать другой сотрудник.' : null}>
                  <Button size="sm" disabled={approval.blocked} onClick={() => onOpen('approve')}>Согласовать редакцию</Button>
                </BlockedAction>
              )}
              {publication.visible && (
                <BlockedAction note={publication.blocked ? 'Вашу редакцию должен опубликовать другой сотрудник.' : null}>
                  <Button size="sm" disabled={publication.blocked} onClick={() => onOpen('publish')}>Опубликовать редакцию</Button>
                </BlockedAction>
              )}
              {canRetire(t) && <Button size="sm" variant="danger-soft" onClick={() => onOpen('retire')}>Вывести из эксплуатации</Button>}
            </>
          }
        />
      </div>

      <Notice className="mt-5 text-ink-2">Разметка шаблона показана как безопасный исходный текст и не выполняется в панели администратора.</Notice>

      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] items-start gap-4 pt-4">
        <div className="flex min-w-0 flex-col gap-4">
          <SectionCard
            title="Разметка текущей редакции"
            description="Карточка содержит разметку только текущей редакции."
            aside={<Tag className="px-[9px] py-1.5">{versionStateLabel[t.currentVersionState]}</Tag>}
          >
            <div className="flex flex-col gap-4 pt-4">
              {LANGS.map((l) => (
                <section key={l}>
                  <h3 className="text-13 font-medium text-ink">{langTitle[l]}</h3>
                  {body[l] ? (
                    <pre className="mt-2 max-h-[320px] overflow-auto rounded-14 border border-line-in bg-bg p-4 font-mono text-12 leading-5 text-ink">
                      <code>{body[l]}</code>
                    </pre>
                  ) : (
                    <p className="mt-2 rounded-14 bg-field p-4 text-13 text-ink-3">Для этого языка разметка не заполнена.</p>
                  )}
                </section>
              ))}
            </div>
          </SectionCard>

          <PlaceholdersPanel template={t} />

          <SectionCard title="История версий">
            <ol className="flex flex-col gap-2 pt-4">
              {[...t.versions].sort((a, b) => b.number - a.number).map((v) => (
                <li key={v.number} className="rounded-14 border border-line-in p-4">
                  <div className="flex items-start justify-between gap-3 pb-2">
                    <div>
                      <b className="block text-14 font-medium text-ink">Версия {v.number}</b>
                      <span className="text-12 text-ink-3">{versionStateLabel[v.state]}</span>
                    </div>
                    <span className="text-12 text-ink-3">{v.locales.map((l) => l.toUpperCase()).join(' · ')}</span>
                  </div>
                  <MetaList rows={[
                    { label: 'Автор', value: v.author },
                    { label: 'Редакция создана', value: formatDate(v.createdAt) ?? 'Недоступно' },
                    { label: 'Опубликована', value: formatDate(v.publishedAt) ?? 'Не опубликован' },
                  ]} />
                  {v.reworkComment && (
                    <div className="mt-2 rounded-14 bg-field-on-panel p-3 text-13">
                      <b className="flex items-center gap-1.5 font-medium text-ink"><span aria-hidden className="size-1.5 rounded-full bg-amber-solid" />Комментарий к доработке</b>
                      <p className="pt-1 text-ink-2">{v.reworkComment}</p>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </SectionCard>
        </div>

        <aside className="sticky top-[72px]">
          <SectionCard title="Метаданные шаблона">
            <MetaList
              className="pt-3"
              rows={[
                { label: 'Идентификатор шаблона', value: t.id },
                { label: 'Назначение документа', value: t.purpose ? purposeLabel[t.purpose] : UNASSIGNED_HELP },
                { label: 'Область назначения', value: t.scope ? scopeLabel[t.scope] : 'Недоступно' },
                { label: 'Ключ назначения', value: t.assignmentKey ?? 'Недоступно' },
                ...(t.status === 'ARCHIVED'
                  ? [{
                    label: 'Историческая печать',
                    value: t.historicalRenderAllowed
                      ? 'Закреплённые опубликованные версии можно печатать. Этот архив нельзя выбрать для нового назначения или восстановления привязки.'
                      : 'Историческая печать запрещена. Повторное архивирование её не разрешит. Существующие PDF доступны по отдельным правилам скачивания.',
                  }]
                  : []),
                { label: 'Владелец', value: t.shared ? 'Общий шаблон платформы' : t.agencyCode ?? 'Недоступно' },
                { label: 'Привязка к услуге', value: t.purpose && t.resultType ? `${t.resultType}${t.serviceId ? ` · ${t.serviceId}` : ''}` : 'Не привязан к услуге' },
                { label: 'Контракт контекста', value: t.contractRef ?? 'Недоступно' },
                { label: 'Текущая версия', value: t.currentVersion },
                { label: 'Состояние текущей редакции', value: versionStateLabel[t.currentVersionState] },
                { label: 'Последняя опубликованная версия', value: t.lastPublishedVersion ?? 'Не опубликован' },
                { label: 'Оптимистическая блокировка', value: t.optLock },
                { label: 'Создан', value: formatDate(t.createdAt) ?? 'Недоступно' },
                { label: 'Обновлён', value: formatDate(t.updatedAt) ?? 'Недоступно' },
              ]}
            />
          </SectionCard>
        </aside>
      </div>
    </>
  );
}

function BlockedAction({ note, children }: { note: string | null; children: ReactNode }) {
  return (
    <span className="flex flex-col items-end gap-1">
      {children}
      {note && <span role="note" className="max-w-[220px] text-right text-12 text-ink-3">{note}</span>}
    </span>
  );
}

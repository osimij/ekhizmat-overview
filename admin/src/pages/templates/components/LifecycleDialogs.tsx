// Figma 184:467 — Модалки / Шаблоны — Отправить на согласование (Dialog).
// Approve / publish / retire / return-for-rework exist only in code; they reuse the same 420px layout.
import { useState, type ReactNode } from 'react';
import { Button, Modal, Textarea } from '@/components';
import { cn } from '@/lib/cn';
import { REWORK_COMMENT_MAX } from '@/mocks/templates/documentTemplates';
import type { DocumentTemplate } from '@/mocks/templates/types';
import { lifecycleStateLabel } from '../lib/labels';
import { currentVersionOf, documentActions } from '../lib/store';
import { FormField, Notice } from './ui';

/** Port of DocumentTemplateLifecycleDialog: summary list, amber notice, optional body, Отмена + confirm. */
export function LifecycleDialog({
  open, onClose, onConfirm, title, description, summary, notice, confirmLabel, danger, blockingMessage, children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  summary: { label: string; value: ReactNode }[];
  notice: string;
  confirmLabel: string;
  danger?: boolean;
  blockingMessage?: string | null;
  children?: ReactNode;
}) {
  return (
    <Modal open={open} onClose={onClose} width={420} title={title} description={description}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => { e.preventDefault(); if (!blockingMessage) onConfirm(); }}
      >
        <dl className="flex flex-col gap-1.5 rounded-14 bg-field px-4 py-3 text-13">
          {summary.map((row) => (
            <div key={row.label} className="flex items-start justify-between gap-4">
              <dt className="text-ink-3">{row.label}</dt>
              <dd className="break-all text-right text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>
        <Notice tone="warning">{notice}</Notice>
        {children}
        {blockingMessage && <Notice tone="error">{blockingMessage}</Notice>}
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose} className="h-auto! min-h-8 px-4">Отмена</Button>
          <Button
            type="submit"
            variant={danger ? 'danger' : 'primary'}
            disabled={Boolean(blockingMessage)}
            className="h-auto! min-h-8 flex-1 whitespace-normal! py-1.5"
          >
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

type Props = { template: DocumentTemplate; open: boolean; onClose: () => void; onDone: (message: string) => void };

export function SubmitReviewDialog({ template, open, onClose, onDone }: Props) {
  const body = currentVersionOf(template).body;
  const hasMarkup = Boolean(body.tg?.trim() || body.ru?.trim() || body.en?.trim());
  return (
    <LifecycleDialog
      open={open}
      onClose={onClose}
      title="Отправить шаблон документа на согласование"
      description="Отправьте текущую черновую редакцию согласующему. Окончательные проверки состояния и разметки выполняет backend."
      summary={[
        { label: 'Шаблон', value: template.code },
        { label: 'Редакция', value: `Версия ${template.currentVersion} · Черновик` },
      ]}
      notice="После отправки разметку нельзя будет изменять, пока согласующий не вернёт редакцию на доработку."
      blockingMessage={hasMarkup ? null : 'Перед отправкой добавьте разметку хотя бы на одном языке.'}
      confirmLabel="Отправить на согласование"
      onConfirm={() => { documentActions.submitReview(template.id); onDone('Шаблон документа отправлен на согласование.'); }}
    />
  );
}

export function ApproveDialog({ template, open, onClose, onDone }: Props) {
  return (
    <LifecycleDialog
      open={open}
      onClose={onClose}
      title="Согласовать редакцию шаблона документа"
      description="Подтвердите, что текущая редакция прошла проверку. Согласование не публикует шаблон."
      summary={[
        { label: 'Шаблон', value: template.code },
        { label: 'Редакция', value: `Версия ${template.currentVersion} · На согласовании` },
        { label: 'Автор редакции', value: currentVersionOf(template).author },
      ]}
      notice="Редакция перейдёт в состояние «Согласована». Для использования при выдаче документов публикатор должен опубликовать её отдельно."
      confirmLabel="Согласовать редакцию"
      onConfirm={() => { documentActions.approve(template.id); onDone('Редакция шаблона документа согласована.'); }}
    />
  );
}

export function PublishDialog({ template, open, onClose, onDone }: Props) {
  const v = currentVersionOf(template);
  const missingRequired = !v.body.tg?.trim() || !v.body.ru?.trim();
  return (
    <LifecycleDialog
      open={open}
      onClose={onClose}
      title="Опубликовать редакцию шаблона документа"
      description="Сделайте согласованную редакцию действующей для выдачи документов после повторной проверки языков, подстановок и безопасности разметки на backend."
      summary={[
        { label: 'Шаблон', value: template.code },
        { label: 'Редакция', value: `Версия ${template.currentVersion} · Согласована` },
        { label: 'Автор редакции', value: v.author },
        { label: 'Согласовал', value: v.approvedBy ?? 'Недоступно' },
      ]}
      notice="Публикация делает редакцию доступной для нового подбора шаблона. Существующие релизы услуг сохраняют закреплённые версии; публикация сама по себе не меняет привязки релиза и rollout."
      blockingMessage={missingRequired ? `Редакция не прошла проверки публикации. Отсутствует обязательный перевод: ${!v.body.tg?.trim() ? 'таджикский' : 'русский'}` : null}
      confirmLabel="Опубликовать редакцию"
      onConfirm={() => {
        documentActions.publish(template.id);
        const missingEn = !v.body.en?.trim();
        onDone(missingEn ? 'Редакция шаблона документа опубликована. Опубликовано без необязательных переводов: английский.' : 'Редакция шаблона документа опубликована.');
      }}
    />
  );
}

export function RetireDialog({ template, open, onClose, onDone }: Props) {
  return (
    <LifecycleDialog
      open={open}
      onClose={onClose}
      danger
      title="Вывести шаблон документа из эксплуатации"
      description="Запретите использовать этот шаблон при выдаче документов и навсегда переведите его в режим только для чтения."
      summary={[
        { label: 'Шаблон', value: template.code },
        { label: 'Текущая редакция', value: `Версия ${template.currentVersion}` },
        { label: 'Текущее состояние', value: lifecycleStateLabel[template.currentVersionState] },
      ]}
      notice={`Это действие необратимо. Код «${template.code}» остаётся занят, но активное назначение освобождается. Новое архивирование разрешает историческую печать закреплённых опубликованных версий. Повторное архивирование не снимает запрет печати у старых архивов. Существующие PDF не отзываются; без активной замены новый подбор шаблона недоступен.`}
      confirmLabel="Вывести из эксплуатации"
      onConfirm={() => {
        documentActions.retire(template.id);
        onDone('Шаблон архивирован и доступен только для чтения. Активное назначение освобождено. Проверьте историческую печать в карточке; существующие PDF не отзываются.');
      }}
    />
  );
}

export function ReturnDialog({ template, open, onClose, onDone }: Props) {
  const [comment, setComment] = useState('');
  const [touched, setTouched] = useState(false);
  const trimmed = comment.trim();
  const error = !trimmed ? 'Введите комментарий для доработки.' : comment.length > REWORK_COMMENT_MAX ? `Комментарий не должен превышать ${REWORK_COMMENT_MAX} символов.` : null;
  return (
    <LifecycleDialog
      open={open}
      onClose={onClose}
      danger
      title="Вернуть редакцию шаблона документа на доработку"
      description="Верните текущую редакцию автору с обязательным и понятным комментарием."
      summary={[
        { label: 'Шаблон', value: template.code },
        { label: 'Редакция', value: `Версия ${template.currentVersion}` },
        { label: 'Текущее состояние', value: lifecycleStateLabel[template.currentVersionState] },
        { label: 'Автор редакции', value: currentVersionOf(template).author },
      ]}
      notice="Редакция вернётся в состояние «Черновик», согласование будет снято, а комментарий увидит автор. Опубликованная редакция, если она есть, продолжит действовать."
      blockingMessage={touched && error ? 'Перед продолжением добавьте корректный комментарий.' : null}
      confirmLabel="Вернуть на доработку"
      onConfirm={() => {
        setTouched(true);
        if (error) return;
        documentActions.returnForRework(template.id, trimmed);
        onDone('Редакция шаблона документа возвращена на доработку.');
      }}
    >
      <FormField label="Комментарий для доработки" error={touched ? error : undefined} hint={`${comment.length} из ${REWORK_COMMENT_MAX} символов`}>
        {(id) => (
          <Textarea
            id={id}
            autoFocus
            aria-required
            maxLength={REWORK_COMMENT_MAX}
            placeholder="Чётко опишите, что автору необходимо исправить"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className={cn('min-h-[104px] text-14', touched && error && 'ring-2 ring-red-ink')}
          />
        )}
      </FormField>
    </LifecycleDialog>
  );
}

// Figma 139:2 — Шаблоны / Новый шаблон уведомления (/notification-templates/new)
// Figma 140:2 — Шаблоны / Редактор шаблона уведомления (/notification-templates/:id)
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTopBar } from '@/layout/shell';
import { Button, ButtonLink, Page, Select, StatusPill, Textarea } from '@/components';
import { cn } from '@/lib/cn';
import { DELIVERED_NOTIFICATION_CODES } from '@/mocks/templates/notificationTemplates';
import { notificationPlaceholders } from '@/mocks/templates/placeholders';
import {
  LANGS, NOTIFICATION_CHANNELS, type Lang, type LocalizedTexts, type NotificationChannel, type NotificationTemplate,
} from '@/mocks/templates/types';
import { channelLabel, notificationStatusLabel, notificationTone } from './lib/labels';
import { previewNotification, type NotificationPreview } from './lib/markup';
import { notificationActions, useNotification } from './lib/store';
import { EyebrowHeader, FormField, LanguageTabs, MetaList, Notice, SectionCard, StateBlock, Tag, Tokens } from './components/ui';

const CODE_PATTERN = /^[a-z][a-z0-9]*(\.[a-z0-9-]+)+$/;
const EMPTY_TEXTS: LocalizedTexts = { tg: null, ru: null, en: null };
const MY_AGENCY = 'mvd';
type Feedback = { tone: 'error' | 'success' | 'warning'; message: string } | null;

export function NotificationTemplateEditorPage() {
  const { id } = useParams<{ id: string }>();
  const template = useNotification(id);
  const isNew = !id;

  if (!isNew && !template) {
    return (
      <Page>
        <StateBlock
          title="Шаблон уведомления не найден"
          description={`Шаблон уведомления ${id} не существует или находится вне вашей области доступа.`}
          action={<ButtonLink to="/notification-templates" variant="secondary">Реестр шаблонов</ButtonLink>}
        />
      </Page>
    );
  }
  // Re-mount the form when another template is opened (or after «Создать черновик» navigates).
  return <Editor key={template?.id ?? 'new'} template={template} />;
}

function Editor({ template }: { template: NotificationTemplate | undefined }) {
  const navigate = useNavigate();
  const isNew = !template;
  // Figma 140:2: the top bar shows the template code after the back link.
  useTopBar({ title: template?.code });
  const [code, setCode] = useState<string>(template?.code ?? DELIVERED_NOTIFICATION_CODES[0]);
  const [channel, setChannel] = useState<NotificationChannel>(template?.channel ?? 'REALTIME');
  const [description, setDescription] = useState(template?.description ?? '');
  const [texts, setTexts] = useState<LocalizedTexts>(template?.texts ?? EMPTY_TEXTS);
  const [lang, setLang] = useState<Lang>('ru');
  const [sampleData, setSampleData] = useState('{\n  "applicationId": "A-1"\n}');
  const [preview, setPreview] = useState<NotificationPreview | null>(null);
  const [returnComment, setReturnComment] = useState('');
  const [feedback, setFeedback] = useState<Feedback>(null);


  const status = template?.status;
  const canEditTexts = isNew || status === 'DRAFT' || status === 'PUBLISHED';
  const neutral = channel === 'SMS' || channel === 'PUSH';
  const delivered = (DELIVERED_NOTIFICATION_CODES as readonly string[]).includes(code);
  const platformOwned = template ? template.agencyCode === null : true;

  function validate(): string[] {
    const errors: string[] = [];
    if (!CODE_PATTERN.test(code)) errors.push('Выберите допустимый доставляемый код события.');
    if (description.length > 512) errors.push('Описание не должно превышать 512 символов.');
    for (const l of LANGS) if ((texts[l]?.length ?? 0) > 4000) errors.push(`Текст ${l.toUpperCase()} не должен превышать 4 000 символов.`);
    return errors;
  }

  function create() {
    const errors = validate();
    if (errors.length) { setFeedback({ tone: 'error', message: errors.join(' ') }); return; }
    const newId = notificationActions.create({ code, channel, description: description.trim() || null, texts });
    navigate(`/notification-templates/${encodeURIComponent(newId)}`, { replace: true });
  }

  function save() {
    if (!template) return;
    const errors = validate();
    if (errors.length) { setFeedback({ tone: 'error', message: errors.join(' ') }); return; }
    const changed: Partial<LocalizedTexts> = {};
    if (canEditTexts) for (const l of LANGS) {
      const next = texts[l]?.trim() ?? '';
      if (next && next !== (template.texts[l]?.trim() ?? '')) changed[l] = next;
    }
    const descriptionChanged = (template.description ?? '') !== description.trim();
    if (!descriptionChanged && Object.keys(changed).length === 0) {
      setFeedback({ tone: 'warning', message: 'Нет изменений для сохранения.' });
      return;
    }
    setFeedback({ tone: 'success', message: 'Изменения сохранены.' });
    notificationActions.save(template.id, {
      ...(descriptionChanged ? { description: description.trim() || null } : {}),
      ...(Object.keys(changed).length ? { texts: changed } : {}),
    });
  }

  const successText = { submit: 'Шаблон отправлен на проверку.', approve: 'Шаблон одобрен.', publish: 'Шаблон опубликован.', return: 'Шаблон возвращён в черновик.' };
  function lifecycle(action: 'submit' | 'approve' | 'publish' | 'return') {
    if (!template) return;
    notificationActions.lifecycle(template.id, action, returnComment.trim() || null);
    setFeedback({ tone: 'success', message: successText[action] });
    setReturnComment('');
  }

  function runPreview() {
    let sample: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(sampleData || '{}');
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
      sample = parsed as Record<string, unknown>;
    } catch {
      setFeedback({ tone: 'error', message: 'Тестовые данные должны быть корректным объектом JSON.' });
      return;
    }
    setFeedback(null);
    setPreview(previewNotification(texts, channel, sample));
  }

  const owner = template && (template.agencyCode === null ? 'Платформа' : template.agencyCode === MY_AGENCY ? `Моё ведомство · ${template.agencyCode}` : `Ведомство · ${template.agencyCode}`);
  const missingRequired = !texts.tg?.trim() || !texts.ru?.trim();

  return (
    <Page className="pt-6!">
      <EyebrowHeader
        eyebrow="Доставка уведомлений"
        title={isNew ? 'Новый шаблон уведомления' : template.code}
        subtitle={isNew
          ? 'Создайте черновик для одного из кодов событий, которые платформа уже доставляет.'
          : 'Редактируйте содержимое, запускайте серверный предпросмотр и проводите редакцию через проверку и публикацию.'}
        aside={template && <StatusPill tone={notificationTone(template.status)}>{notificationStatusLabel[template.status]}</StatusPill>}
      />

      {feedback && (
        <Notice tone={feedback.tone === 'warning' ? 'warning' : feedback.tone} className="mt-4">{feedback.message}</Notice>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)_404px] items-start gap-4 pt-5">
        <div className="flex min-w-0 flex-col gap-4">
          <SectionCard
            title="Определение шаблона"
            description="Код события и канал образуют стабильный контракт доставки."
            aside={owner && <Tag>{owner}</Tag>}
          >
            <div className="grid grid-cols-2 gap-4 pt-5">
              <FormField label="Доставляемый код события" hint="Предлагаются только коды событий, которые платформа уже обрабатывает.">
                {(fid) => isNew ? (
                  <Select id={fid} value={code} onChange={(e) => setCode(e.target.value)} className="[&>select]:font-medium">
                    {DELIVERED_NOTIFICATION_CODES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </Select>
                ) : (
                  <input id={fid} disabled value={code} className="h-9 w-full truncate rounded-10 bg-field px-3 text-13 font-medium text-ink opacity-55" />
                )}
              </FormField>
              <FormField
                label="Канал доставки"
                hint={neutral ? 'Текст SMS и push может использовать только нейтральные подстановки.' : 'Этот канал может использовать разрешённые персональные подстановки.'}
              >
                {(fid) => (
                  <Select id={fid} value={channel} disabled={!isNew} onChange={(e) => setChannel(e.target.value as NotificationChannel)} className="[&>select]:font-medium [&>select]:disabled:opacity-100">
                    {NOTIFICATION_CHANNELS.map((c) => <option key={c} value={c}>{channelLabel[c]}</option>)}
                  </Select>
                )}
              </FormField>
              <FormField label="Внутреннее описание" hint={`${description.length}/512`} className="col-span-2">
                {(fid) => (
                  <Textarea
                    id={fid}
                    maxLength={512}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Опишите, когда используется этот шаблон"
                    className="min-h-[104px] font-medium"
                  />
                )}
              </FormField>
            </div>
            <Notice className="mt-4 text-ink-2">
              {platformOwned && delivered
                ? 'Это доставляемое событие платформы. Изменять его может только администратор услуг.'
                : `Шаблон принадлежит ведомству ${template?.agencyCode ?? MY_AGENCY}.`}
            </Notice>
          </SectionCard>

          <SectionCard
            title="Локализованное сообщение"
            description="Для публикации обязательны таджикский и русский; английский остаётся необязательным."
            aside={<LanguageTabs value={lang} onChange={setLang} label="Язык сообщения" />}
          >
            <div className="flex flex-col gap-2 pt-5">
              {status === 'PUBLISHED' && (
                <Notice tone="warning">Сохранение текста создаст черновик версии {template!.currentVersion + 1}; опубликованная версия останется активной.</Notice>
              )}
              {template && !canEditTexts && (
                <Notice tone="warning">Перед изменением текста верните эту редакцию в черновик.</Notice>
              )}
              <FormField label={`Текст сообщения · ${lang.toUpperCase()}`} hint={`${texts[lang]?.length ?? 0}/4000`}>
                {(fid) => (
                  <Textarea
                    id={fid}
                    maxLength={4000}
                    disabled={!canEditTexts}
                    value={texts[lang] ?? ''}
                    onChange={(e) => setTexts((cur) => ({ ...cur, [lang]: e.target.value }))}
                    placeholder="Введите текст уведомления"
                    className="min-h-[180px] font-mono text-12 leading-5 disabled:opacity-55"
                  />
                )}
              </FormField>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {LANGS.map((l) => {
                const filled = Boolean(texts[l]?.trim());
                return (
                  <StatusPill key={l} tone={filled ? 'green' : 'amber'}>
                    {l.toUpperCase()}: {filled ? 'заполнено' : 'не заполнено'}
                  </StatusPill>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="text-16 font-medium text-ink">{isNew ? 'Создать черновик' : 'Сохранить изменения'}</h2>
              <p className="pt-1 text-13 text-ink">
                {isNew ? 'Черновик независим и проходит проверку и публикацию в этой библиотеке.' : 'Обновляются только описание и доступные тексты локалей.'}
              </p>
            </div>
            {isNew ? <Button onClick={create}>Создать черновик</Button> : <Button variant="secondary" onClick={save}>Сохранить изменения</Button>}
          </SectionCard>

          {template && (
            <SectionCard title="Проверка и публикация" description="Проводите текущую редакцию по жизненному циклу, управляемому сервером.">
              <div className="flex flex-col items-start gap-3 pt-5">
                {template.status === 'DRAFT' && <Button onClick={() => lifecycle('submit')}>Отправить на проверку</Button>}
                {template.status === 'IN_REVIEW' && (
                  <>
                    <Button onClick={() => lifecycle('approve')}>Одобрить</Button>
                    <ReturnControl comment={returnComment} onChange={setReturnComment} onReturn={() => lifecycle('return')} />
                  </>
                )}
                {template.status === 'APPROVED' && (
                  <>
                    <Button disabled={missingRequired} onClick={() => lifecycle('publish')}>Опубликовать</Button>
                    <ReturnControl comment={returnComment} onChange={setReturnComment} onReturn={() => lifecycle('return')} />
                    {missingRequired && <p className="text-13 text-red-ink">Перед публикацией заполните таджикский и русский тексты.</p>}
                  </>
                )}
                {template.status === 'PUBLISHED' && (
                  <p className="text-13 text-ink-3">Эта версия опубликована. Изменение текста создаст новую черновую редакцию.</p>
                )}
              </div>
            </SectionCard>
          )}
        </div>

        {template && (
          <aside className="sticky top-[72px] flex flex-col gap-4">
            <SectionCard
              title="Серверный предпросмотр"
              description="Подставьте тестовые данные и проверьте политику подстановок до проверки."
              aside={<Button size="sm" variant="secondary" onClick={runPreview}>Запустить</Button>}
            >
              <div className="pt-5">
                <FormField label="Тестовые данные JSON">
                  {(fid) => (
                    <Textarea id={fid} spellCheck={false} value={sampleData} onChange={(e) => setSampleData(e.target.value)} className="min-h-[120px] font-mono text-12 leading-5" />
                  )}
                </FormField>
              </div>
              {preview && (
                <PreviewResult
                  preview={preview}
                  lang={lang}
                  neutral={neutral}
                  onInsert={(name) => setTexts((cur) => ({ ...cur, [lang]: `${cur[lang] ?? ''}{${name}}` }))}
                />
              )}
            </SectionCard>

            <SectionCard title="Метаданные редакции">
              <MetaList
                className="pt-3"
                rows={[
                  { label: 'Текущая версия', value: template.currentVersion },
                  { label: 'Опубликованная версия', value: template.lastPublishedVersion ?? '—' },
                  { label: 'Оптимистическая блокировка', value: template.optLock },
                  { label: 'Автор', value: template.author ?? '—' },
                  { label: 'Отправил на проверку', value: template.submittedBy ?? '—' },
                  { label: 'Одобрил', value: template.approvedBy ?? '—' },
                  { label: 'Опубликовал', value: template.publishedBy ?? '—' },
                ]}
              />
              {template.reviewComment && (
                <div className="mt-3 rounded-14 bg-field-on-panel p-3 text-13">
                  <b className="flex items-center gap-1.5 font-medium"><span aria-hidden className="size-1.5 rounded-full bg-amber-solid" />Комментарий проверки</b>
                  <p className="pt-1 text-ink-2">{template.reviewComment}</p>
                </div>
              )}
            </SectionCard>

            <SectionCard title="История версий">
              <ol className="flex flex-col gap-2 pt-3">
                {[...template.versions].sort((a, b) => b.number - a.number).map((v) => (
                  <li key={v.number} className="rounded-14 border border-line-in p-3">
                    <div className="flex items-start justify-between gap-3">
                      <b className="text-14 font-medium text-ink">Версия {v.number}</b>
                      <span className="text-12 text-ink-3">{notificationStatusLabel[v.status]}</span>
                    </div>
                    <small className="text-12 text-ink-3">{v.updatedAt ?? '—'}</small>
                  </li>
                ))}
              </ol>
            </SectionCard>
          </aside>
        )}
      </div>
    </Page>
  );
}

function ReturnControl({ comment, onChange, onReturn }: { comment: string; onChange: (v: string) => void; onReturn: () => void }) {
  return (
    <div className="flex w-full flex-col gap-2">
      <Textarea
        aria-label="Комментарий проверки (необязательно)"
        placeholder="Комментарий проверки (необязательно)"
        maxLength={1024}
        value={comment}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-[88px]"
      />
      <Button variant="secondary" onClick={onReturn} className="self-start">Вернуть в черновик</Button>
    </div>
  );
}

function PreviewResult({ preview, lang, neutral, onInsert }: { preview: NotificationPreview; lang: Lang; neutral: boolean; onInsert: (name: string) => void }) {
  const notices: { tone: 'error' | 'warning'; title: string; values: string[] }[] = [
    { tone: 'error', title: 'Неизвестные подстановки', values: preview.unknown },
    { tone: 'error', title: 'Заблокировано для этого канала', values: preview.neutralBlocked },
    { tone: 'warning', title: 'Подстановки персональных данных', values: preview.personalData },
    { tone: 'warning', title: 'Отсутствующие языки', values: preview.missingLanguages.map((l) => l.toUpperCase()) },
  ];
  return (
    <div className="flex flex-col gap-3 pt-4">
      <div className="rounded-14 border border-line-in bg-bg p-3">
        <span className="text-12 text-ink-3">Сформированный текст · {lang.toUpperCase()}</span>
        <p className="whitespace-pre-wrap pt-1 text-14 text-ink">{preview.rendered[lang] ?? 'Текст для этого языка отсутствует.'}</p>
      </div>
      {notices.filter((n) => n.values.length > 0).map((n) => (
        <div key={n.title} className="rounded-14 bg-field-on-panel p-3 text-13 text-ink-2">
          <b className={cn('font-medium', n.tone === 'error' ? 'text-red-ink' : 'text-amber')}>{n.title}</b>
          <p className="pt-0.5 font-mono text-12">{n.values.join(', ')}</p>
        </div>
      ))}
      <div>
        <b className="text-13 font-medium text-ink">Разрешённые подстановки</b>
        <div className="pt-2">
          <Tokens
            size="sm"
            values={notificationPlaceholders.map((p) => p.name)}
            onPick={onInsert}
            disabled={(name) => neutral && Boolean(notificationPlaceholders.find((p) => p.name === name)?.personal)}
            hint={(name) => {
              const meta = notificationPlaceholders.find((p) => p.name === name);
              return meta?.personal ? <small className="text-11 text-amber">PII</small> : null;
            }}
          />
        </div>
      </div>
    </div>
  );
}

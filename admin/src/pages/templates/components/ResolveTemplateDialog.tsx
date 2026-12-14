// Figma 180:1008 — Модалки / Шаблоны — Проверить действующий шаблон (Dialog)
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button, Icon, Input, Modal, Select, StatusPill } from '@/components';
import { LANGS, type Lang, type Purpose, type Scope } from '@/mocks/templates/types';
import { formatDate, langLower } from '../lib/labels';
import { analyzePlaceholders } from '../lib/markup';
import { useTemplatesState } from '../lib/store';
import { AssignmentFields } from './AssignmentFields';
import { FormField, MetaList, Notice, Tokens } from './ui';

type Outcome =
  | { kind: 'error'; title: string; description: string }
  | { kind: 'ok'; id: string; code: string; version: number; lang: Lang; fallback: boolean; publishedAt: string | null; placeholders: string[]; body: string; digest: string };

export function ResolveTemplateDialog({ open, onClose, initialServiceId }: { open: boolean; onClose: () => void; initialServiceId: string }) {
  return open ? <ResolveForm onClose={onClose} initialServiceId={initialServiceId} /> : null;
}

function ResolveForm({ onClose, initialServiceId }: { onClose: () => void; initialServiceId: string }) {
  const { documents } = useTemplatesState();
  const [purpose, setPurpose] = useState<Purpose | ''>('SERVICE_RESULT');
  const [scope, setScope] = useState<Scope | ''>('SERVICE');
  const [address, setAddress] = useState(initialServiceId);
  const [lang, setLang] = useState<Lang>('ru');
  const [invalid, setInvalid] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const needsAddress = scope === 'SERVICE' || scope === 'AGENCY';

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!purpose || !scope || (needsAddress && !address.trim())) { setInvalid(true); setOutcome(null); return; }
    const match = documents.find((t) =>
      t.status === 'PUBLISHED' && t.purpose === purpose && t.scope === scope &&
      (scope !== 'SERVICE' || t.serviceId === address.trim()) &&
      (scope !== 'AGENCY' || t.agencyCode === address.trim()));
    if (!match) {
      const inactive = documents.some((t) => t.purpose === purpose && t.scope === scope && (scope !== 'SERVICE' || t.serviceId === address.trim()));
      setOutcome(inactive
        ? { kind: 'error', title: 'Выдача документа заблокирована', description: 'Шаблон настроен, но не опубликован или выведен из эксплуатации. Выдача не сможет сформировать документ.' }
        : { kind: 'error', title: 'Шаблон не настроен', description: 'Для этого назначения опубликованный шаблон не найден.' });
      return;
    }
    const published = match.versions.find((v) => v.number === match.lastPublishedVersion)!;
    const actual: Lang = published.body[lang] ? lang : published.body.tg ? 'tg' : 'ru';
    setOutcome({
      kind: 'ok', id: match.id, code: match.code, version: published.number, lang: actual, fallback: actual !== lang,
      publishedAt: published.publishedAt, placeholders: analyzePlaceholders(published.body).declared,
      body: published.body[actual] ?? '', digest: `sha256:${match.id.replace(/-/g, '').slice(0, 24)}…`,
    });
  }

  const reset = () => { setOutcome(null); setInvalid(false); };

  return (
    <Modal
      open
      onClose={onClose}
      width={900}
      title="Действующий опубликованный шаблон"
      description="Найдите опубликованный шаблон по назначению, области и соответствующей услуге или ведомству."
      className="max-h-[calc(100vh-48px)] overflow-y-auto"
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <AssignmentFields
          purpose={purpose}
          scope={scope}
          invalid={invalid}
          onChange={(field, value) => {
            if (field === 'purpose') { setPurpose(value as Purpose | ''); setScope(value === 'PAYMENT_RECEIPT' || value === 'PACKAGE_RECEIPT' ? '' : value ? 'SERVICE' : ''); }
            else setScope(value as Scope);
            setAddress('');
            reset();
          }}
        />
        <div className="grid grid-cols-[minmax(0,1fr)_217px] gap-3">
          {needsAddress ? (
            <FormField
              label={scope === 'SERVICE' ? 'Идентификатор услуги' : 'Код ведомства'}
              error={invalid && !address.trim() ? 'Выберите назначение, совместимую область и заполните нужный адрес.' : undefined}
            >
              {(id) => (
                <Input id={id} placeholder={scope === 'SERVICE' ? 'UUID услуги' : undefined} value={address} onChange={(e) => { setAddress(e.target.value); reset(); }} />
              )}
            </FormField>
          ) : <div />}
          <FormField label="Запрошенный язык">
            {(id) => (
              <Select id={id} value={lang} onChange={(e) => { setLang(e.target.value as Lang); reset(); }} className="[&>select]:font-medium">
                {LANGS.map((l) => <option key={l} value={l}>{langLower[l]}</option>)}
              </Select>
            )}
          </FormField>
        </div>

        {outcome?.kind === 'error' && (
          <Notice tone="error">
            <b className="font-medium">{outcome.title}</b>
            <p className="pt-0.5">{outcome.description}</p>
          </Notice>
        )}

        {outcome?.kind === 'ok' && (
          <section aria-labelledby="resolved-title" className="flex flex-col gap-3 rounded-18 border border-line-in bg-bg p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="resolved-title" className="text-14 font-medium text-ink">Выдача использует этот шаблон</h3>
                <p className="text-13 text-ink-3">Сервер выбрал эту опубликованную редакцию для указанного назначения.</p>
              </div>
              <StatusPill tone="green">Действующий</StatusPill>
            </div>
            {outcome.fallback && (
              <Notice tone="warning">
                <b className="font-medium">Применена языковая подмена</b>
                <p>Перевод на {langLower[lang]} отсутствует. Backend выбрал {langLower[outcome.lang]} вариант.</p>
              </Notice>
            )}
            <MetaList rows={[
              { label: 'Дайджест опубликованного шаблона', value: <span className="break-all font-mono">{outcome.digest}</span> },
              { label: 'Код шаблона', value: <span className="font-mono">{outcome.code}</span> },
              { label: 'Опубликованная версия', value: outcome.version },
              { label: 'Фактический язык', value: langLower[outcome.lang] },
              { label: 'Опубликован', value: formatDate(outcome.publishedAt) ?? 'Недоступно' },
            ]} />
            <div>
              <h4 className="pb-2 text-13 font-medium text-ink">Объявленные подстановки · {outcome.placeholders.length}</h4>
              {outcome.placeholders.length ? <Tokens size="sm" values={outcome.placeholders} /> : <p className="text-12 text-ink-3">В опубликованной редакции нет подстановок.</p>}
            </div>
            <div>
              <h4 className="pb-2 text-13 font-medium text-ink">Исходная разметка опубликованной редакции</h4>
              <pre className="max-h-[220px] overflow-auto whitespace-pre-wrap rounded-14 border border-line-in bg-panel p-3 font-mono text-12 leading-5 text-ink">{outcome.body}</pre>
            </div>
            <Link to={`/document-templates/${encodeURIComponent(outcome.id)}`} onClick={onClose} className="inline-flex items-center gap-1 self-start text-13 text-blue-ink hover:underline">
              Открыть карточку шаблона <Icon name="chev-r" size={15} />
            </Link>
          </section>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose}>Закрыть</Button>
          <Button type="submit">Проверить шаблон</Button>
        </div>
      </form>
    </Modal>
  );
}

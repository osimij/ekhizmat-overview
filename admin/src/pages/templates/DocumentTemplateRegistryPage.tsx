// Figma 141:2 — Шаблоны / Шаблоны документов
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Checkbox, Icon, Page, RowEnd, RowLink, RowList, RowMeta, RowTitle, SearchInput, Select, StatusIcon, TextField, lifecycle } from '@/components';
import { demoUser } from '@/mocks/templates/documentTemplates';
import { DOCUMENT_STATUSES, VERSION_STATES, type DocumentStatus, type DocumentTemplate, type VersionState } from '@/mocks/templates/types';
import { documentStatusLabel, formatDate, purposeLabel, scopeLabel, UNASSIGNED_HELP, versionStateLabel } from './lib/labels';
import { useTemplatesState } from './lib/store';
import { FilterMenu, Pager, RegistryHeader, StateBlock } from './components/ui';
import { CreateTemplateDialog } from './components/CreateTemplateDialog';
import { ResolveTemplateDialog } from './components/ResolveTemplateDialog';

const PAGE_SIZE = 20;

export function DocumentTemplateRegistryPage() {
  const navigate = useNavigate();
  const { documents } = useTemplatesState();
  const [query, setQuery] = useState('');
  const [resultType, setResultType] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [status, setStatus] = useState<DocumentStatus | ''>('');
  const [states, setStates] = useState<VersionState[]>([]);
  const [page, setPage] = useState(1);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rt = resultType.trim().toLowerCase();
    const sid = serviceId.trim().toLowerCase();
    return documents.filter((t) =>
      (!status || t.status === status) &&
      (states.length === 0 || states.includes(t.currentVersionState)) &&
      (!rt || (t.resultType ?? '').toLowerCase() === rt) &&
      (!sid || (t.serviceId ?? '').toLowerCase().includes(sid)) &&
      (!q || [t.code, t.nameRu, t.nameTg, t.nameEn ?? ''].some((v) => v.toLowerCase().includes(q))),
    );
  }, [documents, query, resultType, serviceId, status, states]);

  const hasFilters = Boolean(query.trim() || resultType.trim() || serviceId.trim() || status || states.length);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const withReset = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(1); };

  return (
    <Page className="pt-6!">
      <RegistryHeader
        title="Шаблоны документов"
        subtitle="Шаблоны, доступные вашему ведомству, включая общие и ещё не привязанные к услугам."
        actions={
          <>
            <Button variant="secondary" onClick={() => setResolveOpen(true)}>Проверить действующий шаблон</Button>
            <Button icon={<Icon name="plus" size={16} />} onClick={() => setCreateOpen(true)}>Создать шаблон</Button>
          </>
        }
      />

      {/* One compact toolbar on the page: search, status, then the rarer filters behind menus. */}
      <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Фильтры шаблонов документов">
        <SearchInput
          aria-label="Поиск"
          placeholder="Код или название"
          value={query}
          onChange={(e) => withReset(setQuery)(e.target.value)}
          className="w-[300px]"
        />
        <Select size="sm" aria-label="Статус" value={status} onChange={(e) => withReset(setStatus)(e.target.value as DocumentStatus | '')}>
          <option value="">Все статусы</option>
          {DOCUMENT_STATUSES.map((s) => <option key={s} value={s}>{documentStatusLabel[s]}</option>)}
        </Select>
        <FilterMenu label="Редакция" count={states.length} width={240}>
          <p className="text-12 text-ink-3">Состояние текущей редакции</p>
          {VERSION_STATES.map((s) => (
            <Checkbox
              key={s}
              label={versionStateLabel[s]}
              className="text-13"
              checked={states.includes(s)}
              onChange={(e) => withReset(setStates)(VERSION_STATES.filter((c) => (c === s ? e.target.checked : states.includes(c))))}
            />
          ))}
        </FilterMenu>
        <FilterMenu label="Ещё" count={(resultType.trim() ? 1 : 0) + (serviceId.trim() ? 1 : 0)} width={280}>
          <TextField label="Тип результата" placeholder="PERMIT" value={resultType} onChange={(e) => withReset(setResultType)(e.target.value)} />
          <TextField label="Услуга" placeholder="UUID услуги" value={serviceId} onChange={(e) => withReset(setServiceId)(e.target.value)} className="[&_input]:font-mono [&_input]:text-12" />
        </FilterMenu>
        {hasFilters && (
          <Button size="sm" variant="ghost" onClick={() => { setQuery(''); setStatus(''); setStates([]); setResultType(''); setServiceId(''); setPage(1); }}>
            Сбросить
          </Button>
        )}
        <span className="ml-auto text-12 tabular-nums text-ink-3">
          {filtered.length} {plural(filtered.length, ['шаблон', 'шаблона', 'шаблонов'])}
        </span>
      </div>

      <Card className="mt-3 overflow-hidden">
        <section aria-label="Реестр шаблонов документов">
          <RowList meta={[300, 200, 220]} label="Шаблоны документов">
            {rows.map((t) => <DocumentRow key={t.id} template={t} />)}
          </RowList>
          {filtered.length === 0 && (
            <StateBlock
              icon="doc"
              title="Шаблоны документов не найдены"
              description={hasFilters ? 'Измените или сбросьте фильтры.' : 'Сервер не вернул шаблоны документов для вашего ведомства.'}
            />
          )}
          {filtered.length > 0 && <Pager page={current} pages={pages} onPage={setPage} nextLabel="Вперёд" />}
        </section>
      </Card>

      <ResolveTemplateDialog open={resolveOpen} onClose={() => setResolveOpen(false)} initialServiceId={serviceId} />
      <CreateTemplateDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(id) => { setCreateOpen(false); navigate(`/document-templates/${encodeURIComponent(id)}`); }}
      />
    </Page>
  );
}

function DocumentRow({ template: t }: { template: DocumentTemplate }) {
  const unpublished = t.lastPublishedVersion !== null && t.currentVersion > t.lastPublishedVersion;
  const scope = t.shared ? 'Общий шаблон платформы' : t.agencyCode === demoUser.agencyCode ? `Моё ведомство · ${t.agencyCode}` : `Ведомство · ${t.agencyCode ?? '—'}`;
  const assignment = t.purpose
    ? [purposeLabel[t.purpose], t.scope && scopeLabel[t.scope], t.contractRef].filter(Boolean).join(' · ')
    : UNASSIGNED_HELP;
  return (
    <RowLink to={`/document-templates/${encodeURIComponent(t.id)}`}>
      <RowTitle icon={<Icon name="doc" size={18} />} tone="violet" title={t.code} mono subtitle={t.nameRu} />
      {/* Purpose · scope · contract on one line keeps every row the same height. */}
      <RowMeta primary={scope} secondary={assignment} />
      <RowMeta primary={`Версия ${t.currentVersion}`} secondary={unpublished ? 'Готовится новая редакция' : versionStateLabel[t.currentVersionState]} />
      <RowMeta
        primary={formatDate(t.updatedAt) ?? 'Время обновления недоступно'}
        secondary={t.lastPublishedVersion === null ? 'Не опубликован' : `Опубликована версия ${t.lastPublishedVersion}`}
      />
      <RowEnd>
        <StatusIcon
          status={t.status === 'ARCHIVED' ? 'retired' : lifecycle(t.currentVersionState ?? 'DRAFT')}
          label={t.status === 'ARCHIVED' ? documentStatusLabel.ARCHIVED : versionStateLabel[t.currentVersionState]}
        />
      </RowEnd>
    </RowLink>
  );
}

function plural(n: number, forms: [string, string, string]) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return forms[0];
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1];
  return forms[2];
}

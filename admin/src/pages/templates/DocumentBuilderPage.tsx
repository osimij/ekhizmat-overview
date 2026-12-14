// Figma 143:2 — Шаблоны / Конструктор шаблона документа
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Button, Card, Input, Page, Select } from '@/components';
import { MARKUP_MAX } from '@/mocks/templates/documentTemplates';
import { contextContracts, fixtureSets, knownDocumentPlaceholders } from '@/mocks/templates/placeholders';
import type { BuilderNode, BuilderSource, DocumentTemplate, DocumentVersion, Lang, Section } from '@/mocks/templates/types';
import { LANGS } from '@/mocks/templates/types';
import { versionStateLabel } from './lib/labels';
import { compileSource, previewDocument, renderDocument } from './lib/markup';
import { canEditDocument } from './lib/permissions';
import { documentActions, useDocument } from './lib/store';
import { NodeList, validateNodes, type NodeIssue } from './components/BuilderNodes';
import { DocumentFrame } from './components/DocumentFrame';
import { LifecycleDialog } from './components/LifecycleDialogs';
import { Disclosure, FormField, Notice, StateBlock } from './components/ui';

const MAX_NODES = 500;
const SECTIONS: { value: Section; label: string }[] = [
  { value: 'header', label: 'Верхний колонтитул' },
  { value: 'body', label: 'Основное содержимое' },
  { value: 'footer', label: 'Нижний колонтитул' },
];
/** Grey "OptionSelect" of the builder (Figma 143:169): 15px Medium. */
const builderSelect = '[&>select]:font-medium';

export function DocumentBuilderPage() {
  const { id = '' } = useParams<{ id: string }>();
  const template = useDocument(id);
  const [params, setParams] = useSearchParams();

  if (!template) {
    return <Page><StateBlock title="Ресурс не найден или больше недоступен." /></Page>;
  }
  const requested = Number(params.get('version'));
  const version = template.versions.find((v) => v.number === requested) ?? template.versions.find((v) => v.number === template.currentVersion)!;

  return (
    <Page className="pt-6!">
      <Link to={`/document-templates/${encodeURIComponent(template.id)}`} className="text-13 text-blue-ink hover:underline">К карточке шаблона</Link>
      <header className="pt-6">
        <h1 className="text-24 font-medium text-ink">Конструктор бланка</h1>
        <p className="text-13 text-ink">{template.code}</p>
      </header>
      <BuilderEditor
        key={`${template.id}:${version.number}`}
        template={template}
        version={version}
        onSelectVersion={(n) => setParams({ version: String(n) })}
      />
    </Page>
  );
}

function BuilderEditor({ template, version, onSelectVersion }: { template: DocumentTemplate; version: DocumentVersion; onSelectVersion: (n: number) => void }) {
  const remote = version.source;
  const [value, setValue] = useState<BuilderSource | null>(remote ? structuredClone(remote) : null);
  const [past, setPast] = useState<BuilderSource[]>([]);
  const [future, setFuture] = useState<BuilderSource[]>([]);
  const [lang, setLang] = useState<Lang>('ru');
  const [section, setSection] = useState<Section>('body');
  const [issues, setIssues] = useState<NodeIssue[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [discardOpen, setDiscardOpen] = useState(false);

  const current = version.number === template.currentVersion;
  const editable = canEditDocument(template) && current && version.state === 'DRAFT' && Boolean(value);
  const dirty = JSON.stringify(value) !== JSON.stringify(remote);
  const contract = contextContracts.find((c) => c.ref === template.contractRef);
  const paths = contract?.placeholders ?? knownDocumentPlaceholders.filter((p) => p !== 'form.*');

  const count = value ? Object.values(value.locales).reduce((sum, loc) => sum + (['header', 'body', 'footer'] as Section[]).reduce((s, k) => s + (loc?.[k]?.length ?? 0), 0), 0) : 0;
  const bytes = value ? new TextEncoder().encode(JSON.stringify(value)).length : 0;

  function change(next: BuilderSource) {
    if (value) setPast((p) => [...p.slice(-49), value]);
    setFuture([]);
    setValue(next);
    setIssues(null);
    setNotice(null);
  }
  function undo() {
    const prev = past[past.length - 1];
    if (!prev || !value) return;
    setPast(past.slice(0, -1));
    setFuture((f) => [value, ...f]);
    setValue(prev);
  }
  function redo() {
    const next = future[0];
    if (!next || !value) return;
    setFuture(future.slice(1));
    setPast((p) => [...p, value]);
    setValue(next);
  }

  function check(): boolean {
    if (!value) return false;
    const found = LANGS.flatMap((l) => SECTIONS.flatMap((s) => validateNodes(value.locales[l]?.[s.value] ?? [], paths, `${l.toUpperCase()} · ${s.label}`)));
    setIssues(found);
    return found.length === 0;
  }

  function save(e: FormEvent) {
    e.preventDefault();
    if (!value || !editable || !dirty) return;
    if (!check()) return;
    documentActions.saveSource(template.id, version.number, value);
    setIssues(null);
    setNotice('Черновик сохранён.');
  }

  function createDraft(mode: 'CREATE_EMPTY' | 'CLONE_STRUCTURED') {
    const n = documentActions.createDraft(template.id, version.number, mode);
    onSelectVersion(n);
  }

  const nodes = value?.locales[lang]?.[section] ?? [];
  const setNodes = (next: BuilderNode[]) => {
    if (!value) return;
    change({ ...value, locales: { ...value.locales, [lang]: { ...value.locales[lang], [section]: next } } });
  };

  const canCreate = canEditDocument(template) && current && (version.state === 'PUBLISHED' || (version.state === 'DRAFT' && !remote));
  const canDiscard = canEditDocument(template) && current && version.state === 'DRAFT' && Boolean(remote) && template.versions.some((v) => v.number < version.number);

  return (
    <div className="flex flex-col gap-4 pt-6">
      <FormField label="Версия">
        {(id) => (
          <Select id={id} value={String(version.number)} onChange={(e) => onSelectVersion(Number(e.target.value))} className={builderSelect}>
            {template.versions.map((v) => <option key={v.number} value={v.number}>Версия {v.number}</option>)}
          </Select>
        )}
      </FormField>

      <p className="text-14 text-ink">{versionStateLabel[version.state]}</p>
      <p className="-mt-2 text-14 text-ink-3">Сохраните и проверьте бланк, затем вернитесь в карточку шаблона для согласования и публикации.</p>

      {notice && <Notice tone="success">{notice}</Notice>}

      <div className="flex flex-wrap gap-3">
        <Button size="sm" variant="secondary" onClick={() => setNotice('Актуальная версия загружена. Ваши изменения оставлены в редакторе: проверьте их перед повторным сохранением.')}>
          Загрузить актуальную версию, сохранив мои правки
        </Button>
        {canCreate && (
          <>
            <Button size="sm" variant="secondary" onClick={() => createDraft('CREATE_EMPTY')}>Создать пустой бланк</Button>
            {remote && <Button size="sm" variant="secondary" onClick={() => createDraft('CLONE_STRUCTURED')}>Создать новую редакцию из этой версии</Button>}
          </>
        )}
        {canDiscard && <Button size="sm" variant="danger-soft" onClick={() => setDiscardOpen(true)}>Удалить черновик бланка</Button>}
      </div>

      {!value ? (
        <Notice>Это HTML-шаблон. Редактируйте его в карточке шаблона. Автоматическое преобразование в структурированный бланк не поддерживается.</Notice>
      ) : (
        <>
          {!editable && <p className="text-14 text-ink-3">Режим просмотра. Изменение недоступно для текущего статуса или ваших прав.</p>}
          <div role="group" aria-label="История правок черновика" className="flex gap-3">
            <Button size="sm" variant="secondary" disabled={!editable || past.length === 0} onClick={undo} className="disabled:bg-field-on-panel disabled:text-ink-faint disabled:opacity-100">Отменить правку</Button>
            <Button size="sm" variant="secondary" disabled={!editable || future.length === 0} onClick={redo} className="disabled:bg-field-on-panel disabled:text-ink-faint disabled:opacity-100">Повторить правку</Button>
          </div>

          <Card className="p-4">
            <form onSubmit={save} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField label="Язык">
                  {(id) => (
                    <Select id={id} value={lang} onChange={(e) => setLang(e.target.value as Lang)} className={builderSelect}>
                      {LANGS.map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}
                    </Select>
                  )}
                </FormField>
                <FormField label="Раздел">
                  {(id) => (
                    <Select id={id} value={section} onChange={(e) => setSection(e.target.value as Section)} className={builderSelect}>
                      {SECTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </Select>
                  )}
                </FormField>
              </div>

              <fieldset disabled={!editable} className="flex flex-col gap-4">
                <Disclosure summary="Параметры страницы A4">
                  <div className="grid grid-cols-4 gap-4 pt-4">
                    <FormField label="Ориентация">
                      {(id) => (
                        <Select id={id} value={value.page.orientation} onChange={(e) => change({ ...value, page: { ...value.page, orientation: e.target.value as 'PORTRAIT' | 'LANDSCAPE' } })} className={builderSelect}>
                          <option value="PORTRAIT">Книжная</option>
                          <option value="LANDSCAPE">Альбомная</option>
                        </Select>
                      )}
                    </FormField>
                    {([['top', 'Поле сверху, мм'], ['right', 'Поле справа, мм'], ['bottom', 'Поле снизу, мм'], ['left', 'Поле слева, мм']] as const).map(([side, label]) => (
                      <FormField key={side} label={label}>
                        {(id) => (
                          <Input
                            id={id}
                            type="number"
                            min={0}
                            step="any"
                            placeholder="По умолчанию на сервере"
                            value={value.page.marginsMm[side] ?? ''}
                            onChange={(e) => {
                              const marginsMm = { ...value.page.marginsMm };
                              if (e.target.value === '') delete marginsMm[side];
                              else marginsMm[side] = Number(e.target.value);
                              change({ ...value, page: { ...value.page, marginsMm } });
                            }}
                            className="font-medium"
                          />
                        )}
                      </FormField>
                    ))}
                  </div>
                </Disclosure>

                <NodeList nodes={nodes} onChange={setNodes} paths={paths} canAdd={count < MAX_NODES} section={section} hasQr={Boolean(contract?.verificationPathTemplate)} />
              </fieldset>

              <p className="text-14 text-ink-3">Элементов: {count} из {MAX_NODES}. Размер: {bytes} из {MARKUP_MAX} байт.</p>

              {issues && issues.length > 0 && (
                <Notice tone="error">
                  <ul className="flex list-disc flex-col gap-0.5 pl-4">
                    {issues.map((i, k) => <li key={k}><b className="font-medium">{i.where}:</b> {i.message}</li>)}
                  </ul>
                </Notice>
              )}
              {issues && issues.length === 0 && <Notice tone="success">Проверка пройдена. Предупреждения не блокируют сохранение.</Notice>}

              <div className="flex justify-end gap-3">
                <Button variant="secondary" onClick={() => check()}>Проверить</Button>
                {editable && (
                  <Button type="submit" variant={dirty ? 'primary' : 'secondary'} disabled={!dirty} className="disabled:text-ink-3 disabled:opacity-100">
                    Сохранить черновик
                  </Button>
                )}
              </div>
            </form>
          </Card>

          {template.agencyCode && editable && <AssetsCard />}

          <PreviewCard source={remote} dirty={dirty} />
        </>
      )}

      <LifecycleDialog
        open={discardOpen}
        onClose={() => setDiscardOpen(false)}
        danger
        title="Удалить черновик бланка"
        description="Текущий структурированный черновик будет удалён."
        summary={[{ label: 'Версия', value: String(version.number) }]}
        notice="Предыдущая версия останется доступна. Несохранённые изменения будут потеряны."
        confirmLabel="Удалить черновик бланка"
        onConfirm={() => {
          const prev = Math.max(...template.versions.filter((v) => v.number < version.number).map((v) => v.number));
          setDiscardOpen(false);
          documentActions.discardDraft(template.id, version.number);
          onSelectVersion(prev);
        }}
      />
    </div>
  );
}

/** Figma 143:275 — «Изображения ведомства». */
function AssetsCard() {
  const [files, setFiles] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <Card className="px-6 py-6">
      <Disclosure summary="Изображения ведомства">
        <div className="flex flex-col gap-3 pt-3">
          <FormField label="Файл изображения">
            {(id) => (
              <input
                id={id}
                type="file"
                accept="image/png,image/jpeg"
                onChange={(e) => { setFile(e.target.files?.[0] ?? null); setError(null); }}
                className="text-13 text-ink-2 file:mr-3 file:rounded-10 file:border-0 file:bg-field file:px-4 file:py-2 file:text-13 file:text-ink"
              />
            )}
          </FormField>
          <div>
            <Button
              size="sm"
              variant="secondary"
              disabled={!file}
              onClick={() => {
                if (!file) return;
                if (file.size > 512 * 1024) { setError('PNG или JPEG, до 512 КБ и 16 мегапикселей.'); return; }
                setFiles((f) => [...f, file.name]);
                setFile(null);
              }}
            >
              Загрузить изображение
            </Button>
          </div>
          {error && <Notice tone="error">{error}</Notice>}
          {files.length > 0 && <Notice tone="success">Изображение загружено и доступно для выбора. ({files.join(', ')})</Notice>}
        </div>
      </Disclosure>
      <p className="pt-1 text-13 text-ink-3">PNG или JPEG, до 512 КБ и 16 мегапикселей. Сервер проверяет содержимое файла. После загрузки выберите изображение в элементе бланка.</p>
    </Card>
  );
}

/** Figma 143:293 — «Предпросмотр PDF»: renders the *saved* version with a fixture set. */
function PreviewCard({ source, dirty }: { source: BuilderSource | null; dirty: boolean }) {
  const [lang, setLang] = useState<Lang>('ru');
  const [fixture, setFixture] = useState(fixtureSets[0]!.id);
  const [shown, setShown] = useState<{ html: string; fallback: Lang | null; orientation: 'portrait' | 'landscape' } | null>(null);

  const stale = Boolean(shown && dirty);
  const compiled = useMemo(() => (source ? { lang: compileSource(source, lang), tg: compileSource(source, 'tg'), ru: compileSource(source, 'ru') } : null), [source, lang]);

  function run() {
    if (!source || !compiled) return;
    const fallbackLang: Lang | null = compiled.lang ? null : compiled.tg ? 'tg' : 'ru';
    const markup = compiled.lang ?? compiled.tg ?? compiled.ru ?? '';
    const values = fixtureSets.find((f) => f.id === fixture)!.values;
    setShown({ html: renderDocument(markup, values).html, fallback: fallbackLang, orientation: source.page.orientation === 'LANDSCAPE' ? 'landscape' : 'portrait' });
  }

  return (
    <Card className="flex flex-col gap-4 p-4">
      <h2 className="text-16 font-medium text-ink">Предпросмотр PDF</h2>
      <p className="text-14 text-ink-3">Предпросмотр использует сохранённую версию и тестовые данные. Реальное заявление не создаётся.</p>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Язык">
          {(id) => (
            <Select id={id} value={lang} onChange={(e) => { setLang(e.target.value as Lang); setShown(null); }} className={builderSelect}>
              {LANGS.map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}
            </Select>
          )}
        </FormField>
        <FormField label="Набор тестовых данных">
          {(id) => (
            <Select id={id} value={fixture} onChange={(e) => { setFixture(e.target.value); setShown(null); }} className={builderSelect}>
              {fixtureSets.map((f) => <option key={f.id} value={f.id}>{f.id}</option>)}
            </Select>
          )}
        </FormField>
      </div>
      <div>
        <Button variant="secondary" disabled={dirty || !source} onClick={run}>Предпросмотр PDF</Button>
      </div>
      {dirty && !shown && <p className="text-13 text-ink-3">Сохраните изменения, чтобы запустить предпросмотр.</p>}
      {shown && (
        <>
          <p role="status" className="text-14 text-green">PDF подготовлен.</p>
          {stale && <Notice tone="warning">Этот PDF относится к предыдущему состоянию. Сохраните изменения и запустите новый предпросмотр.</Notice>}
          {shown.fallback && <Notice tone="warning">Использован резервный язык: {shown.fallback.toUpperCase()}.</Notice>}
          <DocumentFrame title="Предпросмотр PDF" srcDoc={previewDocument(shown.html, shown.orientation)} height={640} />
        </>
      )}
    </Card>
  );
}

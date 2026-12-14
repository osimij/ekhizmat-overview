// Not in Figma — DocumentTemplateRenderDialog («Создать образец»), styled like the other template dialogs.
import { useState, type FormEvent } from 'react';
import { Button, Modal, Select } from '@/components';
import { contextContracts, fixtureSets } from '@/mocks/templates/placeholders';
import { LANGS, type DocumentTemplate, type Lang } from '@/mocks/templates/types';
import { formatDate, langTitle } from '../lib/labels';
import { previewDocument, renderDocument } from '../lib/markup';
import { DocumentFrame } from './DocumentFrame';
import { FormField, MetaList, Notice } from './ui';

type Sample = { id: string; lang: Lang; requested: Lang; version: number; checksum: string; createdAt: string; html: string };

export function RenderSampleDialog({ template, open, onClose }: { template: DocumentTemplate; open: boolean; onClose: () => void }) {
  const published = template.versions.filter((v) => v.state === 'PUBLISHED').sort((a, b) => b.number - a.number);
  const [lang, setLang] = useState<Lang>('ru');
  const [versionNumber, setVersionNumber] = useState<number | null>(template.lastPublishedVersion ?? published[0]?.number ?? null);
  const [sample, setSample] = useState<Sample | null>(null);
  const [linkReady, setLinkReady] = useState(false);
  const [showPdf, setShowPdf] = useState(false);

  const version = published.find((v) => v.number === versionNumber);
  const contract = contextContracts.find((c) => c.ref === template.contractRef);
  const missingLanguage = Boolean(version && !version.body[lang]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!version || !contract) return;
    const actual: Lang = version.body[lang] ? lang : version.body.tg ? 'tg' : 'ru';
    const values = fixtureSets[0]!.values;
    const { html } = renderDocument(version.body[actual] ?? '', values);
    const id = crypto.randomUUID();
    setSample({ id, lang: actual, requested: lang, version: 1, checksum: `sha256:${id.replace(/-/g, '').slice(0, 32)}`, createdAt: new Date().toISOString(), html });
    setLinkReady(false);
    setShowPdf(false);
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      width={840}
      title="Создать сохраняемый образец"
      description="Используются опубликованный шаблон и пример контекста из контракта. Это не официально выданный документ."
      className="max-h-[calc(100vh-48px)] overflow-y-auto"
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <Notice>Будут созданы сохраняемый образец и объект хранения без заявления и подписи. Для проверки без сохранения используйте предпросмотр.</Notice>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Язык документа">
            {(id) => (
              <Select id={id} value={lang} onChange={(e) => { setLang(e.target.value as Lang); setSample(null); }} className="[&>select]:font-medium">
                {LANGS.map((l) => <option key={l} value={l}>{langTitle[l]}</option>)}
              </Select>
            )}
          </FormField>
          <FormField label="Опубликованная версия шаблона">
            {(id) => (
              <Select id={id} value={versionNumber ?? ''} onChange={(e) => { setVersionNumber(Number(e.target.value)); setSample(null); }} className="[&>select]:font-medium">
                {published.length === 0 && <option value="">Нет опубликованной редакции.</option>}
                {published.map((v) => <option key={v.number} value={v.number}>Версия {v.number}</option>)}
              </Select>
            )}
          </FormField>
        </div>
        {!version && <Notice tone="error">Нет опубликованной редакции.</Notice>}
        {version && !contract && (
          <Notice tone="error">У выбранной опубликованной редакции нет контракта данных. Настройте совместимый контракт, согласуйте и опубликуйте новую редакцию перед созданием образца.</Notice>
        )}
        {missingLanguage && <Notice tone="warning">В этой редакции нет разметки выбранного языка. Если доступен таджикский, backend может использовать его; фактический язык будет указан в результате.</Notice>}
        <p className="text-12 text-ink-3">
          Явный повтор в этом диалоге сохраняет запрос и ключ и возвращает тот же документ после его сохранения. Смена параметров или повторное открытие начинает новую операцию; отправка создаёт отдельный образец даже при одинаковом содержимом.
        </p>

        {sample && (
          <section aria-labelledby="sample-title" className="flex flex-col gap-3 rounded-18 border border-line-in bg-bg p-4">
            <div>
              <h3 id="sample-title" className="text-14 font-medium text-ink">Образец создан</h3>
              <p className="text-13 text-ink-3">Сохраните ID образца для диагностики. Ниже указана версия документа, а не шаблона.</p>
            </div>
            {sample.lang !== sample.requested && (
              <Notice tone="warning">Запрошен {langTitle[sample.requested].toLowerCase()}; образец создан на языке: {langTitle[sample.lang].toLowerCase()}.</Notice>
            )}
            <MetaList rows={[
              { label: 'Язык документа', value: langTitle[sample.lang] },
              { label: 'ID документа', value: <span className="font-mono">{sample.id}</span> },
              { label: 'Тип', value: template.resultType ?? '—' },
              { label: 'ID заявления', value: 'Не указан' },
              { label: 'Версия', value: sample.version },
              { label: 'Статус подписи', value: 'UNSIGNED' },
              { label: 'Ссылка в хранилище', value: <span className="font-mono">samples/{sample.id.slice(0, 8)}.pdf</span> },
              { label: 'Контрольная сумма', value: <span className="break-all font-mono">{sample.checksum}</span> },
              { label: 'Создан', value: formatDate(sample.createdAt) },
            ]} />
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm" variant="secondary" onClick={() => setLinkReady(true)}>{linkReady ? 'Обновить ссылку на PDF' : 'Получить ссылку на PDF'}</Button>
              {linkReady && <Button size="sm" onClick={() => setShowPdf((v) => !v)}>Открыть PDF-образец</Button>}
              {linkReady && <span className="text-12 text-ink-3">Ссылка действует до: {formatDate(new Date(Date.now() + 15 * 60_000).toISOString())}</span>}
            </div>
            {showPdf && <DocumentFrame title="PDF-образец" srcDoc={previewDocument(sample.html)} height={460} />}
          </section>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose}>Закрыть</Button>
          <Button type="submit" disabled={!version || !contract}>Создать образец</Button>
        </div>
      </form>
    </Modal>
  );
}

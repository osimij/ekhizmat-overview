// Figma 147:2 — НСИ / Очередь справочников.
// The capture shows the "Не удалось загрузить очередь НСИ" error state; the page
// opens in that state (as captured) and "Повторить" loads the mock queue.
import { useState } from 'react';
import { Page, RowList } from '@/components';
import { buildReferenceQueue, referenceDirectories } from '@/mocks/nsi/references';
import { ReferenceListItem } from './components/ReferenceListItem';
import { NsiPageHeader, Panel, PanelHeader, RetryButton, StateBlock, formatDate } from './components/ui';

type LoadState = 'error' | 'loading' | 'ready';

export function ReferenceQueuePage() {
  const [state, setState] = useState<LoadState>('error');
  const queue = buildReferenceQueue(referenceDirectories);

  const retry = () => {
    setState('loading');
    window.setTimeout(() => setState('ready'), 450);
  };

  return (
    <Page className="pt-6!">
      <NsiPageHeader title="Очередь согласования НСИ" subtitle="Черновики, версии на согласовании и согласованные версии, требующие действия." />
      <Panel labelledBy="reference-queue-title" className="mt-5">
        <PanelHeader
          id="reference-queue-title"
          size="sm"
          title="Ожидающие версии справочников"
          count={state === 'ready' ? `Версий: ${queue.length}` : undefined}
        />
        {state === 'loading' && <StateBlock icon="refresh" title="Загрузка очереди НСИ..." />}
        {state === 'error' && (
          <StateBlock
            role="alert"
            icon="info"
            title="Не удалось загрузить очередь НСИ"
            description="Проверьте соединение и повторите попытку."
            action={<RetryButton onClick={retry} />}
          />
        )}
        {state === 'ready' &&
          (queue.length > 0 ? (
            <RowList meta={[200, 200]} label="Очередь согласования">
              {queue.map((item) => (
                <ReferenceListItem
                  key={`${item.code}:${item.version}`}
                  to={`/references/${encodeURIComponent(item.code)}/versions/${item.version}`}
                  title={item.code}
                  subtitle={`Версия ${item.version}`}
                  status={item.status}
                  meta={[
                    { label: 'Обновлено', value: formatDate(item.updatedAt) },
                    { label: 'Согласовал', value: item.approvedBy ?? '—' },
                  ]}
                  note={item.changeReason}
                />
              ))}
            </RowList>
          ) : (
            <StateBlock
              icon="clock"
              title="Очередь пуста"
              description="Сейчас нет версий справочников, ожидающих согласования или публикации."
            />
          ))}
      </Panel>
    </Page>
  );
}

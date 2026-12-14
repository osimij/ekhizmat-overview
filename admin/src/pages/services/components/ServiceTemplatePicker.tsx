/** Figma 109:2 (template list under "Из готового шаблона") — ServiceTemplatePicker.tsx */
import { useId, useMemo, useState } from 'react';
import { Button, Icon } from '@/components';
import { allServices, templateAudienceLabels } from '@/mocks/services/services';
import { MetaChip, Note } from './WizardParts';

const PAGE_SIZE = 6;

export function ServiceTemplatePicker() {
  const searchId = useId();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);

  // Published typical services act as templates.
  const templates = useMemo(() => allServices().filter((s) => s.typicality === 'TYPICAL'), []);
  const total = templates.length;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? templates.filter((t) => t.title.toLowerCase().includes(q)) : templates;
  }, [templates, query]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const items = filtered.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);

  return (
    <div className="mt-2 flex flex-col gap-4 rounded-18 border border-line-in bg-panel p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="h3 text-ink">Опубликованные шаблоны услуг</h3>
          <p className="max-w-[480px] pt-1 text-13 text-ink-2">
            Эти опубликованные типовые услуги получены из Admin BFF. Пока безопасное серверное копирование дорабатывается, они доступны только для просмотра.
          </p>
        </div>
        <MetaChip>Всего: {total}</MetaChip>
      </div>

      <label htmlFor={searchId} className="flex flex-col gap-1.5">
        <span className="text-13 font-medium text-ink">Поиск шаблонов</span>
        <span className="relative">
          <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
          <input
            id={searchId}
            type="search"
            autoComplete="off"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(0); }}
            placeholder="Поиск по названию шаблона..."
            className="h-9 w-full rounded-10 bg-field pl-9 pr-3 text-13 text-ink outline-none placeholder:text-ink-3 focus:ring-2 focus:ring-focus"
          />
        </span>
      </label>

      {items.length === 0 ? (
        <p role="status" className="py-6 text-center text-13 text-ink-3">По этому запросу шаблоны услуг не найдены.</p>
      ) : (
        <ul aria-label="Шаблоны услуг" className="grid grid-cols-2 gap-3">
          {items.map((t) => (
            <li key={t.id} className="flex gap-3 rounded-14 border border-line-in bg-field-on-panel p-4">
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-tint text-blue-ink">
                <Icon name="doc" size={16} />
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <b className="text-14 font-medium text-ink">{t.title}</b>
                <span className="text-12 text-ink-3">{t.agency}</span>
                <span className="font-mono text-11 text-ink-2">
                  код {t.code} · {templateAudienceLabels[t.audience]}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {filtered.length > 0 && (
        <nav aria-label={`Страница ${current + 1} из ${pages}`} className="flex items-center justify-between">
          <span className="text-13 text-ink-2">Страница {current + 1} из {pages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" disabled={current === 0} onClick={() => setPage(current - 1)}>Назад</Button>
            <Button size="sm" variant="secondary" disabled={current + 1 >= pages} onClick={() => setPage(current + 1)}>Далее</Button>
          </div>
        </nav>
      )}

      <Note role="note">
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <b className="block text-14 font-medium text-ink">Создание из шаблона пока недоступно</b>
            <p className="pt-1 text-13 text-ink-2">
              Операция копирования ещё не гарантирует идемпотентность. Действие отключено, чтобы не создавать дубли черновиков после повторных запросов или запросов с неизвестным результатом.
            </p>
          </div>
          <Button size="sm" variant="secondary" disabled>Создать из шаблона</Button>
        </div>
      </Note>
    </div>
  );
}

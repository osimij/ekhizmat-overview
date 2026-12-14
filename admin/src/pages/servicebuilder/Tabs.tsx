/**
 * The service builder's settings tabs: Сведения, Оплата, Обработка, Результат.
 * Content and rules from the original builder stages (src/pages/builder/stages — Figma 114:320,
 * 114:457, 116:264, 116:509, 119:2, 120:234, 170:2); laid out as settings rows.
 */
import { Button, ButtonLink, Icon, Select, StatusPill } from '@/components';
import type { Locale, LocalizedText, ServiceDetails } from '@/mocks/builder/types';
import { fallback, tx } from '../formbuilder/model';
import {
  CodeRow, Group, LongTextRow, MoreGroup, Row, SelectRow, Sheet, TextRow, ToggleRow, Value,
} from './parts';
import {
  type ServiceSettings, type Toggle, audiences, categories, money, plural, priorityCategories, regulationText, tariffModels, typicalities,
} from './model';

type TabProps = {
  s: ServiceSettings;
  set: (fn: (s: ServiceSettings) => ServiceSettings) => void;
  readOnly: boolean;
  lang: Locale;
  names: LocalizedText;
  onToast: (m: string) => void;
};

const detail = (set: TabProps['set']) => (patch: Partial<ServiceDetails>) => set((s) => ({ ...s, details: { ...s.details, ...patch } }));
const toggle = (list: Toggle[], id: string, on: boolean) => list.map((t) => (t.id === id ? { ...t, on } : t));

/* ───────────── Сведения ───────────── */

export function AboutTab({ s, set, readOnly, lang, names }: TabProps) {
  const d = s.details;
  const setD = detail(set);
  const days = d.regulation.termDays;
  return (
    <Sheet>
      <Group title="Основное">
        <Row label="Название" hint="Из справочника НСИ service-names — меняется там" readOnly={readOnly}>
          <Value>{tx(names, lang) || fallback(names)}</Value>
        </Row>
        <Row label="Ведомство" readOnly={readOnly}><Value mono>{d.agencyCode}</Value></Row>
        <SelectRow label="Тип услуги" value={d.category} options={categories} readOnly={readOnly} onChange={(category) => setD({ category })} />
        <SelectRow label="Аудитория" value={d.audience} options={audiences} readOnly={readOnly} onChange={(audience) => setD({ audience })} />
        <TextRow label="Раздел портала" hint="Код группировки на портале, до 64 символов" mono value={d.portalCategory} placeholder="Например: transport" readOnly={readOnly} onChange={(portalCategory) => setD({ portalCategory: portalCategory.slice(0, 64) })} />
        <SelectRow label="Типичность" hint="Меняется без новой версии и без смены статуса" value={s.typicality} options={typicalities} readOnly={readOnly} onChange={(v) => set((x) => ({ ...x, typicality: v as ServiceSettings['typicality'] }))} />
      </Group>

      <Group title="Для граждан" hint="Тексты на странице услуги. Язык — переключателем вверху.">
        <LongTextRow label="Описание" value={d.description} lang={lang} readOnly={readOnly} onChange={(description) => setD({ description })} />
        <LongTextRow label="Требования" value={d.requirements} lang={lang} readOnly={readOnly} list onChange={(requirements) => setD({ requirements })} />
        <LongTextRow label="Необходимые документы" value={d.documents} lang={lang} readOnly={readOnly} list rows={6} onChange={(documents) => setD({ documents })} />
        <LongTextRow label="Порядок оказания" value={d.instructions} lang={lang} readOnly={readOnly} onChange={(instructions) => setD({ instructions })} />
      </Group>

      <Group title="Срок и отказ">
        <TextRow
          label="Срок исполнения" numeric width="w-40" suffix="раб. дней" readOnly={readOnly}
          value={days ? String(days) : ''}
          display={days ? `${days} ${plural(days, ['рабочий день', 'рабочих дня', 'рабочих дней'])}` : ''}
          onChange={(v) => setD({ regulation: { ...d.regulation, termDays: Number(v) || 0 } })}
        />
        <LongTextRow
          label="Основания для отказа" list lang={lang} readOnly={readOnly}
          value={regulationText(d.regulation.refusalGrounds)}
          onChange={(v) => setD({ regulation: { ...d.regulation, refusalGrounds: { tg: v.tj, ru: v.ru } } })}
        />
      </Group>

      <Group title="Публикация">
        <TextRow
          label="Доступность" hint="100% — всем; 0% — быстро скрыть услугу, не снимая с публикации" numeric width="w-32" suffix="%"
          readOnly={readOnly} value={String(d.rollout)} display={d.rollout === 100 ? 'Всем гражданам' : `${d.rollout}% граждан`}
          onChange={(v) => setD({ rollout: Math.min(100, Number(v) || 0) })}
        />
      </Group>

      <MoreGroup>
        <Row label="Процесс" hint="Развёрнутый процесс, который исполняет услугу" readOnly={readOnly}><Value>{d.processRef}</Value></Row>
        <Row label="Решения DMN" hint="До 32 опубликованных решений, порядок сохраняется" readOnly={readOnly}>
          <span className="flex w-full items-center justify-between gap-3">
            <Value empty="Не привязаны" />
            {!readOnly && <Button size="sm" variant="secondary" icon={<Icon name="plus" size={14} />}>Добавить</Button>}
          </span>
        </Row>
        <CodeRow
          label="Поля для поиска черновика" hint="По одному машинному ключу в строке. Вместе они находят уже начатый черновик гражданина."
          value={s.draftKeys} placeholder={'pinfl\ndocument_number'} readOnly={readOnly}
          onChange={(draftKeys) => set((x) => ({ ...x, draftKeys }))}
        />
      </MoreGroup>
    </Sheet>
  );
}

/* ───────────── Оплата ───────────── */

export function PaymentTab({ s, set, readOnly, onToast }: TabProps) {
  const t = s.details.tariff;
  const setT = (patch: Partial<ServiceDetails['tariff']>) => set((x) => ({ ...x, details: { ...x.details, tariff: { ...x.details.tariff, ...patch } } }));
  const free = t.model === 'Бесплатная услуга';
  const fee = s.issueFee;
  const setFee = (patch: Partial<ServiceSettings['issueFee']>) => set((x) => ({ ...x, issueFee: { ...x.issueFee, ...patch } }));
  return (
    <Sheet>
      <Group title="Пошлина" hint="Гражданин оплачивает её при подаче заявления" aside={<StatusPill tone={free ? 'gray' : 'green'}>{free ? 'Бесплатно' : 'Платно'}</StatusPill>}>
        <SelectRow label="Модель расчёта" value={t.model} options={tariffModels} readOnly={readOnly} onChange={(model) => setT({ model })} />
        {!free && (
          <>
            <TextRow label="Сумма" numeric width="w-48" suffix={t.currency} readOnly={readOnly} value={String(t.amount)} display={money(t.amount, t.currency)} onChange={(v) => setT({ amount: Number(v.replace(',', '.')) || 0 })} />
            <TextRow
              label="Срок оплаты" hint="Для платных тарифов нужен положительный срок" numeric width="w-40" suffix="дней" readOnly={readOnly}
              value={String(t.paymentDays)} display={`${t.paymentDays} ${plural(t.paymentDays, ['день', 'дня', 'дней'])}`}
              onChange={(v) => setT({ paymentDays: Number(v) || 0 })}
            />
            <TextRow label="Код получателя" mono value={s.recipient} placeholder="Необязательно" readOnly={readOnly} onChange={(recipient) => set((x) => ({ ...x, recipient }))} />
          </>
        )}
      </Group>

      {!free && (
        <Group title="Плата за выдачу" hint="Необязательная вторая оплата после одобрения. Срок считается от подписи решения.">
          {readOnly && !fee.amount ? (
            <Row label="Плата" readOnly><Value empty="Не взимается" /></Row>
          ) : (
            <>
              <TextRow label="Сумма" hint="Указывается вместе со сроком" numeric width="w-48" suffix={t.currency} placeholder="Необязательно" readOnly={readOnly} value={fee.amount} onChange={(amount) => setFee({ amount })} />
              <TextRow label="Срок оплаты" numeric width="w-40" suffix="дней" placeholder="—" readOnly={readOnly} value={fee.days} onChange={(days) => setFee({ days })} />
              <TextRow label="Код получателя" mono placeholder="Необязательно" readOnly={readOnly} value={fee.recipient} onChange={(recipient) => setFee({ recipient })} />
              <TextRow
                label="Кто платит" hint="Пусто — все заявители. Иначе через запятую: INDIVIDUAL, INDIVIDUAL_ENTREPRENEUR, LEGAL_ENTITY"
                mono placeholder="Все заявители" readOnly={readOnly} value={fee.payers} onChange={(payers) => setFee({ payers })}
              />
            </>
          )}
        </Group>
      )}

      <Group
        title="Редакции тарифа"
        hint={readOnly ? undefined : 'Изменения выше сохраняются новой редакцией; текущая остаётся в истории'}
        aside={!readOnly && (
          <Button size="sm" variant="ghost" icon={<Icon name="refresh" size={14} />} onClick={() => onToast(`Расчёт по редакции ${t.version}: ${money(t.amount, t.currency)}`)}>
            Проверить расчёт
          </Button>
        )}
      >
        {t.version > 0 ? (
          <div className="flex flex-col gap-2 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-13 font-medium text-ink">Редакция {t.version}</span>
              <StatusPill tone="green">Текущая</StatusPill>
              <span className="ml-auto text-12 text-ink-3">{t.createdAt}</span>
            </div>
            <p className="text-13 text-ink-2">{t.model} · {money(t.amount, t.currency)} · срок оплаты {t.paymentDays} {plural(t.paymentDays, ['день', 'дня', 'дней'])}</p>
            {t.comment && <p className="text-12 text-ink-3">{t.comment}</p>}
          </div>
        ) : (
          <Row label="Редакции" readOnly><Value empty="Тариф ещё не сохранялся" /></Row>
        )}
        {!readOnly && (
          <div className="flex flex-col gap-2 px-4 py-3">
            <span className="text-13 text-ink-2">Комментарий к новой редакции</span>
            <textarea
              rows={2}
              value={s.tariffComment}
              onChange={(e) => set((x) => ({ ...x, tariffComment: e.target.value }))}
              placeholder="Что изменилось и почему"
              className="w-full resize-y rounded-10 bg-field px-3 py-2 text-13 text-ink outline-none placeholder:text-ink-3 focus:ring-2 focus:ring-focus"
            />
            <div className="flex justify-end">
              <Button
                variant="secondary"
                onClick={() => {
                  set((x) => ({ ...x, tariffComment: '', details: { ...x.details, tariff: { ...x.details.tariff, version: x.details.tariff.version + 1, comment: x.tariffComment, createdAt: now() } } }));
                  onToast(`Сохранена редакция тарифа ${t.version + 1}`);
                }}
              >
                Сохранить новую редакцию
              </Button>
            </div>
          </div>
        )}
      </Group>
    </Sheet>
  );
}

/* ───────────── Обработка ───────────── */

export function ProcessTab({ s, set, readOnly }: TabProps) {
  const r = s.details.route;
  const setR = (patch: Partial<ServiceDetails['route']>) => set((x) => ({ ...x, details: { ...x.details, route: { ...x.details.route, ...patch } } }));
  const hours = r.slaHours;
  const left = priorityCategories.filter((c) => !s.priority.includes(c));
  return (
    <Sheet>
      <Group title="Автоматические проверки" hint="Система проверяет заявление до передачи сотруднику">
        {s.checks.map((c) => (
          <ToggleRow key={c.id} label={c.label} hint={c.hint} on={c.on} readOnly={readOnly} onChange={(on) => set((x) => ({ ...x, checks: toggle(x.checks, c.id, on) }))} />
        ))}
      </Group>

      <Group
        title="Рассмотрение"
        hint="Вступает в силу через несколько минут после публикации; у поданных заявлений срок не меняется"
        aside={<StatusPill tone="green">Опубликовано</StatusPill>}
      >
        <TextRow
          label="Внутренний срок" hint="Целое число часов, не меньше одного. Срок для гражданина — во вкладке «Сведения»."
          numeric width="w-40" suffix="часов" readOnly={readOnly}
          value={String(hours)} display={hours ? `${hours} ${plural(hours, ['час', 'часа', 'часов'])}${hours % 24 === 0 ? ` · ${hours / 24} ${plural(hours / 24, ['день', 'дня', 'дней'])}` : ''}` : ''}
          onChange={(v) => setR({ slaHours: Number(v) || 0 })}
        />
        <ToggleRow
          label="Вторая подпись" hint="Решение утверждают два сотрудника. Отключайте, только если регламент допускает одну подпись."
          on={r.fourEyes} readOnly={readOnly} onChange={(fourEyes) => setR({ fourEyes })}
        />
      </Group>

      <Group title="Приоритет" hint="Льготные категории, чьи заявления рассматриваются первыми. Категория заявителя в заявлении не сохраняется.">
        <Row label="Категории" readOnly={readOnly}>
          {readOnly && !s.priority.length ? <Value empty="Не выбраны — обычный приоритет" /> : (
            <span className="flex w-full flex-wrap items-center gap-2">
              {s.priority.map((c) => (
                <span key={c} className="flex h-7 items-center gap-1 rounded-pill bg-field pl-3 pr-1 text-13 text-ink">
                  {c}
                  {!readOnly && (
                    <button type="button" aria-label={`Убрать «${c}»`} onClick={() => set((x) => ({ ...x, priority: x.priority.filter((p) => p !== c) }))} className="grid size-5 place-items-center rounded-full text-ink-3 hover:bg-press hover:text-ink">
                      <Icon name="x" size={12} />
                    </button>
                  )}
                </span>
              ))}
              {!readOnly && left.length > 0 && (
                <Select size="sm" value="" onChange={(e) => e.target.value && set((x) => ({ ...x, priority: [...x.priority, e.target.value] }))} className="w-56">
                  <option value="">Добавить категорию</option>
                  {left.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              )}
            </span>
          )}
        </Row>
      </Group>

      <Group title="Пакетные операции" hint="Обратимые действия над несколькими заявлениями сразу. Если всё выключено, пакетной обработки нет.">
        {s.batch.map((b) => (
          <ToggleRow key={b.id} label={b.label} hint={b.hint} on={b.on} readOnly={readOnly} onChange={(on) => set((x) => ({ ...x, batch: toggle(x.batch, b.id, on) }))} />
        ))}
      </Group>

      <MoreGroup>
        <CodeRow label="JSON маршрутизации" hint="Сервер проверяет только синтаксис" value={r.routingJson} readOnly={readOnly} onChange={(routingJson) => setR({ routingJson })} />
        <CodeRow label="JSON Low-Code-настроек" hint="Оставьте пустым, если такие настройки не нужны" value={s.lowcodeJson} readOnly={readOnly} onChange={(lowcodeJson) => set((x) => ({ ...x, lowcodeJson }))} />
      </MoreGroup>
    </Sheet>
  );
}

/* ───────────── Результат ───────────── */

export function ResultTab({ s, set, readOnly }: TabProps) {
  return (
    <Sheet>
      <Group title="Как гражданин получит документ">
        {s.delivery.map((d) => (
          <ToggleRow key={d.id} label={d.label} hint={d.hint} on={d.on} readOnly={readOnly} onChange={(on) => set((x) => ({ ...x, delivery: toggle(x.delivery, d.id, on) }))} />
        ))}
      </Group>

      <Group title="Шаблон документа" aside={<StatusPill>Не настроен</StatusPill>}>
        <div className="flex items-center justify-between gap-6 px-4 py-3">
          <p className="text-13 text-ink-2">
            Готовый документ собирается по HTML-шаблону. Чтобы услуга была готова, шаблон проходит проверку, утверждение и публикацию.
          </p>
          <ButtonLink to="/document-templates" variant="secondary" className="shrink-0">Открыть шаблоны</ButtonLink>
        </div>
      </Group>
    </Sheet>
  );
}

function now() {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date());
}

import { useState, type ReactNode } from 'react';
import { Icon, StatusPill } from '@/components';
import { cn } from '@/lib/cn';
import type { LocalizedText, ServiceDetails } from '@/mocks/builder/types';
import { Definition, LabeledControl, LocaleTabs, Notice, SectionKicker, controlClass } from '../components/primitives';

/**
 * Service-only cards of the stage panel (shown when the builder is bound to a
 * service). Figma 113:160 (НСИ), 114:160 (типичность), 114:183 (раскатка),
 * 114:320 (настройки), 114:457 (контент), 116:264 (тариф), 116:509 (регламент),
 * 120:234 (маршрут и SLA), 120:400 (матрица ПДн), 170:2 (шаблон документа).
 */

const FOREIGN = 'Опубликованная услуга принадлежит другому ведомству. Показана публичная версия только для чтения.';

export function SaveButton({ children, disabled, onClick, icon = true }: { children: ReactNode; disabled?: boolean; onClick?: () => void; icon?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex h-8 items-center gap-2 rounded-pill bg-field px-4 text-13 font-medium text-ink transition-colors hover:bg-press disabled:cursor-not-allowed disabled:text-ink-3 disabled:hover:bg-field"
    >
      {icon && <Icon name="check" size={16} />}
      {children}
    </button>
  );
}

function SmallSave({ children, disabled, onClick }: { children: ReactNode; disabled?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="h-8 shrink-0 rounded-pill bg-field px-4 text-13 font-medium text-ink hover:bg-press disabled:cursor-not-allowed disabled:text-ink-3 disabled:hover:bg-field"
    >
      {children}
    </button>
  );
}

function Divider() {
  return <hr className="my-5 border-line" />;
}

function SelectBox({ value, options, disabled, search, onChange, className, placeholder }: { value: string; options: string[]; disabled?: boolean; search?: boolean; onChange?: (v: string) => void; className?: string; placeholder?: string }) {
  return (
    <span className={cn('relative block', className)}>
      {search && <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />}
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.value)}
        className={cn(controlClass, 'h-9 appearance-none pr-10', search && 'pl-9')}
      >
        {options.map((o) => <option key={o} value={o}>{o || placeholder}</option>)}
      </select>
      <Icon name="chev-d" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
    </span>
  );
}

/* ───────────── НСИ ───────────── */

export function NsiSyncCard({ checkedAt }: { checkedAt: string }) {
  return (
    <section className="flex flex-col gap-3 rounded-14 bg-field-on-panel p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-14 font-medium text-ink">Синхронизация НСИ</h2>
          <p className="pt-[3px] text-13 text-ink-3">Текущее состояние связи услуги с источником service-names.</p>
        </div>
        <StatusPill tone="green">Синхронизировано</StatusPill>
      </div>
      <dl className="grid grid-cols-3 gap-3">
        <Definition term="Справочник">service-names</Definition>
        <Definition term="Обнаруженная версия справочника">1</Definition>
        <Definition term="Версия в рабочем содержимом">1</Definition>
        <Definition term="Версия в опубликованном содержимом">1</Definition>
        <Definition term="Ожидающая версия услуги">Нет данных</Definition>
        <Definition term="Последняя проверка">{checkedAt}</Definition>
      </dl>
    </section>
  );
}

/* ───────────── Типичность / раскатка ───────────── */

export function TypicalityCard({ value, readOnly }: { value: string; readOnly: boolean }) {
  const [v, setV] = useState(value);
  return (
    <section className="flex flex-col gap-3 rounded-14 bg-panel p-4">
      <div>
        <h2 className="text-14 font-medium text-ink">Типичность услуги</h2>
        <p className="max-w-[455px] pt-[3px] text-12 text-ink-3">Классификация изменяется без создания новой версии и без смены статуса публикации.</p>
      </div>
      <div className="flex flex-col">
        <span className="text-12 text-ink-2">Классификация</span>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 pt-[5px]">
          <span className="relative">
            <select value={v} disabled={readOnly} onChange={(e) => setV(e.target.value)} className={cn(controlClass, 'h-9 appearance-none pr-10')}>
              {['Типовая', 'Нетиповая', 'Не определена'].map((o) => <option key={o}>{o}</option>)}
            </select>
            <Icon name="chev-d" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
          </span>
          <SmallSave disabled={readOnly}>Сохранить классификацию</SmallSave>
        </div>
      </div>
      {readOnly && <p className="text-12 text-ink-3">Ваша роль не позволяет изменять эту классификацию.</p>}
    </section>
  );
}

export function RolloutCard({ value, readOnly }: { value: number; readOnly: boolean }) {
  const [v, setV] = useState(String(value));
  const invalid = !/^\d+$/.test(v) || Number(v) > 100;
  return (
    <section className="flex flex-col gap-3 rounded-14 bg-panel p-4">
      <div>
        <h2 className="text-14 font-medium text-ink">Поэтапная раскатка</h2>
        <p className="max-w-[455px] pt-[3px] text-12 text-ink-3">
          Управляет долей пользователей, которым доступна услуга, без создания версии и смены статуса публикации.
        </p>
      </div>
      <div className="flex flex-col">
        <span className="text-12 text-ink-2">Доступность, %</span>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 pt-[5px]">
          <input
            value={v}
            readOnly={readOnly}
            inputMode="numeric"
            placeholder="0–100"
            onChange={(e) => setV(e.target.value)}
            className={cn(controlClass, 'h-9', invalid && !readOnly && 'ring-2 ring-red')}
          />
          <SmallSave disabled={readOnly || invalid}>Сохранить раскатку</SmallSave>
        </div>
      </div>
      <p className="text-13 text-ink-2">100% — доступна всем; 0% — быстрый откат без снятия с публикации.</p>
      {readOnly && <p className="text-12 text-ink-3">Ваша роль не позволяет изменять долю раскатки.</p>}
    </section>
  );
}

/* ───────────── Настройки услуги (metadata) ───────────── */

export function MetadataEditor({ names, details, readOnly }: { names: LocalizedText; details: ServiceDetails; readOnly: boolean }) {
  const [category, setCategory] = useState(details.category);
  const [audience, setAudience] = useState(details.audience);
  return (
    <section className="flex flex-col pt-5">
      <SectionKicker>Настройки услуги</SectionKicker>
      <div className="mt-[18px] flex items-start gap-4 border border-line bg-field-on-panel p-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-14 font-medium text-ink">Привязанные решения DMN</h3>
          <p className="pt-1 text-13 text-ink">
            Добавьте до 32 опубликованных решений в порядке хранения в услуге. Порядок сохраняется, каждое решение можно добавить только один раз.
          </p>
          <p className="pt-4 text-13 text-ink-2">Решения DMN не привязаны.</p>
        </div>
        <button type="button" disabled={readOnly} className="flex shrink-0 items-center gap-2 rounded-pill bg-field px-4 py-2 text-13 font-medium text-ink disabled:text-ink-3">
          <Icon name="plus" size={16} />
          Добавить
          <br />
          решение
        </button>
      </div>
      <p className="pt-2 text-13 text-ink-2">
        Настройте тип услуги, раздел портала, аудиторию и развёрнутый процесс для этой редакции.
      </p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-4 pt-4">
        <LabeledControl label="Название (таджикский)">
          <textarea readOnly rows={2} value={names.tj} className={cn(controlClass, 'h-14 resize-none py-2 leading-5')} />
        </LabeledControl>
        <LabeledControl label="Название (русский)">
          <textarea readOnly rows={2} value={names.ru} className={cn(controlClass, 'h-14 resize-none py-2 leading-5')} />
        </LabeledControl>
        <LabeledControl label="Название (английский)">
          <input readOnly value={names.en} className={cn(controlClass, 'h-9')} />
        </LabeledControl>
        <LabeledControl label="Код ведомства">
          <input readOnly value={details.agencyCode} className={cn(controlClass, 'h-9')} />
        </LabeledControl>
      </div>
      <p className="pt-6 text-13 text-ink">
        Название услуги и ведомство управляются справочником НСИ service-names и здесь доступны только для чтения.
      </p>
      <Notice className="mt-1">
        Сохранение этих настроек создаст новую черновую редакцию. Текущая опубликованная редакция останется доступна гражданам до публикации черновика.
      </Notice>
      <div className="grid grid-cols-2 gap-x-4 gap-y-4 pt-5">
        <LabeledControl label="Тип услуги" hint="Выберите значение из административного справочника категорий.">
          <SelectBox search value={category} disabled={readOnly} onChange={setCategory} options={['Семья и дети', 'Связь и телекоммуникации', 'Документы и справки', 'Транспорт']} />
        </LabeledControl>
        <LabeledControl label="Код раздела портала" hint="Свободный код группировки на портале, не более 64 символов.">
          <input readOnly={readOnly} defaultValue={details.portalCategory} placeholder="Например: transport" maxLength={64} className={cn(controlClass, 'h-9')} />
        </LabeledControl>
        <LabeledControl label="Аудитория" hint="Пустое значение явно очищает аудиторию.">
          <SelectBox value={audience} disabled={readOnly} onChange={setAudience} options={['Физические лица', 'Юридические лица', 'Физические и юридические лица']} />
        </LabeledControl>
        <LabeledControl label="Развёрнутый процесс" hint="Выберите точную ссылку на процесс, который исполняет услугу.">
          <SelectBox value={details.processRef} disabled={readOnly} options={[details.processRef]} />
        </LabeledControl>
      </div>
      {readOnly && <Notice className="mt-6">{FOREIGN}</Notice>}
      <div className="flex justify-end pt-5">
        <SaveButton disabled={readOnly}>Сохранить настройки</SaveButton>
      </div>
    </section>
  );
}

/* ───────────── Контент услуги ───────────── */

type Loc3 = 'tj' | 'ru' | 'en';
const loc3 = [{ value: 'tj' as const, label: 'TJ' }, { value: 'ru' as const, label: 'RU' }, { value: 'en' as const, label: 'EN' }];

function LocalizedArea({ title, value, hint, rows = 6, readOnly, placeholders }: { title: string; value: LocalizedText; hint: string; rows?: number; readOnly: boolean; placeholders: LocalizedText }) {
  const [loc, setLoc] = useState<Loc3>('tj');
  const [text, setText] = useState(value);
  return (
    <div className="flex flex-col">
      <h3 className="pb-3 text-14 font-medium text-ink">{title}</h3>
      <LocaleTabs label={title} options={loc3} value={loc} onChange={setLoc} className="w-[420px]" />
      <textarea
        rows={rows}
        readOnly={readOnly}
        value={text[loc]}
        placeholder={placeholders[loc]}
        onChange={(e) => setText({ ...text, [loc]: e.target.value })}
        className={cn(controlClass, 'mt-4 h-[180px] resize-y py-3 leading-5')}
      />
      <p className="pt-3 text-13 text-ink-2">{hint}</p>
    </div>
  );
}

export function ContentEditor({ details, readOnly }: { details: ServiceDetails; readOnly: boolean }) {
  const ph = (tj: string, ru: string, en: string) => ({ tj, ru, en });
  return (
    <section className="flex flex-col">
      <Divider />
      <SectionKicker>Контент услуги</SectionKicker>
      <p className="max-w-[500px] pt-3 text-13 text-ink-2">
        Настройте описания, требования, документы, порядок оказания и поля идентификации черновика для граждан.
      </p>
      <div className="pt-6">
        <LocalizedArea title="Описание услуги" value={details.description} hint="Не более 10000 символов." readOnly={readOnly}
          placeholders={ph('Тавсифи хизматро ворид кунед...', 'Введите описание услуги...', 'Enter a service description...')} />
      </div>
      <Divider />
      <LocalizedArea title="Требования" value={details.requirements} hint="Укажите один пункт в каждой строке. Пустое поле явно очищает блок этого языка." readOnly={readOnly}
        placeholders={ph('Талаботро ворид кунед...', 'Введите требования...', 'Enter requirements...')} />
      <Divider />
      <LocalizedArea title="Необходимые документы" value={details.documents} hint="Укажите один пункт в каждой строке. Пустое поле явно очищает блок этого языка." readOnly={readOnly}
        placeholders={ph('Ҳуҷҷатҳои заруриро ворид кунед...', 'Введите необходимые документы...', 'Enter required documents...')} />
      <Divider />
      <LocalizedArea title="Порядок оказания" value={details.instructions} hint="Опишите порядок получения услуги на выбранном языке." readOnly={readOnly}
        placeholders={ph('Тартиби хизматрасониро шарҳ диҳед...', 'Опишите порядок оказания услуги...', 'Describe the service procedure...')} />
      <Divider />
      <h3 className="text-14 font-medium text-ink">Идентификация черновика</h3>
      <label className="flex flex-col pt-3">
        <span className="pb-1.5 text-13 font-medium text-ink">Ключевые поля формы для черновика</span>
        <textarea readOnly={readOnly} rows={4} placeholder={'Например: pinfl\ndocumentNumber'} className={cn(controlClass, 'h-[130px] resize-y py-3 leading-5')} />
      </label>
      <p className="pt-6 text-13 text-ink-2">
        Укажите по одному имени поля Form.io в строке. Вместе они определяют существующий черновик услуги.
      </p>
      {readOnly && <Notice className="mt-5">{FOREIGN}</Notice>}
      <div className="flex justify-end pt-5">
        <SaveButton disabled={readOnly}>Сохранить контент</SaveButton>
      </div>
      <Divider />
    </section>
  );
}

/* ───────────── Тариф ───────────── */

const tariffModels = ['Фиксированная сумма', 'Расчётная сумма', 'Показатели × нормативное значение', 'Бесплатная услуга'];

export function TariffSummary({ tariff, readOnly }: { tariff: ServiceDetails['tariff']; readOnly: boolean }) {
  const [model, setModel] = useState(tariff.model);
  const amount = `${new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2 }).format(tariff.amount)} ${tariff.currency}`;
  const input = cn(controlClass, 'h-9');
  return (
    <section className="flex flex-col pt-6">
      <div className="border-t border-line pt-4">
        <SectionKicker>Текущий тариф</SectionKicker>
        <p className="pt-3 text-13 text-ink-2">Тариф и условия оплаты, загруженные напрямую из API тарифа услуги.</p>
      </div>
      <div className="mt-4 grid grid-cols-3 border-l border-t border-line">
        {[
          ['Статус оплаты', <StatusPill key="p" tone="green">Платно</StatusPill>],
          ['Сумма', amount],
          ['Модель расчёта', tariff.model],
          ['Версия', String(tariff.version)],
          ['Срок оплаты', `${tariff.paymentDays} дней`],
          ['', ''],
        ].map(([k, v], i) => (
          <div key={i} className="flex min-h-[56px] items-center justify-between gap-3 border-b border-r border-line px-4 py-3">
            <span className="text-13 text-ink-2">{k}</span>
            <span className="text-right text-13 text-ink">{v}</span>
          </div>
        ))}
      </div>
      <div className="mt-5 flex items-start gap-4 border border-line bg-field-on-panel p-4">
        <div className="min-w-0 flex-1">
          <SectionKicker>Проверка расчёта</SectionKicker>
          <p className="max-w-[400px] pt-2 text-13 text-ink-2">
            Запускает на сервере текущую сохранённую редакцию тарифа. Несохранённые изменения редактора не учитываются.
          </p>
        </div>
        <button type="button" disabled={readOnly} className="flex h-8 shrink-0 items-center gap-2 rounded-pill px-3 text-13 font-medium text-ink hover:bg-hover disabled:text-ink-3">
          <Icon name="refresh" size={16} />
          Рассчитать текущий тариф
        </button>
      </div>
      <Divider />
      <SectionKicker>История редакций</SectionKicker>
      <p className="pt-3 text-13 text-ink-2">Все сохранённые редакции тарифа, начиная с самой новой.</p>
      <div className="mt-4 border border-line bg-field-on-panel p-4">
        <div className="flex items-center justify-between">
          <span className="text-14 font-medium text-ink">Редакция {tariff.version}</span>
          <StatusPill tone="green">Текущая</StatusPill>
        </div>
        <dl className="grid grid-cols-3 gap-x-3 gap-y-4 pt-3">
          <Definition term="Модель расчёта">{tariff.model}</Definition>
          <Definition term="Сумма">{amount}</Definition>
          <Definition term="Срок оплаты">{tariff.paymentDays}</Definition>
          <Definition term="Создана">{tariff.createdAt}</Definition>
          <Definition term="Автор"><span className="break-all">{tariff.author}</span></Definition>
        </dl>
        <p className="mt-4 border-t border-line pt-4 text-13 text-ink-2">{tariff.comment}</p>
      </div>
      <Divider />
      <SectionKicker>Создание новой редакции тарифа</SectionKicker>
      <p className="pt-3 text-13 text-ink-2">
        При сохранении создаётся новая редакция. Текущая редакция останется в истории тарифов.
      </p>
      <p className="pt-4 text-13 font-medium text-ink">Модель расчёта</p>
      <div role="tablist" aria-label="Модель расчёта" className="mt-2 flex gap-2 overflow-x-auto border-b border-line">
        {tariffModels.map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={model === m}
            disabled={readOnly && model !== m}
            onClick={() => setModel(m)}
            className={cn(
              'shrink-0 whitespace-nowrap border-b-2 px-2 pb-2.5 pt-2.5 text-13 font-medium transition-colors',
              model === m ? 'border-blue text-blue-ink' : 'border-transparent text-ink-2 hover:text-ink disabled:hover:text-ink-2',
            )}
          >
            {m}
          </button>
        ))}
      </div>
      {model === 'Бесплатная услуга' ? (
        <p className="pt-6 text-13 text-ink-2">Гражданин не оплачивает услугу. Сумма и срок оплаты не требуются.</p>
      ) : (
        <>
          <div className="grid grid-cols-[minmax(0,1fr)_220px] gap-4 pt-6">
            <LabeledControl label="Сумма" required><input readOnly={readOnly} defaultValue={tariff.amount} className={input} /></LabeledControl>
            <LabeledControl label="Валюта (ISO 4217)" required><input readOnly={readOnly} defaultValue={tariff.currency} className={input} /></LabeledControl>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-6">
            <LabeledControl label="Код получателя"><input readOnly={readOnly} placeholder="Необязательно" className={input} /></LabeledControl>
            <LabeledControl label="Срок оплаты (дни)"><input readOnly={readOnly} defaultValue={tariff.paymentDays} className={input} /></LabeledControl>
          </div>
          <p className="pt-5 text-13 font-medium text-ink">Оплата после одобрения</p>
          <p className="pt-2 text-13 text-ink">
            Необязательная вторая оплата в валюте тарифа. Укажите сумму и срок вместе. Срок отсчитывается от подписи решения. Совместимость процесса проверяется при сборке релиза.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-1">
            <LabeledControl label="Плата за выдачу"><input readOnly={readOnly} placeholder="Необязательно" className={input} /></LabeledControl>
            <LabeledControl label="Срок оплаты выдачи (дни)"><input readOnly={readOnly} placeholder="Необязательно" className={input} /></LabeledControl>
            <LabeledControl label="Код получателя платы за выдачу"><input readOnly={readOnly} placeholder="Необязательно" className={input} /></LabeledControl>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-6">
            <LabeledControl label="Типы заявителей, оплачивающих выдачу"><input readOnly={readOnly} placeholder="Необязательно" className={input} /></LabeledControl>
          </div>
          <p className="pt-5 text-13 text-ink">
            Пусто — все заявители. Иначе укажите через запятую: INDIVIDUAL, INDIVIDUAL_ENTREPRENEUR, LEGAL_ENTITY. При ограничении форма релиза должна содержать applicantType.
          </p>
          <p className="pt-3 text-13 text-ink">
            Для платных тарифов FIXED и CALCULATED в процессах typical-review и svc-xxxxxx положительный срок оплаты обязателен при сборке релиза. Сохранить черновик без срока можно.
          </p>
        </>
      )}
      <LabeledControl label="Комментарий к редакции" hint="Комментарий будет сохранён вместе с новой редакцией тарифа." className="pt-3">
        <textarea readOnly={readOnly} rows={3} defaultValue={tariff.comment} className={cn(controlClass, 'h-24 resize-y py-3 leading-5')} />
      </LabeledControl>
      {readOnly && <Notice className="mt-6">{FOREIGN}</Notice>}
      <div className="flex justify-end pt-5">
        <SaveButton disabled={readOnly}>Сохранить новую редакцию</SaveButton>
      </div>
    </section>
  );
}

/* ───────────── Срок и условия оказания ───────────── */

export function RegulationEditor({ regulation, readOnly }: { regulation: ServiceDetails['regulation']; readOnly: boolean }) {
  const [lang, setLang] = useState<'tg' | 'ru'>('ru');
  return (
    <section className="flex flex-col pt-5">
      <SectionKicker>Срок и условия оказания</SectionKicker>
      <p className="max-w-[601px] pt-3 text-13 text-ink-2">
        Настройте срок исполнения, необходимые документы и основания для отказа по этой услуге.
      </p>
      <LabeledControl
        label="Срок исполнения (рабочие дни)"
        hint="Укажите целое неотрицательное число или оставьте поле пустым."
        className="w-[320px] pt-6"
      >
        <input readOnly={readOnly} defaultValue={regulation.termDays} inputMode="numeric" className={cn(controlClass, 'h-9')} />
      </LabeledControl>
      <LocaleTabs
        label="Язык условий услуги"
        className="mt-7 w-[232px] [&_[aria-selected=true]]:text-blue-ink"
        options={[{ value: 'tg', label: 'Тоҷикӣ' }, { value: 'ru', label: 'Русский' }]}
        value={lang}
        onChange={setLang}
      />
      <div className="grid grid-cols-2 gap-4 pt-5">
        <LabeledControl label="Необходимые документы" hint="Укажите каждый документ с новой строки.">
          <textarea key={`d-${lang}`} readOnly={readOnly} defaultValue={regulation.documents[lang]} rows={3} className={cn(controlClass, 'h-[110px] resize-y py-3 leading-5')} />
        </LabeledControl>
        <LabeledControl label="Основания для отказа" hint="Укажите каждое основание с новой строки.">
          <textarea key={`r-${lang}`} readOnly={readOnly} defaultValue={regulation.refusalGrounds[lang]} rows={3} className={cn(controlClass, 'h-[110px] resize-y py-3 leading-5')} />
        </LabeledControl>
      </div>
      <Notice className="mt-5">Сохраняются только изменённые языковые списки. Пустой изменённый список удаляет все пункты для выбранного языка.</Notice>
      {readOnly && <Notice className="mt-3">{FOREIGN}</Notice>}
      <div className="flex justify-end pt-5">
        <SaveButton disabled={readOnly}>Сохранить условия</SaveButton>
      </div>
    </section>
  );
}

/* ───────────── Маршрут и внутренний SLA ───────────── */

const batchOps = [
  { id: 'distribute', title: 'Распределить', text: 'Распределить выбранные заявления между ответственными специалистами.' },
  { id: 'claim', title: 'Взять в работу', text: 'Забрать выбранные заявления из общей очереди.' },
  { id: 'export', title: 'Экспортировать', text: 'Выгрузить срез выбранных записей очереди.' },
  { id: 'requeue', title: 'Вернуть в очередь', text: 'Вернуть выбранные заявления в общую очередь.' },
] as const;

function CheckCard({ title, text, checked, disabled, onChange }: { title: string; text: string; checked: boolean; disabled: boolean; onChange: (v: boolean) => void }) {
  return (
    <label
      className={cn(
        'flex items-start gap-3 rounded-14 border p-4',
        checked ? 'border-blue/50 bg-blue-tint/60' : 'border-line bg-field-on-panel',
        disabled ? 'cursor-default' : 'cursor-pointer',
      )}
    >
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-[18px] shrink-0 accent-[var(--blue)]" />
      <span className={cn('flex flex-col', disabled && 'opacity-60')}>
        <span className="text-13 font-medium text-ink">{title}</span>
        <span className="pt-0.5 text-12 text-ink-3">{text}</span>
      </span>
    </label>
  );
}

export function ServiceConfigEditor({ route, readOnly }: { route: ServiceDetails['route']; readOnly: boolean }) {
  const [fourEyes, setFourEyes] = useState(route.fourEyes);
  const [ops, setOps] = useState<Record<string, boolean>>(route.batchOps);
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const json = cn(controlClass, 'h-[180px] resize-y py-3 font-mono text-12 leading-5');
  return (
    <section className="flex flex-col pt-5">
      <SectionKicker aside={<StatusPill tone="green">Опубликовано</StatusPill>}>Маршрут и внутренний SLA</SectionKicker>
      <p className="max-w-[470px] pt-1 text-13 text-ink-2">
        Настройте внутренний срок обработки и данные маршрутизации, используемые при исполнении услуги.
      </p>
      <LabeledControl
        label="Внутренний SLA (часы)"
        hint="Укажите целое число не меньше одного. Нормативный срок исполнения остаётся в условиях услуги."
        className="w-[320px] pt-6"
      >
        <input readOnly={readOnly} defaultValue={route.slaHours} inputMode="numeric" className={cn(controlClass, 'h-9')} />
      </LabeledControl>

      <fieldset className="mt-6 border border-line bg-panel p-4">
        <legend className="sr-only">Контроль подписания решения</legend>
        <h3 className="text-14 font-medium text-ink">Контроль подписания решения</h3>
        <p className="pt-2 text-13 text-ink-3">
          Укажите, должен ли второй сотрудник подписать решение по услуге до его окончательного утверждения.
        </p>
        <div className="pt-4">
          <CheckCard
            title="Требовать вторую подпись (принцип четырёх глаз)"
            text="По умолчанию включено. Отключайте только если утверждённый регламент ведомства допускает одну подпись."
            checked={fourEyes}
            disabled={readOnly}
            onChange={setFourEyes}
          />
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-4 pt-2">
        <LabeledControl label="JSON маршрутизации" hint="Введите корректный JSON. Сейчас сервер проверяет только синтаксис и не предоставляет типизированную схему маршрутизации.">
          <textarea readOnly={readOnly} defaultValue={route.routingJson} placeholder="Пример JSON маршрутизации" spellCheck={false} className={json} />
        </LabeledControl>
        <LabeledControl label="JSON Low-Code-настроек" hint="Введите корректный JSON для Low-Code-поведения этой услуги. Оставьте поле пустым, если такие настройки не нужны.">
          <textarea readOnly={readOnly} placeholder="Пример JSON Low-Code-настроек" spellCheck={false} className={json} />
        </LabeledControl>
      </div>

      <section className="mt-6 border border-line bg-panel p-4">
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-14 font-medium text-ink">Льготные категории с приоритетом</h3>
          <span className="rounded-pill bg-field px-2 py-0.5 text-12 text-ink-2">{categories.length} из 32</span>
        </div>
        <p className="max-w-[510px] pt-1 text-13 text-ink-3">
          Выберите коды льготных категорий, которые дают заявлениям по этой услуге приоритет. Чувствительная категория заявителя в заявлении не сохраняется.
        </p>
        {categories.length === 0 ? (
          <p className="pt-3 text-13 text-ink-3">Льготные категории не выбраны. Заявления получают обычный приоритет.</p>
        ) : (
          <ul className="flex flex-wrap gap-2 pt-3">
            {categories.map((c) => (
              <li key={c} className="flex items-center gap-1 rounded-pill bg-field py-1 pl-3 pr-1 text-13 text-ink">
                {c}
                <button type="button" aria-label={`Удалить ${c}`} onClick={() => setCategories(categories.filter((x) => x !== c))} className="grid size-6 place-items-center rounded-full hover:bg-press">
                  <Icon name="x" size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <LabeledControl label="Добавить льготную категорию" className="w-[520px] pt-4">
          <SelectBox
            search
            disabled={readOnly}
            value={category}
            onChange={(v) => { setCategory(''); if (v && !categories.includes(v)) setCategories([...categories, v]); }}
            placeholder="Выберите категорию"
            options={['', 'Ветераны войны', 'Лица с инвалидностью I группы', 'Многодетные семьи', 'Пенсионеры']}
          />
        </LabeledControl>
      </section>

      <fieldset className="mt-6 border border-line bg-panel p-4">
        <legend className="sr-only">Разрешённые пакетные операции</legend>
        <h3 className="text-14 font-medium text-ink">Разрешённые пакетные операции</h3>
        <p className="pt-2 text-13 text-ink-3">
          Включите только обратимые операции, которые специалист может выполнять сразу над несколькими заявлениями. Если ничего не выбрано, пакетная обработка для услуги отключена.
        </p>
        <div className="grid grid-cols-2 gap-3 pt-4">
          {batchOps.map((op) => (
            <CheckCard key={op.id} title={op.title} text={op.text} checked={ops[op.id]} disabled={readOnly} onChange={(v) => setOps({ ...ops, [op.id]: v })} />
          ))}
        </div>
      </fieldset>
      <Notice>
        У конфигурации собственный цикл: сохраните черновик, отправьте его на проверку, согласуйте, затем опубликуйте. Только опубликованная конфигурация выполняет требование готовности маршрута.
      </Notice>
      <Notice className="mt-3">
        Опубликованные настройки вступят в силу при обработке заявлений в течение нескольких минут. Для ранее поданных заявлений назначенный при подаче SLA не изменится.
      </Notice>

      <div className="mt-6 border-t border-line pt-6">
        <h3 className="text-16 font-medium text-ink">Матрица обработки персональных данных</h3>
        <p className="max-w-[580px] pt-2 text-13 text-ink-3">
          Управление целями, полями данных, источниками, получателями, владельцами, правовыми основаниями, сроками хранения и действиями при отзыве согласия для этой услуги.
        </p>
      </div>
    </section>
  );
}

/* ───────────── Шаблон результирующего документа ───────────── */

export function DocumentTemplateSection({ readOnly }: { readOnly: boolean }) {
  return (
    <section className="flex flex-col pt-5">
      <SectionKicker aside={<StatusPill tone="gray">Не настроено</StatusPill>}>Шаблон результирующего документа</SectionKicker>
      <p className="max-w-[540px] pt-1 text-13 text-ink-2">
        Создайте HTML-шаблон результата для этой услуги и проведите его через проверку, утверждение и публикацию.
      </p>
      {readOnly && <Notice className="mt-5">{FOREIGN}</Notice>}
      <Notice className="mt-3">Для готовности услуги шаблон должен пройти состояния: черновик → проверка → утверждение → публикация.</Notice>
    </section>
  );
}

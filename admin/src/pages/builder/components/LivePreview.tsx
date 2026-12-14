import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, StatusPill, Tile } from '@/components';
import { cn } from '@/lib/cn';
import logo from '@/assets/logo.png';
import { previewCopy, type PreviewCopy } from '@/mocks/builder/previewCopy';
import type { BuilderField, ConfirmationFieldId, FormLayout, Locale, LocalizedText, StageId } from '@/mocks/builder/types';

const notSpecified: Record<Locale, string> = { tj: 'Нишон дода нашудааст', ru: 'Не указан', en: 'Not specified' };

function text(l: LocalizedText, loc: Locale) {
  return (l[loc] || l.ru || l.tj || '').trim();
}

function money(amount: number, loc: Locale) {
  return new Intl.NumberFormat(loc === 'en' ? 'en-US' : 'ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
}

/**
 * Figma 118:275 "ServiceBuilderLivePreview": sticky right column with the citizen
 * preview of the active stage (web-dev ServiceBuilderLivePreview + ServiceBuilderPreview).
 */
export function LivePreview({
  stage, citizenStages, names, fields, layout, confirmationFields, tariff, isService, onBack, onNext, onSubmit,
}: {
  stage: StageId;
  citizenStages: StageId[];
  names: LocalizedText;
  fields: BuilderField[];
  layout: FormLayout;
  confirmationFields: ConfirmationFieldId[];
  tariff: { amount: number; currency: string } | null;
  isService: boolean;
  onBack: () => void;
  onNext: () => void;
  onSubmit: () => void;
}) {
  const [locale, setLocale] = useState<Locale>('ru');
  const t = previewCopy[locale];
  const citizen = citizenStages.includes(stage);
  const serviceName = text(names, locale) || t.untitledForm;
  const wizard = stage === 'fields' && layout.display === 'wizard';
  const tariffLabel = tariff ? `${money(tariff.amount, locale)} ${tariff.currency}` : notSpecified[locale];

  return (
    <aside aria-label="Предпросмотр" className="flex h-full flex-col gap-4 overflow-y-auto px-4 pb-10 pt-5">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="text-11 text-ink-3">Предпросмотр</span>
          <h2 className="text-16 font-medium text-ink">
            {citizen ? 'путь гражданина · в реальном времени' : 'гражданин увидит после отправки'}
          </h2>
        </div>
        <div role="group" aria-label="Язык предпросмотра" className="flex shrink-0 items-center gap-0.5 rounded-pill bg-field p-[3px]">
          {(['tj', 'ru', 'en'] as const).map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={locale === l}
              onClick={() => setLocale(l)}
              className={cn(
                'grid min-h-6 min-w-[30px] place-items-center rounded-pill text-11 font-medium',
                locale === l ? 'bg-panel text-blue-ink' : 'text-ink-3 hover:text-ink',
              )}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="shrink-0 rounded-18 bg-panel p-4">
        <div className="flex flex-col">
          <div className="flex items-center gap-[7px]">
            <img src={logo} alt="" className="size-6 object-contain" />
            <b className="text-14 font-medium text-ink">eKhizmat</b>
          </div>
          <h3 className="pt-3 text-20 font-medium text-ink">{serviceName}</h3>
        </div>

        {stage === 'confirm' && <ConfirmPreview t={t} ids={confirmationFields} />}
        {stage === 'fields' && (wizard ? (
          <WizardPreview t={t} fields={fields} layout={layout} locale={locale} />
        ) : (
          <StageBody title={t.fields.title} lead={t.fields.description}>
            {fields.length ? (
              <div className="flex flex-col gap-4 pt-4">
                {fields.map((f) => <PreviewField key={f.id} field={f} locale={locale} t={t} />)}
              </div>
            ) : (
              <p className="pt-4 text-13 text-ink-3">{t.fields.empty}</p>
            )}
          </StageBody>
        ))}
        {stage === 'delivery' && (
          <StageBody title={t.delivery.title} lead={t.delivery.description}>
            <div className="flex items-start gap-3 px-4 pt-4">
              <Tile tone="blue" shape="circle" size={34}><Icon name="wallet" size={17} /></Tile>
              <div className="min-w-0 flex-1">
                <b className="block text-14 font-medium text-ink">{t.delivery.digital}</b>
                <p className="pt-1 text-13 text-ink-2">{t.delivery.digitalDescription}</p>
              </div>
              <b className="text-14 font-medium text-ink">{t.delivery.immediately}</b>
            </div>
            <div className="mt-4 flex items-start gap-3 rounded-14 bg-blue-tint px-4 py-3">
              <Icon name={tariff ? 'money' : 'check'} size={20} className="mt-px shrink-0 text-blue-ink" />
              <p className="text-13 text-ink-2">
                {t.delivery.fee}: {tariffLabel}
              </p>
            </div>
          </StageBody>
        )}
        {stage === 'review' && (
          <StageBody title={t.review.title} lead={t.review.description}>
            <div className="mt-4 overflow-hidden rounded-18 bg-panel">
              <Row k={t.review.service} v={t.review.serviceValue} />
              {isService && <Row k={t.review.payment} v={tariffLabel} border />}
            </div>
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-14 bg-blue-tint p-3">
              <input type="checkbox" className="mt-px size-4 shrink-0 accent-[var(--blue)]" />
              <span className="text-13 text-ink">{t.review.consent}</span>
            </label>
          </StageBody>
        )}
        {stage === 'checks' && (
          <div className="pt-2">
            <div className="flex items-center gap-2 border-b border-line-in py-2">
              <Icon name="check" size={18} className="shrink-0 text-green-solid" />
              <span className="flex-1 text-13 text-ink">{t.checks.automaticPassed}</span>
              <StatusPill tone="green">{t.checks.matched}</StatusPill>
            </div>
            <div className="flex items-center gap-2 py-2">
              <Icon name="clock" size={18} className="shrink-0 text-amber-glyph" />
              <span className="flex-1 text-13 text-ink">{t.checks.agencyReview}</span>
              <span className="inline-flex h-[22px] items-center rounded-pill bg-field px-2.5 text-12 text-ink-2">{t.checks.started}</span>
            </div>
          </div>
        )}
        {stage === 'route' && (
          <div className="px-4 pb-4 pt-4">
            <div className="flex items-stretch gap-4">
              <div>
                <p className="text-12 text-ink-3">{t.route.reviewTime}</p>
                <p className="pt-1 text-20 font-medium text-ink">{t.route.duration}</p>
              </div>
              <span className="w-px bg-line" />
            </div>
            <span className="mt-4 inline-flex rounded-pill bg-blue-tint px-2.5 py-0.5 text-12 text-blue-ink">{t.route.queued}</span>
            <p className="pt-4 text-13 text-ink">{t.route.queueDetail}</p>
          </div>
        )}
        {stage === 'issue' && (
          <div className="flex items-start gap-3 px-4 pb-4 pt-4">
            <Tile tone="teal" shape="soft" size={38}><Icon name="doc" size={19} /></Tile>
            <div className="min-w-0 flex-1">
              <b className="block text-14 font-medium text-ink">{t.issue.document}</b>
              <p className="pt-1 text-13 text-ink-2">{t.issue.description}</p>
            </div>
            <Icon name="qr" size={36} className="shrink-0 text-ink-2" />
          </div>
        )}

        {citizen && !wizard && (
          <div className="flex gap-2 pt-3">
            {stage !== citizenStages[0] && (
              <button type="button" onClick={onBack} className="h-8 flex-1 rounded-pill bg-field px-4 text-13 font-medium text-ink hover:bg-press">
                {t.back}
              </button>
            )}
            <button
              type="button"
              onClick={stage === 'review' ? onSubmit : onNext}
              className="min-h-8 flex-1 rounded-pill bg-blue px-4 text-13 font-medium text-white hover:bg-blue-hover"
            >
              {stage === 'review' ? t.submit : t.continue}
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

function StageBody({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  return (
    <div className="pt-4">
      <h4 className="text-16 font-medium text-ink">{title}</h4>
      <p className="pt-1 text-13 text-ink-2">{lead}</p>
      {children}
    </div>
  );
}

function Row({ k, v, border }: { k: string; v: string; border?: boolean }) {
  return (
    <div className={cn('flex items-start justify-between gap-4 px-4 py-3', border && 'border-t border-line-in')}>
      <span className="text-13 text-ink-3">{k}</span>
      <span className="text-right text-13 text-ink">{v}</span>
    </div>
  );
}

function RegistryChip({ value, tag }: { value: string; tag: string }) {
  return (
    <>
      <span className="mt-2 inline-flex min-h-8 w-fit items-center rounded-pill bg-field px-3 text-13 text-ink">{value}</span>
      <span className="flex items-center gap-1.5 pt-2.5 text-12 text-ink-3">
        <Icon name="check" size={12} className="text-green" />
        {tag}
      </span>
    </>
  );
}

function ConfirmPreview({ t, ids }: { t: PreviewCopy; ids: ConfirmationFieldId[] }) {
  const all: { id: ConfirmationFieldId; label: string; value: string }[] = [
    { id: 'applicant', label: t.confirm.applicant, value: t.confirm.applicantValue },
    { id: 'registeredAddress', label: t.confirm.registeredAddress, value: t.confirm.addressValue },
    { id: 'family', label: t.confirm.family, value: t.confirm.familyValue },
    { id: 'passport', label: t.confirm.passport, value: t.confirm.passportValue },
    { id: 'income', label: t.confirm.income, value: t.confirm.incomeValue },
  ];
  return (
    <StageBody title={t.confirm.title} lead={t.confirm.description}>
      <div className="flex flex-col gap-4 pt-4">
        {all.filter((e) => ids.includes(e.id)).map((e) => (
          <div key={e.id} className="flex flex-col">
            <span className="text-13 font-medium text-ink">{e.label}</span>
            <RegistryChip value={e.value} tag={t.confirm.registry} />
          </div>
        ))}
      </div>
    </StageBody>
  );
}

function WizardPreview({ t, fields, layout, locale }: { t: PreviewCopy; fields: BuilderField[]; layout: FormLayout; locale: Locale }) {
  const steps = layout.steps.filter((s) => fields.some((f) => (f.step ?? layout.steps[0]?.key) === s.key));
  const [index, setIndex] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const current = Math.min(index, Math.max(steps.length - 1, 0));
  const step = steps[current];
  const visible = fields.filter((f) => (f.step ?? layout.steps[0]?.key) === step?.key);

  const shown = useRef(current);
  useEffect(() => {
    // Bring the step's first field into view on step change (not on mount).
    // Scroll only the preview column (scrollIntoView would also move the page).
    const pane = top.current?.closest('aside');
    if (shown.current !== current && pane && top.current) pane.scrollTop = top.current.offsetTop - 24;
    shown.current = current;
  }, [current]);

  return (
    <div ref={top} className="flex flex-col gap-4 pt-0">
      <p className="text-13 text-ink-2">{t.wizardHelp}</p>
      {steps.length > 0 && (
        <span aria-live="polite" className="inline-flex h-5 w-fit items-center rounded-pill bg-blue-tint px-2.5 text-12 text-blue-ink">
          {t.wizardProgress.replace('{current}', String(current + 1)).replace('{total}', String(steps.length))}
        </span>
      )}
      <div className="flex flex-col gap-[18px]">
        {visible.map((f) => <PreviewField key={f.id} field={f} locale={locale} t={t} asInput />)}
        {!steps.length && <p className="text-13 text-ink-3">{t.fields.empty}</p>}
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          disabled={current <= 0}
          onClick={() => setIndex(current - 1)}
          className="h-8 rounded-pill bg-field px-4 text-13 font-medium text-ink hover:bg-press disabled:opacity-45 disabled:hover:bg-field"
        >
          {t.back}
        </button>
        <button
          type="button"
          disabled={current >= steps.length - 1}
          onClick={() => setIndex(current + 1)}
          className="h-8 rounded-pill bg-blue px-4 text-13 font-medium text-white hover:bg-blue-hover disabled:opacity-45 disabled:hover:bg-blue"
        >
          {t.continue}
        </button>
      </div>
    </div>
  );
}

/** One field as the citizen sees it (web-dev PreviewField). `asInput` = Form.io wizard rendering. */
function PreviewField({ field, locale, t, asInput }: { field: BuilderField; locale: Locale; t: PreviewCopy; asInput?: boolean }) {
  const label = text(field.label, locale);
  const placeholder = text(field.placeholder, locale);
  const help = text(field.help, locale);
  const req = field.required ? <span className="text-red"> *</span> : null;
  const labelEl = <span className="text-13 font-medium text-ink">{label}{req}</span>;
  const helpEl = help ? <p className="pt-1.5 text-12 text-ink-3">{help}</p> : null;
  const input = 'mt-2 h-9 w-full rounded-10 bg-field px-3 text-13 text-ink outline-none placeholder:text-ink-3 focus:ring-2 focus:ring-focus';

  if (field.type === 'divider') return <hr className="border-line-in" />;
  if (field.type === 'static-text') return <p className="text-13 text-ink-2">{label}</p>;

  if (field.type === 'consent') {
    return (
      <label className="flex cursor-pointer items-start gap-3 rounded-14 bg-blue-tint p-4">
        <input type="checkbox" className="mt-px size-4 shrink-0 accent-[var(--blue)]" />
        <span className="text-13 text-ink">{label}{req}</span>
      </label>
    );
  }

  if (field.type === 'source' && !asInput) {
    return (
      <div className="flex flex-col">
        {labelEl}
        <RegistryChip value={t.field.sampleData} tag={field.source || t.field.registry} />
      </div>
    );
  }

  if (field.type === 'address') {
    return (
      <div className="flex flex-col">
        {labelEl}
        <RegistryChip value={t.field.sampleAddress} tag={t.field.addressRegistry} />
      </div>
    );
  }

  if (['select', 'multi-select', 'conditional-select'].includes(field.type)) {
    return (
      <label className="flex flex-col">
        {labelEl}
        <span className="relative">
          <select defaultValue="" className={cn(input, 'appearance-none pr-10')}>
            {placeholder && <option value="" disabled>{placeholder}</option>}
            {field.options.map((o) => <option key={o.value} value={o.value}>{text(o.label, locale)}</option>)}
          </select>
          <Icon name="chev-d" size={16} className="pointer-events-none absolute right-3 top-[calc(50%+4px)] -translate-y-1/2 text-ink-3" />
        </span>
        {helpEl}
      </label>
    );
  }

  if (field.type === 'segment' || field.type === 'checkboxes') {
    return (
      <fieldset className="flex flex-col">
        <legend>{labelEl}</legend>
        <div className="mt-2 flex flex-wrap gap-1 rounded-pill bg-field p-1">
          {field.options.slice(0, 4).map((o, i) => (
            <label key={o.value} className="flex-1 cursor-pointer">
              <input type={field.type === 'segment' ? 'radio' : 'checkbox'} name={`pv-${field.id}`} defaultChecked={i === 0 && field.type === 'segment'} className="peer sr-only" />
              <span className="block rounded-pill px-3 py-2 text-center text-13 text-ink-2 peer-checked:bg-panel peer-checked:text-ink">
                {text(o.label, locale)}
              </span>
            </label>
          ))}
        </div>
        {helpEl}
      </fieldset>
    );
  }

  if (field.type === 'date' || field.type === 'time') {
    return <PreviewDate field={field} label={labelEl} help={helpEl} t={t} />;
  }

  if (field.type === 'file') {
    return (
      <div className="flex flex-col">
        {labelEl}
        <label className="mt-2 flex cursor-pointer flex-col items-center gap-1 rounded-14 border border-dashed border-control-line px-4 py-3 text-center hover:bg-hover">
          <Icon name="upload" size={20} className="text-ink-2" />
          <b className="text-14 font-medium text-ink">{t.field.chooseFile}</b>
          <span className="text-12 text-ink-3">{t.field.fileLimit}</span>
          <input type="file" className="sr-only" />
        </label>
        {helpEl}
      </div>
    );
  }

  if (field.type === 'input-table' || field.type === 'repeat-group') {
    return (
      <div className="flex flex-col">
        {labelEl}
        <div className="mt-2 rounded-14 border border-line px-4 py-3 text-13 text-ink-3">
          <Icon name="plus" size={14} className="mr-1.5 inline align-[-2px]" />
          {locale === 'tj' ? 'Сатр илова кунед' : locale === 'en' ? 'Add row' : 'Добавить строку'}
        </div>
      </div>
    );
  }

  if (field.type === 'textarea') {
    return (
      <label className="flex flex-col">
        {labelEl}
        <textarea rows={2} placeholder={placeholder} className={cn(input, 'h-auto py-3 leading-5')} />
        {helpEl}
      </label>
    );
  }

  return (
    <label className="flex flex-col">
      {labelEl}
      <input placeholder={placeholder} type={field.type === 'number' ? 'number' : field.type === 'email' ? 'email' : 'text'} className={input} />
      {helpEl}
    </label>
  );
}

function PreviewDate({ field, label, help, t }: { field: BuilderField; label: ReactNode; help: ReactNode; t: PreviewCopy }) {
  const [value, setValue] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col">
      {label}
      <div className="relative mt-2 flex items-center gap-3 rounded-14 bg-field p-3">
        <Tile tone="violet" shape="leaf" size={36}><Icon name="calendar" size={18} /></Tile>
        <div className="min-w-0 flex-1">
          <b className="block text-14 font-medium text-ink">{value || t.field.dateEmpty}</b>
          <p className="text-12 text-ink-3">{t.field.calendar}</p>
        </div>
        <button
          type="button"
          onClick={() => ref.current?.showPicker?.()}
          className="h-8 rounded-pill bg-panel px-4 text-13 font-medium text-ink hover:bg-hover"
        >
          {t.field.choose}
        </button>
        <input
          ref={ref}
          aria-label={field.label.ru}
          tabIndex={-1}
          type={field.type === 'time' ? 'time' : 'date'}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="pointer-events-none absolute bottom-0 right-0 size-px opacity-0"
        />
      </div>
      {help}
    </div>
  );
}

import { Icon } from '@/components';
import { cn } from '@/lib/cn';
import type { Locale, LocalizedText } from '@/mocks/builder/types';
import { type FbDraft, type FbStep, dictionaryItems, fallback, staticTypes, tx } from './model';

const t = {
  tj: {
    service: 'Хизмат', purpose: 'Мақсади пардохт', payee: 'Гиранда', payeeName: 'Хазинаи давлатӣ', total: 'Ба пардохт', pay: 'Пардохт кардан',
    payHint: 'Тавассути бонк, терминал ё QR-код', choose: 'Намудҳои фаъолиятро интихоб кунед', chooseOne: 'Намуди фаъолиятро интихоб кунед',
    req: 'Тасдиқ кунед, ки шумо ба талабот мувофиқат мекунед', check: 'Маълумотро санҷед', noAnswer: 'ҷавоб нест',
    submitted: 'Ариза фиристода шуд', review: 'Дар баррасӣ', decision: 'Қарор', days: (n: number) => `Мӯҳлати баррасӣ — то ${n} рӯзи корӣ`,
  },
  ru: {
    service: 'Услуга', purpose: 'Назначение платежа', payee: 'Получатель', payeeName: 'Государственное казначейство', total: 'К оплате', pay: 'Оплатить',
    payHint: 'Через банк, терминал или QR-код', choose: 'Выберите виды деятельности', chooseOne: 'Выберите вид деятельности',
    req: 'Подтвердите, что вы соответствуете требованиям', check: 'Проверьте сведения', noAnswer: 'нет ответа',
    submitted: 'Заявление подано', review: 'На рассмотрении', decision: 'Решение', days: (n: number) => `Срок рассмотрения — до ${n} рабочих дней`,
  },
  en: {
    service: 'Service', purpose: 'Payment purpose', payee: 'Payee', payeeName: 'State Treasury', total: 'To pay', pay: 'Pay',
    payHint: 'By bank, terminal or QR code', choose: 'Choose the activity types', chooseOne: 'Choose an activity type',
    req: 'Confirm that you meet the requirements', check: 'Check your answers', noAnswer: 'no answer',
    submitted: 'Submitted', review: 'Under review', decision: 'Decision', days: (n: number) => `Review takes up to ${n} working days`,
  },
};

/**
 * A non-form step as the citizen sees it (Статус, Оплата, Специализация, Требования,
 * Подтверждение). Its settings live in the right panel; here it's a faithful preview.
 * `interactive` lets the boxes be ticked in Предпросмотр.
 */
export function StepBody({
  step, draft, lang, interactive, values,
}: {
  step: FbStep;
  draft: FbDraft;
  lang: Locale;
  interactive?: boolean;
  /** Preview answers, for the confirmation summary. */
  values?: Record<string, string>;
}) {
  const c = step.config;
  const s = t[lang];
  const text = (l?: LocalizedText) => (l ? tx(l, lang) || fallback(l) : '');
  const off = interactive ? '' : 'pointer-events-none';
  const box = cn('mt-0.5 size-4 shrink-0 accent-[var(--blue)]', off);

  switch (step.type) {
    case 'payment': {
      const amount = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2 }).format(c.amount ?? 0);
      return (
        <div className="flex flex-col gap-4">
          <dl className="flex flex-col rounded-14 bg-field-on-panel px-4 py-1 text-13">
            {[[s.service, text(draft.names)], [s.purpose, text(c.purpose)], [s.payee, s.payeeName]].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-6 border-b border-line-in py-2.5 last:border-0">
                <dt className="shrink-0 text-ink-3">{k}</dt>
                <dd className="min-w-0 text-right text-ink">{v || '—'}</dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-14 bg-field-on-panel text-ink-2"><Icon name="qr" size={28} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-12 text-ink-3">{s.total}</p>
              <p className="text-24 font-medium tabular-nums text-ink">{amount} <span className="text-16 text-ink-3">TJS</span></p>
            </div>
          </div>
          <div>
            <span className={cn('flex h-10 w-full items-center justify-center rounded-pill bg-blue text-13 font-medium text-white', off)}>{s.pay} {amount} TJS</span>
            <p className="pt-2 text-center text-12 text-ink-3">{s.payHint}</p>
          </div>
        </div>
      );
    }

    case 'specialization': {
      const items = dictionaryItems[c.dictionary ?? ''] ?? dictionaryItems['activity-types'];
      return (
        <fieldset className="flex flex-col gap-2">
          <legend className="pb-2 text-13 font-medium text-ink">{c.multiple ? s.choose : s.chooseOne}<span className="text-red-ink"> *</span></legend>
          {items.map((it, i) => (
            <label key={i} className="choice flex items-start gap-3 rounded-14 px-4 py-3 text-13 text-ink">
              <input type={c.multiple ? 'checkbox' : 'radio'} name={`spec-${step.key}`} className={box} />
              {text(it)}
            </label>
          ))}
        </fieldset>
      );
    }

    case 'requirements':
      return (
        <fieldset className="flex flex-col gap-2">
          <legend className="pb-2 text-13 text-ink-2">{s.req}</legend>
          {(c.items ?? []).map((it, i) => (
            <label key={i} className="choice flex items-start gap-3 rounded-14 px-4 py-3 text-13 text-ink">
              <input type="checkbox" className={box} />
              <span className={cn(!tx(it, lang) && 'text-ink-faint')}>{text(it) || '…'}</span>
            </label>
          ))}
        </fieldset>
      );

    case 'confirmation': {
      const formSteps = draft.steps.filter((x) => x.type === 'form' && x.fields.some((f) => !staticTypes.includes(f.type) && f.type !== 'consent'));
      return (
        <div className="flex flex-col gap-4">
          <p className="text-13 text-ink-2">{s.check}</p>
          {formSteps.map((x) => (
            <section key={x.key} className="rounded-14 bg-field-on-panel px-4 py-3">
              <h3 className="pb-1.5 text-13 font-medium text-ink">{text(x.title)}</h3>
              <dl className="flex flex-col gap-1.5 text-13">
                {x.fields.filter((f) => !staticTypes.includes(f.type) && f.type !== 'consent' && (!f.showIf || !values || values[f.showIf.fieldId] === f.showIf.value)).map((f) => {
                  const v = values?.[f.id];
                  const shown = v ? text(f.options.find((o) => o.value === v)?.label) || v : '';
                  return (
                    <div key={f.id} className="flex items-baseline justify-between gap-6">
                      <dt className="min-w-0 truncate text-ink-3">{text(f.label)}</dt>
                      <dd className={cn('shrink-0 text-right', shown ? 'text-ink' : 'text-ink-faint')}>{shown || s.noAnswer}</dd>
                    </div>
                  );
                })}
              </dl>
            </section>
          ))}
          <label className="choice flex items-start gap-3 rounded-14 px-4 py-3 text-13 text-ink">
            <input type="checkbox" className={box} />
            <span className="[text-wrap:pretty]">{text(c.message)}<span className="text-red-ink">{"\u00a0"}*</span></span>
          </label>
        </div>
      );
    }

    case 'status':
      return (
        <div className="flex flex-col gap-5">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-blue-tint text-blue-ink"><Icon name="clock" size={20} /></span>
            <div className="min-w-0 pt-0.5">
              <p className="text-14 text-ink">{text(c.message)}</p>
              {!!c.days && <p className="pt-1 text-12 text-ink-3">{s.days(c.days)}</p>}
            </div>
          </div>
          <ol className="flex items-center gap-2 text-12">
            {[s.submitted, s.review, s.decision].map((label, i) => (
              <li key={label} className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className={cn('h-1 rounded-pill', i < 2 ? 'bg-blue' : 'bg-field')} />
                <span className={cn('truncate', i === 1 ? 'text-ink' : 'text-ink-3')}>{label}</span>
              </li>
            ))}
          </ol>
        </div>
      );

    default:
      return null;
  }
}

/**
 * Figma 105:2 (Новая услуга), 109:2 (1. Выбор шаблона), 110:2 (шаг 2), 111:2 (шаг 3).
 * Step 4 «Готово» is not in the capture; it follows NewServicePage.tsx.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Icon, Tile } from '@/components';
import { allServices, createdServices, type Audience } from '@/mocks/services/services';
import { categoryLabels, presentationOptions, processDefinitions, processTileStyles, serviceNames } from '@/mocks/services/newService';
import { SearchableSelect } from './components/SearchableSelect';
import { ServiceTemplatePicker } from './components/ServiceTemplatePicker';
import { ChoiceOption, Note, ReviewList, WizardCard, WizardSteps } from './components/WizardParts';

type Method = 'scratch' | 'template';
type Destination = 'registry' | 'form';

const STEPS = ['Способ', 'Основа', 'Данные', 'Готово'];

const audienceLabels: Record<Audience, string> = { individual: 'Физлицо', legal: 'Юрлицо', both: 'Оба типа' };

const includes = (a: Audience, v: 'individual' | 'legal') => a === v || a === 'both';
function toggleAudience(a: Audience, v: 'individual' | 'legal'): Audience {
  const ind = v === 'individual' ? !includes(a, 'individual') : includes(a, 'individual');
  const leg = v === 'legal' ? !includes(a, 'legal') : includes(a, 'legal');
  if (!ind && !leg) return a; // at least one audience is required
  if (ind && leg) return 'both';
  return ind ? 'individual' : 'legal';
}

export function NewServicePage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const urlStep = Number(params.get('step')) || 1;

  const [method, setMethod] = useState<Method>('scratch');
  const [processRef, setProcessRef] = useState<string | null>(null);
  const [serviceCode, setServiceCode] = useState('');
  const [audience, setAudience] = useState<Audience>('individual');
  const [pending, setPending] = useState<Destination | null>(null);
  const [duplicateOf, setDuplicateOf] = useState<string | null>(null);

  const selectedName = serviceNames.find((n) => n.code === serviceCode);
  const detailsReady = Boolean(selectedName);
  // Highest step the current answers allow (deep links to a later step fall back).
  const maxReached = method !== 'scratch' ? 1 : detailsReady ? 4 : 3;
  const step = Math.min(urlStep, maxReached);

  const go = (n: number) => setParams(n === 1 ? {} : { step: String(n) });

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  const nameOptions = useMemo(() => serviceNames.map((n) => ({ value: n.code, label: `${n.name} · ${n.code}` })), []);
  const process = processDefinitions.find((p) => p.processRef === processRef);

  function create(destination: Destination) {
    if (!selectedName) return;
    setDuplicateOf(null);
    setPending(destination);
    window.setTimeout(() => {
      const existing = allServices().find((s) => s.code === selectedName.code);
      if (existing) {
        setPending(null);
        setDuplicateOf(existing.id);
        return;
      }
      const id = `svc-${selectedName.code}`;
      createdServices.unshift({
        id,
        code: selectedName.code,
        title: selectedName.name,
        agency: selectedName.agency,
        agencyCode: selectedName.agencyCode,
        category: selectedName.category,
        audience,
        version: 1,
        payment: 'free',
        typicality: 'UNDETERMINED',
        syncStatus: 'IN_SYNC',
        status: 'draft',
      });
      navigate(destination === 'form' ? `/forms/new?serviceId=${encodeURIComponent(id)}` : '/services', { replace: true });
    }, 600);
  }

  return (
    <div className="mx-auto w-full max-w-[728px] px-6 pb-10 pt-6">
      <header>
        <h1 className="h1 text-ink">Новая услуга</h1>
        <p className="pt-1 text-13 text-ink-2">Выберите способ, затем процесс и основные данные — после этого создайте черновик услуги.</p>
      </header>

      <div className="pt-6">
        <WizardSteps steps={STEPS} current={step} maxReached={maxReached} onStep={go} label="Шаги создания услуги" />

        {step === 1 && (
          <WizardCard
            title="С чего начнём?"
            lead="Создайте услугу с нуля или просмотрите опубликованные типовые услуги. Копирование останется недоступным до включения серверной защиты от дублей."
            actions={
              method === 'scratch' ? (
                <Button size="sm" onClick={() => go(2)}>Продолжить</Button>
              ) : undefined
            }
          >
            <div className="flex flex-col gap-2 pt-4">
              <ChoiceOption
                name="creation-method" checked={method === 'scratch'} onChange={() => setMethod('scratch')}
                icon="plus" tone="slate" shape="circle"
                title="С нуля" description="Начните с пустой услуги и настройте её процесс и данные."
              />
              <ChoiceOption
                name="creation-method" checked={method === 'template'} onChange={() => setMethod('template')}
                icon="doc" tone="teal" shape="soft"
                title="Из готового шаблона" description="Просмотрите опубликованные типовые услуги, которые можно будет использовать как основу."
                chip="Просмотр"
              />
              {method === 'template' && <ServiceTemplatePicker />}
              <ChoiceOption
                name="creation-method" checked={false} disabled
                icon="refresh" tone="violet" shape="leaf"
                title="Копия существующей услуги" description="Скопируйте похожую услугу и измените её."
                chip="Недоступно"
              />
            </div>
          </WizardCard>
        )}

        {step === 2 && (
          <WizardCard
            title="Какой процесс использовать?"
            lead="Процесс необязателен. Выберите серверный процесс или создайте услугу с общим процессом заявления."
            actions={
              <>
                <Button variant="secondary" onClick={() => go(1)}>Назад</Button>
                <Button onClick={() => go(3)}>Продолжить</Button>
              </>
            }
          >
            <div role="group" aria-label="Какой процесс использовать?" className="flex flex-col gap-2 pt-4">
              <ChoiceOption
                name="process-definition" checked={processRef === null} onChange={() => setProcessRef(null)}
                icon="dots" tone="slate" shape="circle"
                title="Общий процесс" description="Услуга создаётся без processRef и использует общий процесс заявления."
              />
              {processDefinitions.map((p, i) => {
                const style = processTileStyles[i % processTileStyles.length]!;
                return (
                  <ChoiceOption
                    key={p.processRef}
                    name="process-definition" checked={processRef === p.processRef} onChange={() => setProcessRef(p.processRef)}
                    icon={style.icon} tone={style.tone} shape={style.shape}
                    title={p.label} description={p.processRef}
                    chip={`версия ${p.version}`}
                  />
                );
              })}
            </div>
          </WizardCard>
        )}

        {step === 3 && (
          <WizardCard
            title="Основные данные услуги"
            lead="Выберите утверждённое название услуги из НСИ. Ведомство и категория будут определены сервером по выбранному коду."
            actions={
              <>
                <Button variant="secondary" onClick={() => go(2)}>Назад</Button>
                <Button disabled={!detailsReady} onClick={() => go(4)}>Продолжить</Button>
              </>
            }
          >
            <div className="flex flex-col pt-4">
              <label htmlFor="service-name" className="pb-2 text-13 font-medium text-ink">Название услуги из НСИ</label>
              <SearchableSelect
                id="service-name"
                value={serviceCode}
                options={nameOptions}
                onChange={(v) => { setServiceCode(v); setDuplicateOf(null); }}
                placeholder="Выберите название услуги"
                searchPlaceholder="Поиск по названию или коду..."
                emptyMessage="Совпадений не найдено."
              />
              <p className="pt-2 text-13 text-ink-3">Поиск выполняется на сервере среди названий, доступных вашей учётной записи.</p>
            </div>

            <Note className="mt-5">
              Код услуги, ведомство, категория и локализованные названия берутся из опубликованной версии справочника service-names.
            </Note>

            {selectedName && (
              <ReviewList
                label="Данные, полученные из НСИ"
                rows={[
                  ['Ответственное ведомство', selectedName.agency],
                  ['Категория услуги', categoryLabels[selectedName.category] ?? selectedName.category],
                ]}
              />
            )}

            <fieldset className="mt-5">
              <legend className="pb-3 text-14 font-medium text-ink">Значок и цвет</legend>
              <div role="list" aria-label="Значок и цвет" className="flex flex-wrap gap-2">
                {presentationOptions.map((o) => (
                  <span role="listitem" key={o.icon}>
                    <Tile tone={o.tone} shape="soft" size={40}><Icon name={o.icon} size={20} /></Tile>
                  </span>
                ))}
              </div>
              <p className="pt-3 text-13 text-ink-3">Значок и цвет используются в списке услуг и карточках гражданина.</p>
            </fieldset>

            <fieldset className="mt-5">
              <legend className="pb-3 text-14 font-medium text-ink">Для кого</legend>
              <div className="flex flex-wrap gap-2">
                {(['individual', 'legal'] as const).map((v) => {
                  const on = includes(audience, v);
                  return (
                    <label key={v} className="choice flex h-9 items-center gap-2 rounded-10 pl-2.5 pr-3.5 text-13 text-ink">
                      <input type="checkbox" checked={on} onChange={() => setAudience((a) => toggleAudience(a, v))} />
                      {audienceLabels[v]}
                    </label>
                  );
                })}
                <label aria-disabled="true" className="choice flex h-9 items-center gap-2 rounded-10 pl-2.5 pr-3.5 text-13">
                  <input type="checkbox" disabled />
                  Гость
                </label>
              </div>
              <p className="pt-3 text-13 text-ink-3">Выберите одну или несколько аудиторий.</p>
            </fieldset>
          </WizardCard>
        )}

        {step === 4 && selectedName && (
          <WizardCard
            title="Всё готово для создания услуги"
            lead="Проверьте данные. Сохраните услугу как черновик или создайте для неё форму заявления."
            actions={
              <>
                <Button variant="secondary" disabled={pending !== null} onClick={() => { setDuplicateOf(null); go(3); }}>Назад</Button>
                <Button variant="secondary" disabled={pending !== null} icon={<Icon name="check" size={15} />} onClick={() => create('registry')}>
                  {pending === 'registry' ? 'Сохранение черновика...' : 'Сохранить как черновик'}
                </Button>
                <Button disabled={pending !== null} icon={<Icon name="edit" size={15} />} onClick={() => create('form')}>
                  {pending === 'form' ? 'Создание услуги...' : 'Создать форму'}
                </Button>
              </>
            }
          >
            <ReviewList
              rows={[
                ['Название', selectedName.name],
                ['Код услуги', selectedName.code],
                ['Ведомство', selectedName.agency],
                ['Категория', categoryLabels[selectedName.category] ?? selectedName.category],
                ['Версия НСИ', selectedName.referenceVersion],
                ['Заявитель', audienceLabels[audience]],
                ['Процесс', process?.label ?? 'Общий процесс (без processRef)'],
                ['processRef', processRef ?? 'Не указано'],
              ]}
            />
            <Note className="mt-4">
              «Создать форму» сначала сохранит услугу как черновик, а затем откроет конструктор формы, связанный с этой услугой.
            </Note>
            {duplicateOf && (
              <Note tone="warn" role="alert" className="mt-4">
                <p>Услуга с этим кодом НСИ уже существует. Откройте существующую услугу из реестра.</p>
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-3"
                  onClick={() => navigate(`/services/builder?serviceId=${encodeURIComponent(duplicateOf)}`)}
                >
                  Открыть существующую услугу
                </Button>
              </Note>
            )}
          </WizardCard>
        )}
      </div>
    </div>
  );
}

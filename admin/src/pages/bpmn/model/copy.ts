/**
 * Russian strings for the process (BPMN) and decision (DMN) screens, from
 * web-dev/packages/i18n/messages/ru.json → admin.processDefinitionRegistry /
 * admin.decisionDefinitionRegistry. The two features share one set of screens.
 */
import type { DefinitionKind, VersionState } from '@/mocks/bpmn/types';

const shared = {
  resultCount: (n: number) => `Всего: ${n}`,
  key: (k: string) => `Ключ: ${k}`,
  version: (v: number | string) => `Версия ${v}`,
  publishedVersion: (v: number) => `Опубликована v${v}`,
  owner: (o: string) => `Владелец: ${o}`,
  ownerUnknown: 'Владелец не указан',
  updated: (d: string) => `изменено: ${d}`,
  updatedUnknown: 'дата изменения недоступна',
  emptyFilteredTitle: 'Ничего не найдено',
  emptyFilteredDescription: 'Измените поисковый запрос.',
  detail: {
    readOnly: 'Только для чтения',
    kind: 'Тип определения',
    name: 'Название',
    version: 'Текущая версия',
    publishedVersion: 'Опубликованная версия',
    createdBy: 'Создал',
    updatedBy: 'Изменил',
    updated: 'Последнее изменение',
    description: 'Описание',
    createVersion: 'Создать новую версию',
    openVersion: (v: number) => `Открыть версию ${v}`,
    versionsTitle: 'Версии',
    metadata: {
      title: 'Метаданные определения',
      description: 'Измените отображаемое название и описание, не меняя неизменяемый ключ.',
      edit: 'Изменить метаданные',
      titleLabel: 'Название',
      descriptionLabel: 'Описание',
      cancel: 'Отмена',
      save: 'Сохранить',
      saving: 'Сохранение...',
      saved: 'Метаданные сохранены.',
      titleRequired: 'Введите название.',
    },
  },
  creation: {
    titleLabel: 'Отображаемое название',
    descriptionLabel: 'Описание',
    baseVersionLabel: 'Базовая версия',
    changeNoteLabel: 'Описание изменений',
    changeNotePlaceholder: 'Опишите, что изменилось в этой версии',
    validate: 'Проверить',
    validating: 'Проверка...',
    createVersion: 'Создать версию',
    creating: 'Создание...',
    validationSuccess: 'Серверная проверка завершена.',
    openVersionTitle: 'Уже есть незакрытая версия',
    openVersionDescription: (v: number, s: string) => `Версия ${v} сейчас имеет статус ${s}. Завершите её перед созданием следующей.`,
    openExistingVersion: 'Открыть существующую версию',
    cancel: 'Отмена',
    selectedFile: (name: string) => `Выбран файл: ${name}`,
  },
  versionDetail: {
    eyebrowTitle: (v: number | string) => `Версия ${v}`,
    overviewTitle: 'Сведения о версии',
    readOnly: 'Версия только для чтения',
    version: 'Номер версии',
    status: 'Статус',
    createdBy: 'Автор',
    created: 'Создана',
    updated: 'Последнее изменение',
    changeNote: 'Описание изменений',
    changeNoteUnknown: 'Описание изменений не указано.',
    reviewNote: 'Причина возврата',
    invalidTitle: (noun: string) => `Некорректная версия ${noun}`,
    invalidDescription: 'Версия в адресе должна быть положительным целым числом.',
    report: {
      title: 'Отчёт проверки',
      valid: 'Корректно',
      invalid: 'Требует исправления',
      notStorable: 'Нельзя сохранить',
      noIssues: 'Замечаний проверки нет.',
      node: (n: string) => `Узел: ${n}`,
    },
    deployment: {
      description: 'Состояние фоновой операции и идентификаторы движка для этой версии.',
      publishing: 'Публикуется…',
      failed: 'Публикация не удалась',
      publishingDescription:
        'Развёртывание продолжается в фоне. Страница автоматически проверяет статус несколько минут; если операция ещё выполняется, обновите страницу позже.',
      errorUnknown: 'Фоновый обработчик не передал описание ошибки.',
      operationId: 'ID операции',
      engine: 'Движок',
      id: 'ID развёртывания',
      definitionId: 'ID определения в движке',
      version: 'Версия в движке',
      deployedAt: 'Развёрнута',
      sourceDigest: 'SHA-256 исходника',
      workerContractDigest: 'SHA-256 контракта worker',
      unknown: 'Недоступно',
    },
    lifecycle: {
      cancel: 'Отмена',
      confirm: 'Подтвердить',
      processing: 'Выполнение...',
      approveLabel: 'Согласовать',
      returnLabel: 'Вернуть в черновик',
      publishLabel: 'Опубликовать',
      retryLabel: 'Повторить публикацию',
    },
    editor: {
      title: 'Документ черновика',
      changeNoteLabel: 'Описание изменений',
      validate: 'Проверить',
      validating: 'Проверка...',
      save: 'Сохранить черновик',
      saving: 'Сохранение...',
      validationSuccess: 'Серверная проверка завершена.',
      saveSuccess: 'Черновая версия сохранена.',
      readOnlyTitle: 'Редактирование недоступно',
    },
  },
};

export type Copy = ReturnType<typeof build>;

function build(kind: DefinitionKind) {
  const isProcess = kind === 'process';
  const fmt = isProcess ? 'BPMN' : 'DMN';
  return {
    ...shared,
    kind,
    fmt,
    base: isProcess ? '/process-definitions' : '/decision-definitions',
    kindValue: isProcess ? 'PROCESS' : 'DECISION',
    title: isProcess ? 'Определения процессов' : 'Определения решений',
    subtitle: isProcess
      ? 'Версионируемые серверные процессы для маршрутизации услуг. Операции управления процессами подключаются отдельно.'
      : 'Версионируемые серверные таблицы решений (DMN) для бизнес-правил услуг.',
    listTitle: isProcess ? 'Реестр процессов' : 'Реестр решений',
    createDefinition: isProcess ? 'Создать процесс' : 'Создать решение',
    emptyTitle: isProcess ? 'Определения процессов не найдены' : 'Определения решений не найдены',
    emptyDescription: isProcess
      ? 'Сервер не вернул ни одного low-code процесса.'
      : 'Сервер не вернул ни одного low-code решения для этого ведомства.',
    notPublished: isProcess ? 'Не опубликован' : 'Не опубликовано',
    statuses: {
      DRAFT: 'черновик',
      IN_REVIEW: 'на проверке',
      APPROVED: isProcess ? 'одобрен' : 'одобрено',
      PUBLISHING: 'публикуется',
      PUBLISHED: isProcess ? 'опубликован' : 'опубликовано',
      FAILED: 'публикация не удалась',
      SUPERSEDED: isProcess ? 'замещён' : 'замещено',
    } satisfies Record<VersionState, string>,
    detail: {
      ...shared.detail,
      topTitle: isProcess ? 'Сведения о процессе' : 'Сведения о решении',
      back: isProcess ? 'К реестру процессов' : 'К реестру решений',
      eyebrow: isProcess ? 'Определение процесса' : 'Определение решения',
      notFoundTitle: isProcess ? 'Определение процесса не найдено' : 'Определение решения не найдено',
      notFoundDescription: (k: string) =>
        isProcess ? `Определения процесса с ключом ${k} не существует.` : `Решение с ключом ${k} недоступно или было удалено.`,
      overviewTitle: isProcess ? 'Общие сведения о процессе' : 'Общие сведения о решении',
      key: isProcess ? 'Ключ процесса' : 'Ключ решения',
      owner: isProcess ? 'Владелец процесса' : 'Владелец решения',
      created: isProcess ? 'Создан' : 'Создано',
      descriptionUnknown: isProcess ? 'Описание не указано.' : 'Описание не указано',
    },
    creation: {
      ...shared.creation,
      definitionTitle: isProcess ? 'Создание определения процесса' : 'Создание определения решения',
      definitionSubtitle: isProcess
        ? 'Создайте первый черновик из BPMN XML, принимаемого Admin BFF.'
        : 'Создайте первую черновую версию серверной таблицы решений из DMN XML.',
      versionTitle: isProcess ? 'Создание версии процесса' : 'Создание версии решения',
      versionSubtitle: (k: string) =>
        isProcess ? `Создайте новую черновую версию процесса ${k}.` : `Создайте следующую черновую версию решения ${k}.`,
      backToRegistry: isProcess ? 'К реестру процессов' : 'К реестру решений',
      backToDefinition: isProcess ? 'К сведениям о процессе' : 'К решению',
      definitionDocumentTitle: isProcess ? 'Исходный документ процесса' : 'Исходный документ решения',
      versionDocumentTitle: isProcess ? 'Документ новой версии' : 'Новая версия решения',
      typed: `Типизированный контракт ${fmt}`,
      defaultsToVersion: (v: number) => (isProcess ? `По умолчанию версия ${v}` : `По умолчанию копируется версия ${v}`),
      contractNote: isProcess
        ? 'Сервер берёт неизменяемый ключ процесса из id процесса в BPMN. Перед созданием измените этот id в исходном коде BPMN.'
        : 'Сервер получает неизменяемый ключ решения из id элемента decision в DMN. Если вы указываете ключ отдельно, он должен точно совпадать с этим id.',
      versionContractNote: isProcess
        ? 'Сервер берёт неизменяемый ключ процесса из id процесса в BPMN. Перед созданием измените этот id в исходном коде BPMN.'
        : 'Оставьте DMN пустым, чтобы скопировать выбранную базовую версию. Укажите DMN только если новая версия должна начинаться с заменённого XML.',
      keyLabel: 'Ключ решения',
      keyPlaceholder: 'Например: fee-calculation',
      keyHelp: 'Необязательно. Оставьте пустым, чтобы сервер прочитал ключ из DMN.',
      titlePlaceholder: isProcess ? 'Например: Рассмотрение заявления на лицензию' : 'Например: Расчёт государственной пошлины',
      descriptionPlaceholder: isProcess
        ? 'Кратко опишите назначение и маршрут процесса'
        : 'Кратко опишите назначение и логику таблицы решений',
      baseVersionPlaceholder: isProcess ? 'Например: 3' : 'Например: 2',
      baseVersionHelp: isProcess
        ? 'Необязательно. Если не указано, сервер копирует последнюю версию.'
        : 'Необязательно. Очистите поле, чтобы сервер скопировал последнюю версию.',
      fileLabel: `Файл ${fmt}`,
      chooseFile: `Выбрать ${fmt}-файл`,
      replaceFile: `Выбрать другой ${fmt}-файл`,
      noFileSelected: `${fmt}-файл не выбран`,
      fileHelp: isProcess
        ? 'Можно выбрать файл .bpmn или .xml либо вставить XML в поле ниже.'
        : 'Можно выбрать файл .dmn или вставить XML в поле ниже.',
      versionFileHelp: isProcess
        ? 'Необязательно. Выберите файл только для замены исходного документа.'
        : 'Необязательно. Выберите файл .dmn только для замены копируемого исходного документа.',
      fileAccept: isProcess ? '.bpmn,.xml,application/xml,text/xml' : '.dmn,application/xml,text/xml',
      fileReadError: `Не удалось прочитать выбранный ${fmt}-файл.`,
      sourceLabel: `${fmt} XML`,
      sourcePlaceholder: isProcess ? 'Вставьте BPMN XML или выберите файл .bpmn' : 'Вставьте DMN XML или выберите файл .dmn',
      sourceHelp: isProcess
        ? 'Обязательно. Используйте BPMN Operaton/Camunda 7, а не разметку Zeebe/Camunda 8.'
        : 'Обязательно. Используйте DMN 1.3 для Operaton/Camunda 7.',
      versionSourceLabel: `Новый ${fmt} XML`,
      versionSourcePlaceholder: isProcess
        ? 'Вставьте новый BPMN XML или выберите файл .bpmn'
        : 'Вставьте новый DMN XML или выберите файл .dmn',
      versionSourceHelp: isProcess
        ? 'Необязательно. Оставьте пустым, чтобы скопировать базовую версию без изменений.'
        : 'Необязательно. Оставьте пустым, чтобы скопировать DMN базовой версии.',
      sourceRequired: `Введите ${fmt} XML или выберите ${fmt}-файл.`,
      createDefinition: isProcess ? 'Создать процесс' : 'Создать решение',
      validationResult: isProcess ? 'Ответ проверки' : 'Результат проверки',
      notFoundTitle: isProcess ? 'Определение процесса не найдено' : 'Определение решения не найдено',
      validationError: isProcess
        ? 'Сервер отклонил документ процесса. Исправьте ошибки проверки и повторите попытку.'
        : 'Сервер отклонил DMN-документ. Исправьте ошибки проверки и повторите попытку.',
      conflict: isProcess
        ? 'Процесс с таким ключом уже существует. Измените id процесса в BPMN.'
        : 'Решение с таким ключом уже существует или команда конфликтует с текущим состоянием.',
      keyMismatch: 'Ключ должен точно совпадать с id элемента decision в DMN.',
      baseVersionMissing: 'Такой версии не существует.',
    },
    versionDetail: {
      ...shared.versionDetail,
      topTitle: isProcess ? 'Версия процесса' : 'Версия решения',
      back: isProcess ? 'К сведениям о процессе' : 'К сведениям о решении',
      eyebrow: isProcess ? 'Версия определения процесса' : 'Версия определения решения',
      notFoundTitle: isProcess ? 'Версия процесса не найдена' : 'Версия решения не найдена',
      notFoundDescription: (k: string, v: number) =>
        isProcess ? `Версии ${v} процесса ${k} не существует.` : `Версии ${v} решения ${k} не существует.`,
      invalidTitle: isProcess ? 'Некорректная версия процесса' : 'Некорректная версия решения',
      key: isProcess ? 'Ключ процесса' : 'Ключ решения',
      sourceTitle: `Исходный код ${fmt}`,
      sourceDescription: isProcess
        ? 'Определение процесса, полученное с сервера, только для чтения.'
        : 'Таблица решения, полученная с сервера, доступна только для чтения.',
      reportDescription: `Рассчитан по текущему ${fmt} с использованием последних серверных правил.`,
      deploymentTitle: isProcess ? 'Развёртывание процесса' : 'Развёртывание решения',
      lifecycle: {
        ...shared.versionDetail.lifecycle,
        title: isProcess ? 'Жизненный цикл' : 'Согласование',
        description: isProcess
          ? 'Отправьте версию на проверку, согласуйте и разверните её.'
          : 'Управляйте проверкой, согласованием и публикацией этой версии решения.',
        validationBlocked: isProcess
          ? 'Исправьте ошибки BPMN перед отправкой этой версии.'
          : 'Исправьте ошибки проверки DMN перед отправкой этой версии.',
        submitLabel: isProcess ? 'Отправить на проверку' : 'Отправить на согласование',
        confirmTitle: {
          submit: isProcess ? 'Отправить версию на проверку?' : 'Отправить версию на согласование?',
          approve: isProcess ? 'Согласовать эту версию процесса?' : 'Согласовать эту версию решения?',
          return: isProcess ? 'Вернуть версию в черновик?' : 'Вернуть эту версию решения в черновик?',
          publish: isProcess ? 'Опубликовать и развернуть версию?' : 'Опубликовать эту версию решения?',
        },
        confirmDescription: {
          submit: isProcess
            ? 'Черновик станет недоступен для редактирования до согласования или возврата.'
            : 'После отправки версия станет доступна только для чтения, пока проверяющий не вернёт её в черновик.',
          approve: 'После согласования версию можно будет опубликовать.',
          return: isProcess
            ? 'Текущее согласование будет снято, редактор сможет изменить BPMN.'
            : 'Редактор сможет изменить DMN и повторно отправить версию на согласование.',
          publish: isProcess
            ? 'Сервер сначала разворачивает BPMN и меняет статус только после подтверждения движка.'
            : 'Сервер запишет надёжную команду развёртывания. Версия останется в состоянии публикации, пока фоновый обработчик не подтвердит успех или ошибку.',
        },
        success: {
          submit: isProcess ? 'Версия отправлена на проверку.' : 'Версия отправлена на согласование.',
          approve: isProcess ? 'Версия согласована.' : 'Версия решения согласована.',
          return: isProcess ? 'Версия возвращена в черновик.' : 'Версия решения возвращена в черновик.',
          publish: isProcess
            ? 'Версия опубликована, развёртывание подтверждено.'
            : 'Публикация принята. Развёртывание продолжается в фоне.',
        },
        reasonLabel: isProcess ? 'Причина' : 'Комментарий проверяющего',
        reasonHelp: isProcess
          ? 'Необязательно. Редактор увидит её как замечание согласующего.'
          : 'Необязательно. Укажите, что необходимо изменить.',
      },
      editor: {
        ...shared.versionDetail.editor,
        description: `Измените ${fmt} XML этой черновой версии.`,
        note: isProcess
          ? 'id процесса должен по-прежнему совпадать с неизменяемым ключом определения.'
          : 'id решения должен по-прежнему совпадать с неизменяемым ключом определения.',
        sourceHelp: isProcess
          ? 'Размер исходника ограничен 1 МиБ. Замечания возвращает серверная проверка.'
          : 'Исходник заменяется целиком. Сервер возвращает замечания проверки в ответе на сохранение.',
        sourceRequired: `Введите ${fmt} XML.`,
        saveWithIssues: 'Черновик сохранён, но в нём остались замечания проверки.',
        readOnlyDescription: isProcess
          ? 'Редактировать можно только черновые версии процесса. Перед изменением документа создайте версию или верните её в черновик.'
          : 'Изменять можно только черновые версии решения и только при наличии прав редактора.',
      },
    },
  };
}

export const copyFor: Record<DefinitionKind, Copy> = { process: build('process'), decision: build('decision') };

export const evaluationCopy = {
  title: 'Тестовое вычисление',
  description: 'Выполните эту версию DMN с тестовыми данными. Вычисление не изменяет и не публикует решение.',
  inputsLabel: 'Входные переменные (JSON)',
  inputsHelp: 'Введите один JSON-объект, где имени каждой переменной соответствует тестовое значение.',
  run: 'Выполнить вычисление',
  running: 'Вычисление...',
  invalidJson: 'Введите корректный JSON.',
  objectRequired: 'Входные переменные должны быть JSON-объектом.',
  resultTitle: 'Результат вычисления',
  needsInput: 'Не хватает данных',
  completed: 'Выполнено',
  decision: 'ID решения',
  hitPolicy: 'Политика выбора',
  matchedRules: 'Сработавшие правила',
  noMatchedRules: 'Ни одно правило не сработало.',
  missingInputs: 'Недостающие переменные',
  noMissingInputs: 'Все входные переменные предоставлены.',
  outputs: 'Результаты правил',
  noOutputs: 'Результаты правил не возвращены.',
  finalResult: 'Итоговый результат',
  emptyResult: 'Итоговый результат не возвращён.',
  validation: 'Сервер отклонил входные данные вычисления.',
};

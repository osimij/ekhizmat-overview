/* ============================================================
   S2b · Регистрация гражданина · #/enroll  (§6/S2b)

   Гражданин впервые пришёл в ЦОН: поиск на S2 не нашёл его профиля.
   Регистрация — три шага, и порядок у них не случайный:

     1. Телефон — код по SMS. Профиль привязывается к номеру, и номер должен
        быть в руках у того, кто стоит у окна.
     2. Паспорт — скан, поля заполняются сами, оператор правит расхождения.
     3. Лицо — сверка 1:1 с фото в паспорте. Последней, потому что сравнивать
        не с чем, пока разворот с фото не снят. Это проверка, что паспорт принёс
        его владелец, а не «снимок на память»: поэтому шаг обязателен, а запись
        в реестр создаётся одна, после него. Брошенная на середине регистрация
        не оставляет в реестре ничего.

   Шаги показывает степпер над экраном (§3 «Sequential wizard»). Каждый шаг
   начинается одинаково: рисунок, один вопрос и одно действие по центру.
   Паспорт после первого снимка раскрывается в мастерскую сверки во всю ширину
   — до него сверять нечего, и пустая форма только отвлекала бы от сканера.

   Сюда ведут две дороги. С поиска (S2) — по талону, и после записи приём
   продолжается. С главной смены — «Зарегистрировать в IMZO»: талона и приёма
   нет, поэтому экран говорит об отмене регистрации, а не приёма, и после
   записи возвращает на главную (desk).

   Правило шага «паспорт»: скан слева, поля справа, и они не расстаются. Оператор
   правит не «форму», а РАСХОЖДЕНИЕ между распознанным значением и тем, что
   написано в документе, — а сравнивать можно только то, что видно
   одновременно. Отсюда и раскладка (design-guide §5, «full-workspace
   editor»): экран заперт по высоте вьюпорта, скан не уезжает вообще, свой
   скролл есть только у колонки полей. Отсюда же фокус: щёлкнув по полю
   «Адрес», оператор получает разворот с пропиской, а не листает сканы руками.

   Три вещи, которые экран держит на себе намеренно:

   1. **Паспортные данные не попадают в store.** До ENROLLED сессии ещё нет, а
      §2.3.1 разрешает данные гражданина только в ней — patchSession() вне
      SESSION честно падает. Значит, единственное место, где живёт заполненный
      паспорт, — замыкание этого экрана и его же DOM. Размонтировался — нет
      данных, и это гарантия конструкции, а не дисциплины.

   2. **Помечено только то, что требует глаз.** Раньше доверие подписывалось на
      каждом поле («сверено по MRZ» ×5, «распознано», «проверьте» ×3) плюс
      кнопка «изменить» на каждом закрытом. Когда помечено всё, не помечено
      ничто: три сомнительных поля тонули среди семи спокойных, а замок стоял
      ровно на том действии, ради которого экран и существует. Теперь поля
      открыты все, а пометку несут только те, что просят проверки, — остальное
      говорит сводкой в банере (design-guide §10.3, §10.6).

   3. **Скан не переживает регистрацию.** Разворот уходит в реестр вместе с
      записью и стирается с рабочего места сразу после ответа сервера: держать
      копию паспорта в памяти вкладки после того, как она больше не нужна, —
      ровно та утечка, от которой §2.3 обещает избавить.
   ============================================================ */
import { h, mount, icon, scene, stepper, toast, modal, confirmDanger, makeTablist, demoRow, note as message, errTone } from '../ui.js';
import { t, errText, bindTsonName } from '../i18n.js';
import { getState, dispatch, trackBlobUrl } from '../store.js';
import { enroll, identify, docs as fileApi, sim, DEMO_CODE } from '../mock/api.js';
import { field, selectField, maskedField, lookupField, otpInput, setLoading, resendCooldown, errorLine } from '../fields.js';
import { faceScan } from '../face-scan.js';
import { loadFace } from '../face-model.js';
import { scanner } from '../scanner.js';
import { isExpired } from '../format.js';
import {
  LOOKUP, PASSPORT_FIELDS, PASSPORT_GROUPS, PASSPORT_PAGES, OCR_TRUST, BASE_SCOPES,
} from '../mock/data.js';

const STEPS = ['phone', 'passport', 'face'];

export function renderEnroll(host) {
  loadFace();                // заранее: к третьему шагу рисунок уже здесь
  let dead = false;
  let step = 'phone';
  let stopStep = () => {};   // таймеры и ожидания текущего шага
  /* Итог третьего шага: { matched } — камера подтвердила совпадение,
     { manual } — оператор сверил лицо глазами после отказов камеры. Пока null,
     регистрировать нельзя: шаг обязателен. */
  let face = null;
  let faceFails = 0;
  let registerBtn = null;   // кнопка шага «лицо»: на ней крутится отправка
  let scans = [];        // снимки разворотов: [{id, page, url, blurry, rot}]
  // Выбран РАЗВОРОТ, а не индекс снимка: страница существует и до того, как её
  // сняли, и «выбрана вторая страница, её ещё нет» — обычное состояние экрана,
  // а не дырка в данных.
  let active = PASSPORT_PAGES[0].page;
  let read = false;      // распознавание уже отработало (успешно или нет)
  let shooting = false;  // идёт съёмка: на стекле лист, а не прежний снимок
  let opened = false;    // шаг «паспорт» раскрыт: есть снимок или ручной ввод

  /* Чем кончилось распознавание: число полей под проверку, 'ocr' (не
     распознал), 'manual' (ручной ввод) или null.

     Хранится, а не передаётся в drawBanner() параметром, и это не стилистика.
     Банер перерисовывается ещё и по sim.onChange (тумблеры §7 переключают на
     ходу), и тогда аргумента нет — а с ним пропадала бы и строка «полей под
     проверку: 4». Оператор выключает тумблер сбоя, ничего больше не делая, и
     единственная подсказка о том, что четыре поля надо сверить с паспортом,
     молча исчезает с экрана. */
  let outcome = null;

  const F = new Map();   // id поля → { spec, api }
  const st = getState();
  // Набранный номер. Уходит в реестр только после кода: шаг «паспорт»
  // открывает подтверждённый телефон, и никакой другой.
  let phone = '';
  const desk = !!st.identify?.desk;
  const cancelText = t(desk ? 'enroll.cancel' : 'common.cancelVisit');

  // Сводка о распознавании — живая область: счётчик полей под проверку убывает
  // по мере работы, и скринридер обязан услышать это изменение (§9).
  const banner = h('div', { class: 's-enroll__banner', 'aria-live': 'polite' });
  // Два разворота — переключатель над снимком, а не список: переключают их
  // весь остаток шага, а знать о каждом нужно одно — снят он или нет.
  const pages = h('div', { class: 'seg s-enroll__pages', role: 'tablist', 'aria-label': t('enroll.passport') },
    ...PASSPORT_PAGES.map(p => h('button', {
      class: 'seg__item s-enroll__page', role: 'tab', type: 'button', id: `enroll-page-${p.page}`,
      'aria-controls': 'enroll-stage', onClick: () => showPage(p.page),
    })));
  const pageTabs = makeTablist(pages, {
    onSelect: btn => showPage(PASSPORT_PAGES[[...pages.children].indexOf(btn)].page),
  });
  const intake = h('div', { class: 's-enroll__gate' });
  // До первого снимка сообщения стоят под вопросом, как на шагах «телефон» и
  // «лицо»; у мастерской для них своя строка над колонками.
  const gateNote = h('div', { class: 's-enroll__note', 'aria-live': 'polite' });
  // Два стекла: первое — рисунок шага, второе — левая колонка сверки. Внутри
  // колонки стекло одно на оба разворота, меняется только то, что под ним.
  const intakeGlass = scanner({ label: t('enroll.passport') });
  const glass = scanner({ label: t('enroll.passport') });
  const under = h('div', { class: 's-enroll__under' });
  const stage = h('div', { class: 's-enroll__stage', id: 'enroll-stage', role: 'tabpanel' }, glass.el, under);
  const groups = h('div', { class: 'stack g-8' });

  // Две кнопки съёмки, а не одна переодевающаяся: пока разворота нет, съёмка —
  // главное действие панели и живёт в пустом состоянии; когда разворот есть,
  // главное действие экрана уже другое («Зарегистрировать»), и пересъёмка
  // обязана стать тихой (§3, «одно главное действие на регион»).
  const scanBtn = h('button', {
    class: 'btn btn--primary', type: 'button', onClick: () => shoot(active),
  }, t('enroll.scan'));

  // Дороги к данным названы словами и без иконок: главная — залитая кнопка,
  // запасные — тихие ссылки. Иконки остаются у инструментов снимка: card —
  // «переснять», refresh — «повернуть».
  const rescanBtn = h('button', {
    class: 'btn btn--secondary btn--s', type: 'button', onClick: () => shoot(active),
  }, t('enroll.rescan'));

  const fileInput = h('input', {
    type: 'file', hidden: true, accept: 'application/pdf,image/jpeg,image/png',
    onChange: e => upload(e.target.files[0]),
  });

  const uploadBtn = h('button', { class: 'btn btn--ghost btn--s', type: 'button', onClick: () => fileInput.click() },
    t('enroll.upload'));

  const manualBtn = h('button', { class: 'btn btn--ghost btn--s', type: 'button', onClick: () => openFields('manual') },
    t('enroll.manual'));

  // «Далее», а не «Зарегистрировать»: после паспорта остаётся сверка лица, и
  // кнопка не должна обещать запись в реестр, которой этот шаг не делает.
  const nextBtn = h('button', { class: 'btn btn--primary', type: 'button', onClick: toFace },
    t('enroll.next'));

  const steps = stepper('s-enroll__stepper');
  const phonePane = h('div', { class: 's-enroll__gate' });
  const facePane = h('div', { class: 's-enroll__gate' });
  const cols = h('div', { class: 's-enroll__cols', hidden: true },
    h('section', { class: 'panel s-enroll__scanner', 'aria-label': t('enroll.passport') }, pages, stage),
    h('div', { class: 's-enroll__form' }, groups));
  const foot = h('div', { class: 's-enroll__foot', hidden: true },
    h('button', { class: 'btn btn--ghost s-enroll__cancel', type: 'button', onClick: cancel }, cancelText),
    h('span', { class: 'spacer' }),
    nextBtn);
  const passportPane = h('div', { class: 's-enroll__passport' }, banner, intake, cols, foot, fileInput);

  const root = h('div', { class: 'canvas s-enroll' },
    // Заголовок один на все три шага: меняется содержимое, а не рамка — шапка,
    // прыгающая между шагами, читалась бы как переход на другой экран.
    h('header', { class: 's-enroll__head' },
      h('h1', { class: 'page-title' }, t('enroll.title')),
      steps.el),
    phonePane,
    passportPane,
    facePane);

  mount(host, root);

  buildFields();
  drawIntake();
  drawBanner();
  lockFields(true);          // до первого скана править нечего
  go('phone');

  // Сбои переключаются на ходу (§7) — кнопка сканера обязана слушаться
  // тумблера, а не своего состояния на момент отрисовки.
  const unsubSim = sim.onChange(() => { if (dead) return; if (!opened) drawIntake(); drawBanner(); });

  // Esc = отмена приёма (§6/S2 hotkeys). defaultPrevented — не перестраховка:
  // глобальный обработчик (app.js) тем же Esc закрывает верхний слой, и без
  // проверки закрытие модала «Удалить скан?» заодно отменяло бы регистрацию.
  const onKey = e => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    e.preventDefault();
    cancel();
  };
  addEventListener('keydown', onKey);

  return () => {
    dead = true;
    stopStep();
    unsubSim();
    removeEventListener('keydown', onKey);
    dropScans();             // паспорт не переживает экран
    F.clear();
  };

  /* ============================================================
     Поля
     ============================================================ */
  function buildFields() {
    mount(groups, ...PASSPORT_GROUPS.map(g =>
      h('section', { class: 's-enroll__group' },
        h('h2', { class: 's-enroll__group-title' }, t(`enroll.group.${g.id}`)),
        h('div', { class: 'tiles' },
          ...PASSPORT_FIELDS.filter(f => f.group === g.id).map(make)))));
  }

  function make(spec) {
    const api = build1(spec);
    F.set(spec.id, { spec, api });

    // Фокус в поле — на экране его разворот (§6/S2b). Сверять «Кем выдан» с
    // сканом прописки невозможно, а именно это и происходит, когда экран
    // показывает не ту страницу.
    api.input.addEventListener('focus', () => {
      if (spec.page !== active) showPage(spec.page);
    });

    // Оператор тронул значение — проверять его больше не надо: он только что
    // это и сделал. Пометка уходит вместе с правкой, а счётчик в банере
    // убывает: число, которое не меняется, когда оператор уже проверил три
    // поля из четырёх, — не подсказка, а укор.
    api.input.addEventListener('input', () => {
      const wasCheck = api.dataSource === 'check';
      api.dataSource = 'manual';
      api.error('');
      flag(api, false);
      if (wasCheck && typeof outcome === 'number') drawBanner(countFlagged());
    });

    if (spec.id === 'inn') api.input.addEventListener('blur', () => checkInn(api));
    return api.el;
  }

  /* Подписи полей берутся из словаря, а не из PASSPORT_FIELDS: в data.js они
     лежат по-русски, потому что это схема паспорта, а не тексты интерфейса, —
     и в таджикской версии экран показывал «ФИО», «Дата рождения», «Пол» рядом
     с таджикскими заголовками групп. Локализация — часть раскладки (§9), а на
     этом экране подписи и есть основной текст. */
  function build1(spec) {
    const common = {
      label: t(`enroll.field.${spec.id}`),
      help: spec.help ? t(`enroll.help.${spec.id}`) : undefined,
      name: spec.id,
    };
    if (spec.type === 'select') {
      return selectField({
        ...common,
        options: spec.options.map(o => ({ v: o.v, n: t(`enroll.${spec.id}.${o.v}`) })),
      });
    }
    if (spec.type === 'date' || spec.type === 'inn') return maskedField({ ...common, kind: spec.type });
    return field(common);
  }

  /* Единственная пометка на поле: «проверьте». Она же и весь язык доверия на
     экране — уровни «сверено по MRZ» и «распознано» ушли в сводку банера,
     потому что per-field они ничего не решали: поведение оператора у них
     одинаковое (прочитать и идти дальше), а места они занимали больше, чем
     исключение, ради которого экран и открыт. */
  function flag(api, on) {
    api.labelEl.querySelector('.field__flag')?.remove();
    api.el.classList.toggle('field--check', on);
    if (on) api.labelEl.append(h('span', { class: 'field__flag' }, t('enroll.flag')));
  }

  /* Значения из распознавания. Решение по каждому одно: показывать пометку или
     нет. Машиночитаемая зона сверена контрольной цифрой, визуальная выше
     порога — распознана уверенно; и то и другое оператор просто читает.
     Визуальная ниже порога — просит глаз, и только она помечается. */
  function fill(fields) {
    let flagged = 0;
    let order = 0;

    for (const [id, { api }] of F) {
      const got = fields[id];
      if (!got) continue;

      // Человек важнее машины. Оператор мог поправить «ШBКД» на «ШВКД» и
      // только потом доснять страницу регистрации — а распознавание идёт по
      // всем разворотам сразу и принесло бы ту же ошибку обратно. Поле,
      // тронутое руками и непустое, распознавание больше не перетирает.
      if (api.dataSource === 'manual' && String(api.value() || '').trim()) continue;

      const before = api.value();
      api.set(got.value);
      api.error('');
      if (got.value && api.value() !== before) appear(api.el, order++);

      if (!got.value) {
        // Поле не прочиталось совсем: разворот не снят или размыт. Пустое и
        // без пометки — помечать нечего, значение вводят с документа.
        api.dataSource = 'manual';
        flag(api, false);
        continue;
      }

      const needsEyes = got.zone !== 'mrz' && got.confidence < OCR_TRUST;
      api.dataSource = needsEyes ? 'check' : 'read';
      flag(api, needsEyes);
      if (needsEyes) flagged += 1;
    }

    return flagged;
  }

  /* Прочитанное появляется поле за полем, сверху вниз: глаз успевает увидеть,
     что заполнилось само и докуда. */
  function appear(el, i) {
    el.classList.remove('is-read');
    void el.offsetWidth;
    el.style.setProperty('--i', i);
    el.classList.add('is-read');
  }

  /* Открыть форму на ввод: распознавания не будет (OCR не сработал) или его
     не звали (оператор выбрал ручной ввод). reason определяет только текст
     банера.

     Уже прочитанное НЕ стираем: если первый разворот успел распознаться, а
     второй — нет, отменять первый было бы наказанием оператора за поломку
     сканера. */
  function openFields(reason) {
    read = true;
    open();
    lockFields(false);

    for (const [, { api }] of F) {
      if (!String(api.value() || '').trim()) api.dataSource = 'manual';
    }

    drawBanner(reason);
    firstField()?.focus();
  }

  function lockFields(on) {
    for (const [, { api }] of F) api.input.disabled = on;
    groups.classList.toggle('is-waiting', on);
    nextBtn.disabled = on;
  }

  function countFlagged() {
    return [...F.values()].filter(x => x.api.dataSource === 'check').length;
  }

  function firstField() {
    for (const [, { api }] of F) if (!api.input.disabled) return api.input;
    return null;
  }

  /* ============================================================
     Сканер
     ============================================================ */
  function scanFor(page) { return scans.find(s => s.page === page); }

  /* Паспорт ещё не сняли: на экране только стекло и три дороги к данным —
     снять, приложить файл, ввести руками. */
  function drawIntake() {
    const down = sim.faults.scanner;
    intakeGlass.show({ kind: 'passport', n: active });
    mount(intake,
      stepView({
        art: intakeGlass.el,
        title: t(down ? 'enroll.fileTitle' : 'enroll.emptyTitle'), lead: t('enroll.scanFirst'),
      },
        gateNote,
        // Сканер не отвечает — главной становится дорога, которая работает.
        h('div', { class: 's-enroll__act' }, down ? intakeUpload('primary btn--l') : scanBtn),
        h('div', { class: 's-enroll__aux' }, down ? null : intakeUpload('ghost btn--s'), manualBtn)),
      exits());
  }
  function intakeUpload(cls) {
    return h('button', { class: `btn btn--${cls}`, type: 'button', onClick: () => fileInput.click() }, t('enroll.upload'));
  }

  /* Паспорт есть (или его решили вводить руками) — стекло становится левой
     колонкой, рядом открывается форма. Обратно экран не сворачивается:
     заполненное уже есть с чем сверять. */
  function open(draw = true) {
    if (opened) return;
    opened = true;
    intake.hidden = true;
    cols.hidden = false;
    foot.hidden = false;
    root.dataset.view = 'workspace';
    if (draw) showPage(active);
  }

  function showPage(page) {
    active = page;
    drawStage();
    drawPages();
  }

  function drawStage() {
    const s = shooting ? null : scanFor(active);
    glass.show({ kind: 'passport', n: active, scan: s, alt: t('enroll.previewAlt', { n: active }) });

    if (!s) {
      // Страница не снята: то же стекло с рисунком именно этой страницы и та
      // же кнопка. Ручной ввод здесь уже не нужен — поля рядом открыты.
      mount(under,
        h('div', { class: 's-enroll__ask' },
          h('h2', { class: 's-enroll__ask-title' }, t(`enroll.page.${active}`)),
          h('p', { class: 's-enroll__ask-lead' }, t(`enroll.pageHint.${active}`))),
        scanBtn,
        uploadBtn);
      return;
    }

    mount(under,
      // Нерезкий разворот — состояние снимка, и кнопки в банере нет: та самая
      // пересъёмка стоит строкой ниже, дублировать её нечем (§10.7).
      s.blurry
        ? h('div', { class: 'banner banner--warn' },
            icon('warn'),
            h('span', { class: 'banner__text' }, t('enroll.blurry')))
        : null,

      h('div', { class: 's-enroll__tools' },
        rescanBtn,
        h('span', { class: 'spacer' }),
        h('button', {
          class: 'btn btn--secondary btn--icon btn--s', type: 'button',
          'aria-label': t('enroll.rotate'), title: t('enroll.rotate'), onClick: rotate,
        }, icon('refresh', { size: 20 })),
        h('button', {
          class: 'btn btn--danger btn--icon btn--s', type: 'button',
          'aria-label': t('enroll.delete'), title: t('enroll.delete'), onClick: () => remove(s),
        }, icon('trash', { size: 20 }))));
  }

  /* Развороты — это то, что оператор обязан снять, поэтому состояние стоит в
     самом переключателе: галочка у снятого, предупреждение у нерезкого, пустой
     кружок у забытого. Состояние словом — в доступном имени. */
  function drawPages() {
    PASSPORT_PAGES.forEach((p, i) => {
      const s = scanFor(p.page);
      const missing = !s ? 'enroll.pageMissing' : s.blurry ? 'enroll.pageBlurry' : null;
      const btn = pages.children[i];
      btn.setAttribute('aria-selected', String(p.page === active));
      btn.title = t(`enroll.page.${p.page}`);
      mount(btn,
        !s ? h('span', { class: 's-enroll__page-todo', 'aria-hidden': 'true' })
          : icon(s.blurry ? 'info' : 'check', { size: 16, cls: s.blurry ? 's-enroll__page-warn' : 's-enroll__page-done' }),
        t(`enroll.tab.${p.page}`),
        missing ? h('span', { class: 'sr-only s-enroll__page-state' }, `, ${t(missing)}`) : null);
    });
    stage.setAttribute('aria-labelledby', `enroll-page-${active}`);
    pageTabs.sync();
  }

  function drawBanner(reason = outcome) {
    outcome = reason;
    const nodes = [];

    if (sim.faults.network) {
      nodes.push(h('div', { class: 'banner banner--warn' },
        icon('warn'), h('span', { class: 'banner__text' }, t('err.offline'))));
    }
    if (sim.faults.scanner) {
      nodes.push(h('div', { class: 'banner banner--warn' },
        icon('warn'), h('span', { class: 'banner__text' }, t('enroll.noScanner'))));
    }
    if (reason === 'ocr') {
      nodes.push(h('div', { class: 'banner banner--warn' },
        icon('warn'), h('span', { class: 'banner__text' }, t('enroll.ocrFailed'))));
    }
    if (reason === 'manual') {
      nodes.push(h('div', { class: 'banner banner--info' },
        icon('edit'), h('span', { class: 'banner__text' }, t('enroll.manualHint'))));
    }
    if (typeof reason === 'number' && reason > 0) {
      // §6/S2b — сколько полей просит проверки. Число, а не «есть замечания»:
      // оператор должен знать, сколько раз ему предстоит поднять глаза на
      // документ, прежде чем нажать «Зарегистрировать». Это же число заменяет
      // собой чипы доверия на спокойных полях.
      nodes.push(h('div', { class: 'banner banner--warn' },
        icon('warn'), h('span', { class: 'banner__text' }, t('enroll.checkFields', { n: reason }))));
    }

    mount(opened ? banner : gateNote, ...nodes);
    (opened ? gateNote : banner).replaceChildren();
    scanBtn.disabled = sim.faults.scanner;
    rescanBtn.disabled = sim.faults.scanner;
  }

  async function shoot(page = nextPage()) {
    setLoading(scanBtn, true);
    setLoading(rescanBtn, true);
    const bed = opened ? glass : intakeGlass;
    if (opened) { shooting = true; drawStage(); }   // прежний снимок ложится обратно на стекло
    bed.scanning(true);
    try {
      const s = await enroll.scan(page);
      if (dead) return;

      // Разворот у страницы один: повторный снимок той же страницы заменяет
      // прежний, а не копится рядом. Пересканирование — это исправление
      // снимка, и две версии одной страницы паспорта означали бы вопрос
      // «какая настоящая», на который ответить нечем.
      const i = scans.findIndex(x => x.page === page);
      if (i !== -1) { URL.revokeObjectURL(scans[i].url); scans[i] = s; }
      else scans.push(s);
      active = page;
      shooting = false;

      showShot();
      await extract();
    } catch (e) {
      if (dead) return;
      toast(errText(e), 'error');
    } finally {
      if (!dead) {
        setLoading(scanBtn, false);
        setLoading(rescanBtn, false);
        if (shooting) { shooting = false; drawStage(); }
        bed.scanning(false);
        // Возвращает не только банер, но и disabled кнопок съёмки: setLoading
        // снимает блокировку безусловно, а тумблер «сканер недоступен» мог
        // остаться включённым (§7).
        drawBanner();
      }
    }
  }

  async function upload(file) {
    if (!file) return;
    fileInput.value = '';
    try {
      const r = await fileApi.upload(file);
      if (dead) return;
      // Файл гражданина в памяти вкладки — регистрируем, чтобы его отозвал
      // wipe(), даже если экран уйдёт не своим ходом (TTL, блокировка).
      trackBlobUrl(r.url);

      const page = scanFor(active) ? nextPage() : active;
      const i = scans.findIndex(x => x.page === page);
      if (i !== -1) { URL.revokeObjectURL(scans[i].url); scans[i] = { ...r, page, blurry: false }; }
      else scans.push({ ...r, page, blurry: false });
      active = page;

      showShot();
      await extract();
    } catch (e) {
      if (!dead) toast(errText(e), 'error');
    }
  }

  /* Снимок поднимается со стекла. При первом раскрытии экрана лист заодно
     переезжает из середины шага в левую колонку: тот же документ, а не новая
     картинка. Путь — свойства translate и scale, подъём — transform, поэтому
     они складываются в одно движение и не спорят. */
  function showShot() {
    if (opened) { showPage(active); glass.scanning(false); return; }

    const head = root.querySelector('.s-enroll__head');
    const headTop = head.getBoundingClientRect().top;
    const from = intakeGlass.page.getBoundingClientRect();
    glass.show({ kind: 'passport', n: active });
    glass.read();
    open(false);
    const to = glass.page.getBoundingClientRect();   // лист уже лежит в колонке
    drawPages();
    drawStage();
    if (!from.width || !to.width || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const css = getComputedStyle(root);
    const timing = {
      duration: parseFloat(css.getPropertyValue('--t-carousel')) || 500,
      easing: css.getPropertyValue('--ease-out').trim() || 'ease-out',
    };
    root.classList.add('is-flying');
    // Рабочий вид плотнее, и заголовок стоит выше: он доезжает, а не прыгает.
    head.animate([{ translate: `0 ${headTop - head.getBoundingClientRect().top}px` }, { translate: '0 0' }], timing);
    glass.page.animate([
      {
        translate: `${from.left + from.width / 2 - to.left - to.width / 2}px ${from.top + from.height / 2 - to.top - to.height / 2}px`,
        scale: from.width / to.width,
      },
      { translate: '0 0', scale: 1 },
    ], timing).finished.finally(() => root.classList.remove('is-flying')).catch(() => {});
  }

  /* Распознавание идёт по ВСЕМ снятым разворотам сразу, а не по последнему:
     адрес живёт на второй странице, ФИО на первой, и поле, прочитанное
     минуту назад, не должно обнуляться от того, что оператор доснял прописку. */
  async function extract() {
    // Ждут только пустые поля: прочитанное с прошлого разворота на месте.
    const waiting = [...F.values()].filter(f => !read || !String(f.api.value() || '').trim());
    for (const f of waiting) f.api.el.classList.add('is-reading');
    try {
      const res = await enroll.extract(scans);
      if (dead) return;

      read = true;
      for (const f of waiting) f.api.el.classList.remove('is-reading');
      lockFields(false);
      const flagged = fill(res.fields);
      drawBanner(flagged);

      // Курсор — в первое поле, которое просит проверки, а не в первое поле
      // формы: экран существует ради исправлений, и начинать надо с них. Из
      // помеченных — с того, что прочитано с этой страницы: иначе фокус на поле
      // с другой страницы тут же увёл бы только что снятый разворот с экрана.
      const checks = [...F.values()].filter(x => x.api.dataSource === 'check');
      const bad = checks.find(x => x.spec.page === active) || checks[0];
      (bad?.api.input || firstField())?.focus();
    } catch (e) {
      if (dead) return;
      if (e.code === 'OCR_FAILED') return openFields('ocr');
      toast(errText(e), 'error');
    } finally {
      for (const f of waiting) f.api.el.classList.remove('is-reading');
    }
  }

  function nextPage() {
    const free = PASSPORT_PAGES.find(p => !scanFor(p.page));
    return free?.page ?? active;
  }

  function rotate() {
    const s = scanFor(active);
    if (!s) return;
    s.rot = (s.rot || 0) + 90;
    drawStage();
  }

  function remove(s) {
    confirmDanger({
      title: t('enroll.deleteTitle'),
      body: h('p', {}, t('enroll.deleteBody')),
      confirmText: t('enroll.delete'),
      onConfirm: () => {
        URL.revokeObjectURL(s.url);
        scans = scans.filter(x => x !== s);
        // Разворот остаётся выбранным: на его месте встаёт пустое состояние с
        // кнопкой съёмки — ровно то, что оператор собирается сделать дальше.
        active = s.page;
        drawStage();
        drawPages();
      },
    });
  }

  /* Скан паспорта стирается с рабочего места, как только перестал быть нужен:
     на выходе с экрана и сразу после успешной записи в реестр. revoke на
     data-url безвреден, поэтому проверять происхождение не нужно — правило
     «URL, созданный из данных гражданина, отзывается» проще исключений. */
  function dropScans() {
    for (const s of scans) URL.revokeObjectURL(s.url);
    scans = [];
  }

  /* ============================================================
     Проверки
     ============================================================ */
  async function checkInn(api) {
    const v = api.raw();
    if (v.length !== 9) return;
    try {
      await enroll.checkInn(v);
      if (!dead) api.error('');
    } catch (e) {
      if (dead || e.code !== 'DUPLICATE_INN') return;
      api.error(t('enroll.dupInnShort'));
      duplicateModal(e);
    }
  }

  /* Дубль ИНН — не ошибка ввода, а развилка сценария: гражданин, скорее
     всего, УЖЕ зарегистрирован, просто с другого номера. Регистрировать его
     второй раз нельзя, и молча ругаться на поле бессмысленно — оператору
     нужно решение, а не отказ. */
  function duplicateModal(e) {
    let close = () => {};
    close = modal({
      title: t('enroll.dupTitle'),
      body: h('div', { class: 'stack g-3' },
        h('p', {}, t('enroll.dupBody', { name: e.maskedName || '' })),
        e.phone ? h('p', { class: 'small ink-faint' }, t('enroll.dupPhone', { phone: e.phone })) : null),
      actions: [
        h('button', { class: 'btn btn--secondary', onClick: () => close() }, t('enroll.dupFix')),
        h('button', {
          class: 'btn btn--primary',
          // Обратно на S2 — через два легальных перехода (§2.2), а не
          // самодельный ENROLL→IDENTIFY: ENROLLED значит «запись создана».
          onClick: () => { close(); leaveToProfile(); },
        }, t(desk ? 'catalog.viewBack' : 'enroll.dupIdentify')),
      ],
    });
  }

  /* Профиль у человека уже есть. В приёме по талону его теперь надо найти —
     обратно на S2; на регистрации с главной делать больше нечего. */
  function leaveToProfile() {
    const { ticket } = getState();
    dispatch('CANCEL');
    if (!desk) dispatch('START', { ticket });
  }

  function validate() {
    let first = null;

    for (const [id, { spec, api }] of F) {
      const raw = String(api.value() || '').trim();
      let err = '';

      if (spec.required && !raw) err = t('form.required');
      else if (raw && api.valid && !api.valid()) err = api.maskError;
      // Просроченный паспорт личность не удостоверяет — регистрировать по
      // нему нечего. Это не придирка формы, а причина, по которой гражданина
      // придётся отправить менять документ.
      else if (id === 'expires' && raw && isExpired(raw)) err = t('enroll.expired');

      api.error(err);
      if (err && !first) first = api;
    }

    if (first) {
      first.input.focus();
      first.el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    return !first;
  }

  /* ============================================================
     Шаги
     ============================================================ */
  function go(next) {
    stopStep();
    stopStep = () => {};
    step = next;
    phonePane.hidden = next !== 'phone';
    passportPane.hidden = next !== 'passport';
    facePane.hidden = next !== 'face';
    root.dataset.step = next;
    root.dataset.view = next === 'passport' && opened ? 'workspace' : 'gate';
    drawStepper();

    if (next === 'phone') drawPhone();
    if (next === 'face') drawFace();
    if (next === 'passport') (opened ? firstField() : scanBtn)?.focus();
  }

  /* Степпер — тот же, что у шагов оформления услуги (§3.2): номер-точка,
     пройденный зелёный с галочкой, текущий синий. Вернуться можно только к
     паспорту: подтверждённый телефон не правят — его меняют новой
     регистрацией, а не кнопкой «назад». */
  function drawStepper() {
    const i = STEPS.indexOf(step);
    steps.draw(t('enroll.stepsAria'), STEPS.map((id, k) => ({
      label: t(`enroll.step.${id}`),
      state: k < i ? 'done' : k === i ? 'active' : 'todo',
      onClick: k < i && id === 'passport' ? () => go('passport') : null,
    })));
  }

  /* Шаг: рисунок, вопрос с одной строкой пояснения и действие. Всё на одной
     оси и одним ритмом, поэтому собирает его одна функция. */
  function stepView({ art, title, lead }, ...content) {
    return h('div', { class: 's-enroll__step' },
      art,
      h('div', { class: 's-enroll__ask' },
        h('h2', { class: 's-enroll__ask-title' }, title),
        h('p', { class: 's-enroll__ask-lead' }, lead)),
      ...content);
  }

  /* Выходы из шага — тихая строка под ним, та же, что на поиске профиля. */
  function exits(...before) {
    return h('div', { class: 's-enroll__exits' }, ...before,
      h('button', { class: 'btn btn--ghost', type: 'button', onClick: cancel }, cancelText));
  }

  /* ---------- шаг 1 · телефон ----------
     Код уходит на номер, который гражданин держит в руках, и только этот
     номер, подтверждённый кодом, уйдёт в реестр. Номер, уже принадлежащий
     профилю, — не регистрация, а промах поиска: такого человека надо найти,
     а не завести второй раз.

     Поле — то же, что на поиске профиля: «+992» неизменяем, действие внутри. */
  function drawPhone({ taken = false } = {}) {
    let alive = true;
    stopStep();
    stopStep = () => { alive = false; };

    const note = h('div', { class: 's-enroll__note' }, taken ? takenNote() : null);
    const send = h('button', { class: 'btn btn--primary btn--l', type: 'submit' }, t('identify.smsSend'));
    const contact = lookupField({
      label: t('enroll.phoneLabel'), placeholder: t('enroll.phonePlaceholder'), name: 'phone',
      prefix: '+992', numeric: true, read: LOOKUP.phone, action: send,
    });
    contact.set(phone);
    contact.input.addEventListener('input', () => {
      phone = contact.parsed().value;
      contact.error('');
      note.replaceChildren();
    });

    const form = h('form', {
      class: 's-enroll__phone', novalidate: true,
      onSubmit: async e => {
        e.preventDefault();
        note.replaceChildren();
        const to = contact.parsed();
        if (!to.complete) { contact.error(t('enroll.phoneInvalid')); contact.input.focus(); return; }
        setLoading(send, true);
        try {
          const r = await identify.sms(to.value);
          if (alive) drawCode(r);
        } catch (err) {
          if (alive) mount(note, errorNote(err));
        } finally { if (alive) setLoading(send, false); }
      },
    }, contact.el);

    mount(phonePane,
      stepView({ art: scene('account-messages'), title: t('enroll.phoneTitle'), lead: t('enroll.phoneLead') }, note, form),
      exits());
    contact.input.focus();
  }

  /* Код. Номер можно поправить, пока код не введён: гражданин мог продиктовать
     старый. «Изменить» стоит рядом с номером — правят ровно то, что видно. */
  function drawCode(r) {
    let alive = true;
    let stopResend = () => {};
    stopStep();
    stopStep = () => { alive = false; stopResend(); };

    const note = h('div', { class: 's-enroll__note' });
    const cells = otpInput(code => confirm(code));
    const err = h('span', { class: 'field__error', role: 'alert', hidden: true });
    const confirmBtn = h('button', {
      class: 'btn btn--primary btn--l', type: 'button', onClick: () => confirm(cells.value()),
    }, t('identify.otpConfirm'));

    const resend = h('button', { class: 'btn btn--ghost btn--s', type: 'button' });
    const arm = () => {
      stopResend();
      stopResend = resendCooldown(resend, 60_000, 'identify.smsResend', 'identify.smsResendIn');
    };
    resend.addEventListener('click', async () => {
      try { await identify.sms(phone); if (alive) { arm(); cells.clear(); } }
      catch (e) { if (alive) mount(note, errorNote(e)); }
    });
    arm();

    const lead = [
      h('span', {}, t('identify.otpSentTo', { to: r.sentTo })),
      h('button', { class: 'btn btn--ghost btn--s s-enroll__change', type: 'button', onClick: () => drawPhone() },
        t('identify.change')),
    ];

    mount(phonePane,
      stepView({ art: scene('account-messages'), title: t('enroll.codeTitle'), lead }, note,
        h('div', { class: 's-enroll__code' }, cells.el, err, confirmBtn, resend,
          demoRow(t('identify.demo.otp'), () => cells.set(DEMO_CODE)))),
      exits());
    cells.focus();

    async function confirm(code) {
      errorLine(err);
      cells.error(false);
      setLoading(confirmBtn, true);
      try {
        const res = await identify.smsConfirm(code);
        if (!alive) return;
        if (res.registered) return void drawPhone({ taken: true });
        phone = res.phone;
        go('passport');
      } catch (e2) {
        if (!alive) return;
        cells.error(true);
        errorLine(err, errText(e2));
        cells.clear();
      } finally { if (alive) setLoading(confirmBtn, false); }
    }
  }

  function takenNote() {
    return h('div', { class: 'banner banner--info' },
      icon('user'),
      h('span', { class: 'banner__text' }, t(desk ? 'enroll.deskTaken' : 'enroll.phoneTaken')),
      h('button', {
        class: 'btn btn--ghost btn--s', type: 'button', onClick: leaveToProfile,
      }, t(desk ? 'catalog.viewBack' : 'enroll.findProfile')));
  }

  /* ---------- шаг 2 → 3 ----------
     Паспорт проверяется целиком ДО камеры: сверять лицо с документом, который
     ещё не готов уйти в реестр, — тратить время гражданина на шаг, который
     придётся повторить. */
  async function toFace() {
    if (!validate()) return;
    setLoading(nextBtn, true);
    try {
      await enroll.checkInn(F.get('inn').api.raw());
      if (!dead) go('face');
    } catch (e) {
      if (dead) return;
      if (e.code === 'DUPLICATE_INN') {
        F.get('inn').api.error(t('enroll.dupInnShort'));
        return duplicateModal(e);
      }
      toast(errText(e), 'error');
    } finally { if (!dead) setLoading(nextBtn, false); }
  }

  /* ---------- шаг 3 · лицо ----------
     Сверка стартует сама: гражданин уже смотрит в камеру, а кнопка «начать»
     была бы обрядом. Идёт она, совпала или прервана — показывает голова,
     нарисованная линией (face-scan.js, §3 live-scan). Камера дважды не узнала —
     оператор может сверить лицо с фото глазами: обязательный шаг без запасного пути оставил бы человека
     без регистрации из-за блика. Такая сверка честно помечается, и шаблона
     лица в записи тогда нет. */
  function drawFace() {
    let alive = true;
    stopStep = () => { alive = false; };
    face = null;

    const ring = faceScan();
    const title = h('h2', { class: 's-enroll__ask-title' });
    const caption = h('p', { class: 's-enroll__ask-lead' });
    const tile = h('div', { class: 'facescan facescan--embed' },
      ring.el, h('div', { class: 's-enroll__ask', role: 'status', 'aria-atomic': 'true' }, title, caption));
    const note = h('div', { class: 's-enroll__note' });

    registerBtn = h('button', {
      class: 'btn btn--primary btn--l', type: 'button', disabled: true, onClick: () => press(),
    }, t('enroll.submit'));
    let press = confirmSubmit;
    const main = (fn, key, disabled = false) => {
      press = fn;
      registerBtn.textContent = t(key);
      registerBtn.disabled = disabled;
    };

    // Сверка глазами — редкий путь, поэтому тихая кнопка под главной, а не
    // второе действие в банере: банер говорит, что случилось, и
    // предлагает ровно один следующий шаг — повтор.
    const manualBtn = h('button', {
      class: 'btn btn--ghost btn--s s-enroll__manual', type: 'button', hidden: true, onClick: manual,
    }, t('enroll.faceManual'));

    mount(facePane,
      h('div', { class: 's-enroll__step' },
        tile, note,
        h('div', { class: 's-enroll__act' }, registerBtn, manualBtn)),
      exits(h('button', {
        class: 'btn btn--ghost s-enroll__back', type: 'button', onClick: () => go('passport'),
      }, icon('chev-l', { size: 20 }), t('enroll.backToPassport'))));

    match();

    async function match() {
      note.replaceChildren();
      tile.classList.remove('facescan--success', 'facescan--error');
      tile.classList.add('facescan--scanning');
      ring.set('scanning');
      manualBtn.hidden = true;
      main(confirmSubmit, 'enroll.submit', true);
      title.textContent = t('enroll.faceMatching');
      caption.textContent = t('enroll.faceGuide');
      try {
        await enroll.faceMatch();
        if (!alive) return;
        accept({ matched: true }, 'enroll.faceMatched');
      } catch (e) {
        if (!alive) return;
        faceFails += 1;
        tile.classList.remove('facescan--scanning');
        tile.classList.add('facescan--error');
        ring.set('error');
        title.textContent = t('enroll.faceInterrupted');
        caption.textContent = t(e.code === 'FACE_MISMATCH' ? 'enroll.faceLook' : 'enroll.faceGuide');
        // Сбой связи говорит сообщение, отказ сверки — сама подпись под головой.
        // Повтор стоит на месте главной кнопки: другого шага сейчас нет.
        if (e.code !== 'FACE_MISMATCH') mount(note, errorNote(e));
        main(match, 'enroll.faceRetry');
        manualBtn.hidden = faceFails < 2;
      }
    }

    function manual() {
      manualBtn.hidden = true;
      accept({ manual: true }, 'enroll.faceManualDone');
      mount(note, message('info', t('enroll.faceManualNote')));
    }

    function accept(result, captionKey) {
      face = result;
      tile.classList.remove('facescan--scanning', 'facescan--error');
      tile.classList.toggle('facescan--success', !!result.matched);
      ring.set(result.matched ? 'success' : 'manual');
      title.textContent = t(result.matched ? 'enroll.faceSuccess' : 'enroll.faceByOperator');
      caption.textContent = t(captionKey);
      if (result.matched) note.replaceChildren();
      main(confirmSubmit, 'enroll.submit');
      registerBtn.focus();
    }
  }

  /* ============================================================
     Регистрация
     ============================================================ */
  function confirmSubmit() {
    if (!face) return;

    const checked = h('input', { class: 'check__input', type: 'checkbox' });
    let close = () => {};

    const ok = h('button', {
      class: 'btn btn--primary', type: 'button', disabled: true,
      onClick: () => { close(); send(); },
    }, t('enroll.submit'));

    checked.addEventListener('change', () => { ok.disabled = !checked.checked; });

    const v = id => F.get(id)?.api.value() || '';

    /* Подтверждение — это и есть момент согласия, поэтому список скоупов
       переехал сюда с экрана. Раньше «что будет записано в реестр» стояло
       панелью под формой и повторялось сводкой в этом же модале: один факт,
       две витрины (§10.6). А читает его оператор вслух ровно здесь — держа
       палец над кнопкой, а не пролистывая форму сорока строками выше. */
    close = modal({
      title: t('enroll.confirmTitle'),
      className: 's-enroll-confirm',
      wide: true,
      body: h('div', { class: 'stack g-4' },
        h('div', { class: 'def s-enroll-confirm__summary' },
          row(t('enroll.f.full'), v('full')),
          row(t('enroll.f.birth'), v('birth')),
          row(t('enroll.f.inn'), v('inn')),
          row(t('enroll.f.docNo'), v('docNo')),
          row(t('enroll.f.address'), v('address')),
          row(t('enroll.phone'), fmtPhone(phone)),
          row(t('enroll.f.face'), t(face.matched ? 'enroll.f.faceMatched' : 'enroll.f.faceManual'))),

        h('section', { class: 'stack g-3 s-enroll-confirm__consent' },
          h('h3', { class: 's-enroll-confirm__consent-title' }, t('enroll.consentTitle')),
          h('div', { class: 'check-list' },
            ...BASE_SCOPES.map(id => h('div', { class: 'check-item' },
              icon('check'),
              h('span', {}, t(`consent.scope.${id}`))))),
          h('p', { class: 'small ink-2' }, t('enroll.consentBody')),
          h('p', { class: 'small ink-faint' }, t('enroll.consentNote'))),

        // Та же логика, что и у «прочитано вслух» на S7: под записью в
        // государственный реестр подписывается оператор, и он должен сказать
        // это явно, а не нажатием кнопки «дальше». Сверку лица глазами он
        // подписывает здесь же — это его подпись, а не камеры.
        h('label', { class: 'check' }, checked,
          h('span', {}, t(face.manual ? 'enroll.attestManual' : 'enroll.attest')))),
      actions: [
        h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => close() }, t('common.cancel')),
        ok,
      ],
    });
  }

  async function send() {
    setLoading(registerBtn, true);
    try {
      // Вид значения в реестре берётся не из удобства формы, а из того, как
      // это же поле уже лежит у существующих граждан (mock/data.js): даты
      // «14.02.1991» строкой, ИНН — девятью цифрами без пробелов. Иначе
      // автозаполнение S6 подставляло бы новому гражданину ИНН с пробелами,
      // а старому — без, и оператор видел бы у одного человека два разных
      // формата одного и того же номера (ровно то, ради чего в fields.js
      // маска ложится и на реестровые значения).
      const fields = Object.fromEntries([...F].map(([id, { api }]) =>
        [id, id === 'inn' && api.raw ? api.raw() : api.value()]));

      const bind = getState().bind;
      await enroll.submit({
        fields,
        phone,
        face,
        by: t('enroll.by', { tson: bindTsonName(bind) || bind?.tson || '', n: bind?.window ?? '' }),
      });
      if (dead) return;

      // Реестр принял — копия паспорта на рабочем месте больше не нужна.
      dropScans();

      if (!desk) return void dispatch('ENROLLED');
      dispatch('REGISTERED');
      toast(t('enroll.done'), 'success', t('enroll.doneText'));
    } catch (e) {
      if (dead) return;
      if (e.code === 'DUPLICATE_INN') {
        go('passport');
        F.get('inn').api.error(t('enroll.dupInnShort'));
        return duplicateModal(e);
      }
      if (e.code === 'FIELDS_REQUIRED') { go('passport'); return void validate(); }
      // Ничего не потеряно: заполненное живёт в полях, повтор — той же кнопкой.
      toast(errText(e), 'error');
    } finally { if (!dead) setLoading(registerBtn, false); }
  }

  function cancel() {
    // Отмена стоит дорого: паспорт уже отсканирован и выправлен руками, и
    // случайный Esc не должен отправлять оператора и гражданина в начало.
    if (!read) return dispatch('CANCEL');
    confirmDanger({
      title: t('enroll.cancelTitle'),
      body: h('p', {}, t('enroll.cancelBody')),
      confirmText: t('enroll.cancelYes'),
      cancelText: t('enroll.cancelNo'),
      onConfirm: () => dispatch('CANCEL'),
    });
  }
}

const errorNote = (e, ...actions) => message(errTone(e), errText(e), ...actions);

function row(k, v) {
  return h('div', { class: 'def__row' },
    h('span', { class: 'def__key' }, k),
    h('span', { class: 'def__val grow' }, v));
}

const fmtPhone = d => (String(d).length === 9
  ? `+992 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7, 9)}`
  : d);

/* ============================================================
   states.js — все состояния АРМ одним списком. Только для разработки.

   Страница /tson/states/ показывает их рядом, демо-панель (demo.js) — только
   те, что относятся к открытому экрану. До состояния доводит сам экран:
   сценарий нажимает те же кнопки, что и оператор (state-runner.js), поэтому
   картинка не может разойтись с продуктом.

   Новое состояние = одна строка здесь: id, название, вид, сценарий.
   Виды: normal · empty · wait · error · dialog.
   routes — экраны группы; also — группы, которые живут поверх этих экранов.
   live — положения переключателей мока: такое состояние демо-панель включает
   на месте, не начиная смену заново.
   ============================================================ */
const state = (id, title, kind, run, extra = {}) => ({ id, title, kind, run, ...extra });

const MINUTE = 60_000;

export const GROUPS = [
  { id: 'login', title: 'Вход', routes: ['#/login', '#/bind'], states: [
    state('login', 'Логин и пароль', 'normal', s => s.see('#l-pass')),
    state('login-settings', 'Язык и тема', 'dialog', s => s.click('#topbar .btn--icon')),
    state('login-required', 'Пароль не введён', 'error', async s => {
      await s.click('[data-act="login-next"]');
      await s.see('.field__error');
    }),
    state('login-bad', 'Неверный логин или пароль', 'error', async s => {
      await s.type('#l-user', 'fail');
      await s.type('#l-pass', 'demo');
      await s.click('[data-act="login-next"]');
      await s.see('.field__error');
    }),
    state('login-code', 'Код подтверждения', 'normal', s => s.loginCode()),
    state('login-code-bad', 'Неверный код', 'error', async s => {
      await s.loginCode();
      await s.code('111111');
      await s.see('.field__error');
    }),
    state('login-lockout', 'Три неверных кода: вход закрыт', 'error', async s => {
      await s.loginCode();
      for (let i = 0; i < 3; i += 1) {
        await s.code('111111');
        await s.see('.otp--error');
      }
      await s.see('[data-act="login-enter"][data-locked-until]');
    }),
  ] },

  { id: 'shift', title: 'Смена и очередь', routes: ['#/idle'], also: ['lock'], states: [
    state('shift', 'Очередь и окно', 'normal', s => s.idle(), { live: { queue: 'normal', shift: 'normal' } }),
    state('shift-loading', 'Страница загружается', 'wait', s => { s.freeze(); return s.idle({ ready: false }); }),
    state('queue-loading', 'Очередь загружается', 'wait', async s => {
      s.sim.setQueueMode('loading');
      await s.idle({ ready: false });
      await s.see('.s-idle__main');
    }, { live: { queue: 'loading' } }),
    state('queue-empty', 'Очередь пуста', 'empty', async s => {
      s.sim.setQueueMode('empty');
      await s.idle({ ready: false });
      await s.see('.s-queue__state');
      await s.see('.s-idle__main');
    }, { live: { queue: 'empty' } }),
    state('queue-zone-empty', 'В выбранной зоне никого', 'empty', async s => {
      await s.clearZone('consulting');
      await s.idle();
      await s.choose('#desk-zone', 'consulting');
      await s.see('.s-queue__state');
    }),
    state('queue-error', 'Сервис очереди не отвечает', 'error', async s => {
      s.sim.setQueueMode('error');
      await s.idle({ ready: false });
      await s.see('.s-queue__state');
      await s.see('.s-idle__main');
    }, { live: { queue: 'error' } }),
    state('shift-first', 'Приёмов ещё не было', 'empty', async s => {
      s.shift.scenario(1, 'first');
      await s.idle();
    }, { live: { shift: 'first' } }),
    state('shift-no-applications', 'Приёмы были, заявлений нет', 'empty', async s => {
      s.shift.scenario(1, 'consult');
      await s.idle();
    }, { live: { shift: 'consult' } }),
    state('ticket-other-zone', 'Талон другой зоны', 'normal', async s => {
      await s.idle();
      await s.click('[data-ticket="t-B015"]');
      await s.see('.visit-actions__reason');
    }),
    state('ticket-elsewhere', 'Талон вызван к другому окну', 'normal', async s => {
      await s.idle();
      await s.click('[data-ticket="t-B014"]');
      await s.see('.visit-actions__reason');
    }),
    state('ticket-called', 'Талон вызван', 'normal', async s => { await s.idle(); await s.call(); }),
    state('ticket-calling', 'Вызов отправляется', 'wait', async s => {
      await s.idle();
      s.freeze();
      await s.click('.s-window [data-action="call"]');
    }),
    state('ticket-recalled', 'Повторные вызовы исчерпаны', 'normal', async s => {
      await s.idle();
      await s.call();
      await s.recall();
      await s.recall();
    }),
    state('ticket-no-show', 'Гражданин не подошёл', 'dialog', async s => {
      await s.idle();
      await s.call();
      await s.recall();
      await s.click('.s-window [data-action="noShow"]');
      await s.see('.ekh-dialog');
    }),
    state('ticket-serving', 'Приём начат и не завершён', 'normal', async s => {
      await s.reception();
      s.dispatch('CANCEL');
      await s.see('.s-window [data-action="finish"]');
      await s.see('.s-idle__main');
    }),
    state('ticket-finish', 'Завершение без входа в приём', 'dialog', async s => {
      await s.reception();
      s.dispatch('CANCEL');
      await s.click('.s-window [data-action="finish"]');
      await s.see('.s-finish__opt');
    }),
    state('transfer', 'Перевод в другое окно', 'dialog', async s => { await s.transfer(); await s.see('.s-transfer__win'); }),
    state('transfer-loading', 'Окна для перевода загружаются', 'wait', async s => { await s.transfer({ freeze: true }); }),
    state('transfer-error', 'Окна для перевода не загрузились', 'error', async s => {
      await s.transfer({ fault: 'network' });
      await s.see('.ekh-dialog .banner');
    }),
    state('shift-registered', 'Гражданин зарегистрирован в IMZO', 'normal', s => s.registered()),
    state('shift-help', 'Справка и клавиши', 'dialog', async s => {
      await s.idle();
      await s.press('idle.help');
      await s.see('.ekh-dialog');
    }),
    state('operator-menu', 'Меню оператора', 'dialog', async s => { await s.idle(); await s.click('.topbar__operator'); }),
    state('shift-end', 'Конец смены', 'dialog', async s => {
      await s.idle();
      await s.click('.topbar__operator');
      await s.press('shell.endShift');
      await s.see('.ekh-dialog');
    }),
    state('logout', 'Выход', 'dialog', async s => {
      await s.idle();
      await s.click('.topbar__operator');
      await s.press('shell.logout');
      await s.see('.ekh-dialog');
    }),
    state('window-narrow', 'Окно уже 960 px', 'error', async s => {
      await s.idle({ ready: false });
      await s.see('.too-small');
    }, { width: 800 }),
  ] },

  { id: 'identify', title: 'Поиск и вход гражданина', routes: ['#/identify'], states: [
    state('find-passport', 'Поиск по паспорту', 'normal', s => s.reception()),
    state('find-inn', 'Поиск по ИНН', 'normal', async s => { await s.reception(); await s.click('#identify-by-inn'); }),
    state('find-invalid', 'Номер введён не полностью', 'error', async s => {
      await s.reception();
      await s.lookup('passport', 'A123');
      await s.see('.field__error');
    }),
    state('find-searching', 'Идёт поиск', 'wait', async s => { await s.reception(); s.freeze(); await s.lookup('passport', s.KNOWN); }),
    state('find-registry-down', 'Реестр не отвечает', 'error', async s => {
      await s.reception();
      s.fault('registry');
      await s.lookup('passport', s.KNOWN);
      await s.see('.s-identify__banner .banner');
    }),
    state('find-offline', 'Нет связи', 'error', async s => {
      await s.reception();
      s.fault('network');
      await s.lookup('passport', s.KNOWN);
      await s.see('.s-identify__banner .banner');
    }),
    state('find-no-imzo', 'У гражданина нет IMZO', 'error', async s => {
      await s.reception();
      s.fault('imzo');
      await s.lookup('passport', s.KNOWN);
      await s.see('.s-identify__banner .banner');
    }),
    state('missing-passport', 'Профиля нет: паспорт', 'empty', async s => {
      await s.reception();
      await s.lookup('passport', s.UNKNOWN);
      await s.see('.s-identify__result--missing');
    }),
    state('missing-inn', 'Профиля нет: ИНН', 'empty', async s => {
      await s.reception();
      await s.lookup('inn', '555000111');
      await s.see('.s-identify__result--missing');
    }),
    state('registered', 'Возврат после регистрации', 'normal', async s => {
      await s.reception();
      s.dispatch('NOT_REGISTERED');
      s.dispatch('ENROLLED');
      await s.see('.banner--ok');
    }),
    state('qr', 'Вход по QR', 'wait', async s => { await s.found(); await s.see('.qr__code svg'); }),
    state('qr-loading', 'QR загружается', 'wait', async s => { await s.found({ freeze: true }); await s.see('.qr__code.is-loading'); }),
    state('push', 'Вход по уведомлению', 'normal', async s => { await s.found(); await s.click('#identify-tab-push'); }),
    state('push-waiting', 'Уведомление отправлено', 'wait', async s => {
      await s.found();
      await s.click('#identify-tab-push');
      await s.press('identify.pushSend');
      await s.see('.s-identify__body .is-waiting');
    }),
    state('push-failed', 'Уведомление не доставлено', 'error', async s => {
      await s.found();
      s.fault('push');
      await s.click('#identify-tab-push');
      await s.press('identify.pushSend');
      await s.see('.s-identify__banner .banner');
    }),
    state('sms', 'Вход по SMS', 'normal', async s => { await s.found(); await s.click('#identify-tab-otp'); }),
    state('sms-code', 'Код из SMS', 'normal', s => s.smsCode()),
    state('sms-code-bad', 'Неверный код из SMS', 'error', async s => {
      await s.smsCode();
      await s.code('111111');
      await s.see('.field__error');
    }),
    state('face', 'Вход по лицу', 'wait', async s => {
      await s.found();
      await s.press('identify.checkFace');
      await s.see('.facescan--scanning');
    }),
    state('face-failed', 'Лицо не совпало', 'error', async s => {
      await s.found();
      s.fault('face');
      await s.press('identify.checkFace');
      await s.see('.facescan--error');
    }),
  ] },

  { id: 'enroll', title: 'Регистрация в IMZO', routes: ['#/enroll'], states: [
    state('enroll-phone', 'Шаг 1: телефон', 'normal', s => s.enroll()),
    state('enroll-desk', 'С главной, без талона', 'normal', s => s.enroll({ desk: true })),
    state('enroll-desk-taken', 'С главной: профиль уже есть', 'error', async s => {
      await s.enrollCode('901234567', { desk: true });
      await s.code('123456');
      await s.see('.s-enroll__note .banner');
    }),
    state('enroll-code', 'Код на новый телефон', 'normal', s => s.enrollCode()),
    state('enroll-code-bad', 'Неверный код', 'error', async s => {
      await s.enrollCode();
      await s.code('111111');
      await s.see('.field__error');
    }),
    state('enroll-phone-taken', 'Телефон уже зарегистрирован', 'error', async s => {
      await s.enrollCode('901234567');
      await s.code('123456');
      await s.see('.s-enroll__note .banner');
    }),
    state('enroll-passport', 'Шаг 2: паспорт не отсканирован', 'empty', s => s.passport()),
    state('enroll-scanning', 'Паспорт сканируется', 'wait', async s => {
      await s.passport();
      s.freeze();
      await s.press('enroll.scan');
      await s.see('.scanner[data-state="scanning"]');
    }),
    state('enroll-read', 'Паспорт распознан, есть что проверить', 'normal', s => s.scanPassport()),
    state('enroll-blurry', 'Скан размыт', 'error', async s => {
      await s.passport();
      s.fault('blurry');
      await s.press('enroll.scan');
      await s.see('.s-enroll__stage .banner--warn');
      await s.until(() => !s.has('.is-reading'), 'распознавание');
    }),
    state('enroll-ocr-failed', 'Паспорт не распознан', 'error', async s => {
      await s.passport();
      s.fault('ocr');
      await s.press('enroll.scan');
      await s.see('.s-enroll__banner .banner');
    }),
    state('enroll-no-scanner', 'Сканер не отвечает', 'error', async s => {
      await s.passport();
      s.fault('scanner');
      await s.see('.s-enroll__note .banner');
    }),
    state('enroll-offline', 'Нет связи', 'error', async s => {
      await s.passport();
      s.fault('network');
      await s.see('.s-enroll__note .banner');
    }),
    state('enroll-manual', 'Ввод вручную', 'normal', async s => { await s.passport(); await s.press('enroll.manual'); }),
    state('enroll-required', 'Поля не заполнены', 'error', async s => {
      await s.passport();
      await s.press('enroll.manual');
      await s.press('enroll.next');
      await s.see('.field__error');
    }),
    state('enroll-duplicate', 'ИНН уже зарегистрирован', 'error', async s => {
      await s.scanPassport();
      await s.type('[name="inn"]', '123456789');
      await s.press('enroll.next');
      await s.see('.ekh-dialog');
    }),
    state('enroll-delete-scan', 'Удаление скана', 'dialog', async s => {
      await s.scanPassport();
      await s.press('enroll.delete');
      await s.see('.ekh-dialog');
    }),
    state('enroll-face', 'Шаг 3: сверка лица', 'wait', async s => { await s.enrollFace({ freeze: true }); }),
    state('enroll-face-ok', 'Лицо совпало', 'normal', async s => { await s.enrollFace(); await s.see('.facescan--success'); }),
    state('enroll-face-failed', 'Лицо не совпало', 'error', async s => { await s.enrollFace({ fault: 'face' }); await s.see('.facescan--error'); }),
    state('enroll-face-twice', 'Две неудачи: сверка глазами', 'error', async s => { await s.faceTwice(); }),
    state('enroll-face-manual', 'Сверил оператор', 'normal', async s => {
      await s.faceTwice();
      await s.press('enroll.faceManual');
      await s.see('.s-enroll__note .banner--info');
    }),
    state('enroll-confirm', 'Подтверждение регистрации', 'dialog', async s => {
      await s.enrollFace();
      await s.press('enroll.submit');
      await s.see('.s-enroll-confirm');
    }),
    state('enroll-cancel', 'Отмена регистрации', 'dialog', async s => {
      await s.scanPassport();
      await s.press('common.cancelVisit');
      await s.see('.ekh-dialog');
    }),
  ] },

  { id: 'services', title: 'Выбор услуги', routes: ['#/choose', '#/session/catalog', '#/catalog-view'], states: [
    state('choose', 'Услуга из талона', 'normal', s => s.verified()),
    state('choose-off', 'Услуга из талона недоступна', 'error', s => s.verified('vehicle-reg')),
    state('catalog', 'Смена услуги: каталог', 'normal', s => s.catalogue()),
    state('service', 'Карточка услуги', 'dialog', async s => { await s.catalogue(); await s.click('.s-catalog__freq'); await s.see('.drawer'); }),
    state('service-off', 'Услуга недоступна', 'error', async s => {
      await s.catalogue();
      await s.search('ТС');
      await s.click('#srv-vehicle-reg');
      await s.see('.drawer');
    }),
    state('category', 'Услуги категории', 'normal', async s => { await s.catalogue(); await s.click('.s-catalog__cat'); await s.see('.s-catalog__filter, .empty'); }),
    state('category-empty', 'В категории нет услуг', 'empty', async s => { await s.catalogue(); await s.emptyCategory(); await s.see('.s-catalog__results .empty'); }),
    state('search', 'Результаты поиска', 'normal', async s => { await s.catalogue(); await s.search('справка'); await s.see('.srv-row'); }),
    state('search-loading', 'Идёт поиск услуги', 'wait', async s => { await s.catalogue(); s.freeze(); await s.search('справка'); await s.see('.s-catalog__results .skel'); }),
    state('search-empty', 'Ничего не найдено', 'empty', async s => { await s.catalogue(); await s.search('космос'); await s.see('.s-catalog__results .empty'); }),
    state('search-error', 'Поиск не работает', 'error', async s => {
      await s.catalogue();
      s.fault('network');
      await s.search('справка');
      await s.see('.s-catalog__results [role="alert"]');
    }),
    state('catalog-offline', 'Каталог без связи', 'error', async s => {
      await s.catalogue({ fault: 'network' });
      await s.see('.s-catalog__browse .banner');
    }),
    state('catalog-view', 'Каталог для справки', 'normal', async s => {
      await s.idle();
      s.open('#/catalog-view');
      await s.see('.s-catalog__cats');
    }),
    state('guest', 'Гость: услуги без входа', 'normal', async s => { await s.guest(); }),
  ] },

  { id: 'consent', title: 'Согласие гражданина', routes: ['#/consent'], states: [
    state('consent-waiting', 'Ждём ответ', 'wait', s => s.consent()),
    state('consent-late', 'Осталось меньше 30 секунд', 'wait', async s => {
      await s.consent();
      s.skip(96_000);
      await s.see('.ring--warn');
    }),
    state('consent-granted', 'Согласие получено', 'normal', async s => {
      await s.consent();
      s.freeze();
      s.sim.consentGranted();
      await s.see('.is-granted');
    }),
    state('consent-denied', 'Гражданин отказал', 'error', async s => { await s.consent(); s.sim.consentDenied(); await s.see('.hero-mark--error'); }),
    state('consent-timeout', 'Время вышло', 'error', async s => { await s.consent(); s.sim.consentTimeout(); await s.see('.hero-mark--warn'); }),
    state('consent-failed', 'Запрос не отправлен', 'error', async s => {
      await s.verified();
      s.fault('network');
      s.dispatch('ID_SENT', { service: 'fam-cert', scopes: ['profile', 'address', 'family'] });
      await s.see('.hero-mark--warn');
    }),
  ] },

  { id: 'data', title: 'Данные гражданина', routes: ['#/session/data'], also: ['finish'], states: [
    state('data', 'Профиль', 'normal', async s => { await s.data(); await s.see('.def__row'); }),
    state('data-documents', 'Документы', 'normal', async s => { await s.data('documents'); await s.see('[data-scope="documents"] .def__row'); }),
    state('data-loading', 'Данные загружаются', 'wait', async s => { await s.data(null, { freeze: true }); await s.see('.s-data__pane .skel'); }),
    state('data-empty', 'Записей нет', 'empty', async s => { s.fault('noDocuments'); await s.data('documents'); await s.see('.s-data__pane .empty'); }),
    state('data-stale', 'Данные могли устареть', 'error', async s => { s.fault('registry'); await s.data(); await s.see('.s-data__pane .banner--warn'); }),
    state('data-error', 'Данные не загрузились', 'error', async s => { s.fault('network'); await s.data(); await s.see('.s-data__pane .banner'); }),
    state('data-locked', 'Нет доступа к разделу', 'empty', async s => { await s.data('income'); await s.see('.s-data__pane .empty'); }),
    state('access', 'Выданный доступ', 'dialog', async s => { await s.data(); await s.click('.topbar__visit--open'); await s.see('.citizen'); }),
    state('scope-ask', 'Запрос доступа', 'dialog', s => s.scope()),
    state('scope-waiting', 'Ждём разрешение', 'wait', s => s.scope({ send: true })),
    state('scope-granted', 'Доступ выдан', 'normal', async s => {
      await s.scope({ send: true });
      s.freeze();
      s.sim.scopeGranted();
      await s.see('.s-scope .hero-mark');
    }),
    state('scope-denied', 'В доступе отказано', 'error', async s => { await s.scope({ send: true }); s.sim.scopeDenied(); await s.see('.s-scope .hero-mark--error'); }),
    state('scope-timeout', 'Гражданин не ответил', 'error', async s => { await s.scope({ send: true }); s.skip(61_000); await s.see('.s-scope .hero-mark--warn'); }),
    state('scope-failed', 'Запрос доступа не отправлен', 'error', async s => {
      await s.scope();
      s.fault('network');
      await s.press('scope.send');
      await s.see('.hero-mark--warn');
    }),
  ] },

  { id: 'form', title: 'Заявление', routes: ['#/session/form'], also: ['finish'], states: [
    state('form', 'Поля заполнены из реестра', 'normal', s => s.form('fam-cert')),
    state('form-long', 'Длинная форма', 'normal', s => s.form('marriage')),
    state('form-loading', 'Данные подтягиваются', 'wait', async s => { s.freeze(); await s.session('fam-cert'); await s.see('.s-form__form'); }),
    state('form-data', 'Открыт раздел данных', 'normal', async s => { await s.form('fam-cert'); await s.click('.s-scopes__row[aria-expanded]:not([aria-expanded="true"])'); await s.see('.s-data__pane .def__row'); }),
    state('form-prior', 'Есть заявление в работе', 'normal', async s => { await s.priorCase('no-crime'); await s.see('.s-form__prior'); }),
    state('form-errors', 'Ошибки в полях', 'error', async s => {
      await s.form('marriage');
      await s.press('form.next');
      await s.see('.s-form__summary');
    }),
    state('form-stale', 'Реестр не отвечает', 'error', async s => {
      s.fault('registry');
      await s.session('fam-cert');
      await s.see('.s-form__form > div > .banner--warn');
      await s.see('.s-data__pane .def__row');
    }),
    state('form-offline', 'Нет связи', 'error', async s => {
      s.fault('network');
      await s.session('fam-cert');
      await s.see('.s-form__form > div > .banner--warn');
      await s.see('.s-data__pane .banner');
    }),
    state('form-draft', 'Найден черновик', 'normal', s => s.draft()),
    state('form-conflict', 'Черновик расходится с реестром', 'error', async s => {
      await s.draft();
      await s.press('form.draftRestore');
      await s.see('.field__hint--warn');
    }),
    state('form-saved', 'Черновик сохранён', 'normal', async s => {
      await s.form('fam-cert');
      await s.press('form.saveDraft');
      await s.until(() => s.q('.s-form__saved')?.textContent, 'отметка о сохранении');
    }),
    state('form-save-failed', 'Черновик не сохранён', 'error', async s => {
      await s.form('fam-cert');
      s.fault('network');
      await s.press('form.saveDraft');
      await s.until(() => s.q('.s-form__saved')?.textContent, 'отметка о сохранении');
    }),
    state('form-guest', 'Форма гостя', 'normal', async s => { await s.guestForm(); }),
  ] },

  { id: 'docs', title: 'Документы', routes: ['#/session/docs'], also: ['finish'], states: [
    state('docs', 'Паспорт уже в реестре', 'normal', s => s.docs('no-crime')),
    state('docs-empty', 'Документ не отсканирован', 'empty', s => s.docs('marriage', 1)),
    state('docs-none', 'Документы не нужны', 'empty', async s => { await s.guestForm(); s.dispatch('GOTO', { step: 'docs' }); await s.see('.s-docs__stage .empty'); }),
    state('docs-scanning', 'Идёт сканирование', 'wait', async s => { await s.docs('marriage', 1); s.freeze(); await s.press('docs.scan'); await s.see('.s-docs__stage.is-scanning'); }),
    state('docs-scanned', 'Документ отсканирован', 'normal', s => s.scanDoc()),
    state('docs-passport', 'Паспорт отсканирован', 'normal', s => s.scanDoc({ index: 0, pages: 2 })),
    state('docs-photo', 'Фотография отсканирована', 'normal', s => s.scanDoc({ service: 'passport-replace', index: 1 })),
    state('docs-blurry', 'Скан размыт', 'error', async s => { s.fault('blurry'); await s.scanDoc(); await s.see('.s-docs__item.is-blurry'); }),
    state('docs-no-scanner', 'Сканер не отвечает', 'error', async s => { await s.docs('marriage', 1); s.fault('scanner'); await s.see('.s-docs .banner--warn'); }),
    state('docs-offline', 'Нет связи', 'error', async s => { await s.docs('marriage', 1); s.fault('network'); await s.see('.s-docs .banner--warn'); }),
    state('docs-extra', 'Дополнительный документ', 'normal', async s => { await s.docs('no-crime'); await s.press('docs.addOther'); await s.see('.s-docs__item:nth-of-type(1)'); }),
    state('docs-delete', 'Удаление скана', 'dialog', async s => { await s.scanDoc(); await s.press('docs.delete'); await s.see('.ekh-dialog'); }),
    state('review', 'Проверка перед отправкой', 'dialog', async s => { await s.docs('no-crime'); await s.press('desk.review'); await s.see('.s-review'); }),
    state('submitting', 'Заявление отправляется', 'wait', async s => { await s.docs('no-crime'); await s.submit({ freeze: true }); }),
    state('submit-failed', 'Заявление не отправлено', 'error', async s => { await s.docs('no-crime'); await s.submit({ fault: 'network' }); await s.see('.s-docs [role="alert"]'); }),
  ] },

  { id: 'result', title: 'Результат', routes: ['#/session/result'], also: ['finish'], states: [
    state('result', 'Справка готова сразу', 'normal', async s => { await s.result('fam-cert'); await s.see('.doc-page'); }),
    state('result-loading', 'Справка готовится', 'wait', async s => { await s.result('fam-cert', { freeze: true }); await s.see('.s-result__body .skel'); }),
    state('result-failed', 'Справка не сформирована', 'error', async s => { await s.result('fam-cert', { fault: 'network' }); await s.see('.hero-mark--warn'); }),
    state('result-print-failed', 'Принтер не печатает', 'error', async s => {
      await s.result('fam-cert');
      s.fault('printer');
      await s.press('result.print');
      await s.see('.ekh-toast--error');
      s.freeze();
    }),
    state('result-sent', 'Отправлено в приложение', 'normal', async s => { await s.result('fam-cert'); await s.press('result.toApp'); await s.see('.s-result__actions .is-done'); }),
    state('payment', 'Ожидает оплаты', 'wait', async s => { await s.result('no-crime'); await s.see('.s-result__payment'); }),
    state('processing', 'Заявление в работе', 'wait', async s => { await s.result('no-crime', { advance: 1 }); await s.see('.timeline'); }),
    state('ready', 'Готово к выдаче', 'normal', async s => { await s.result('no-crime', { advance: 2 }); await s.see('.doc-page'); }),
    state('issued', 'Документ выдан', 'normal', async s => { await s.result('no-crime', { advance: 2 }); await s.press('desk.handover'); }),
  ] },

  { id: 'finish', title: 'Завершение и время приёма', routes: [], states: [
    state('finish', 'Завершение приёма', 'dialog', async s => { await s.finish(); await s.see('.s-finish__opt'); }),
    state('finish-accepted', 'Завершение с заявлением', 'dialog', async s => { await s.result('no-crime'); await s.endVisit(); await s.see('.s-finish__opt'); }),
    state('finish-loading', 'Варианты загружаются', 'wait', async s => { await s.finish({ freeze: true }); await s.see('.s-finish__skel'); }),
    state('finish-error', 'Варианты не загрузились', 'error', async s => { await s.finish({ fault: 'network' }); await s.see('.ekh-dialog .banner'); }),
    state('finish-no-ticket', 'Приём без талона', 'dialog', async s => { await s.finish({ ticket: false }); await s.see('.modal__foot'); }),
    state('finish-done', 'Приём завершён', 'normal', async s => {
      await s.finish();
      await s.click('.s-finish__opt:not(.is-off) input');
      await s.press('visit.finish.confirm');
      await s.see('.ekh-toast--success');
      await s.see('.s-queue__row:not(.s-queue__row--skel)');
      await s.see('.s-idle__main');
      s.freeze();
    }),
    state('time-warning', 'Осталось меньше 5 минут', 'error', async s => { await s.form('fam-cert'); s.skip(25 * MINUTE); await s.see('.topbar__timer.is-warn'); }),
    state('time-extend', 'Продлить приём?', 'dialog', s => s.extend()),
    state('time-extend-waiting', 'Продление: ждём гражданина', 'wait', s => s.extend({ send: true })),
    state('time-extend-denied', 'В продлении отказано', 'error', async s => { await s.extend({ send: true }); s.sim.consentDenied(); await s.see('.ekh-dialog .hero-mark--error'); }),
    state('time-over', 'Время приёма вышло', 'error', async s => { await s.form('fam-cert'); s.skip(31 * MINUTE); await s.see('.ekh-dialog'); await s.see('.s-idle__main'); }),
    state('revoked', 'Гражданин отозвал согласие', 'error', async s => { await s.form('fam-cert'); s.dispatch('REVOKED'); await s.see('.interstitial'); }),
  ] },

  { id: 'lock', title: 'Блокировка', routes: [], states: [
    state('locked', 'Рабочее место закрыто', 'normal', async s => { await s.idle(); s.dispatch('LOCK'); await s.see('.s-locked'); }),
    state('locked-session', 'Закрыто во время приёма', 'normal', async s => { await s.form('fam-cert'); s.dispatch('LOCK'); await s.see('.s-locked .chip'); }),
    state('locked-bad', 'Неверный пароль', 'error', async s => {
      await s.idle();
      s.dispatch('LOCK');
      await s.type('#locked-pass', 'fail');
      await s.click('.s-locked__card [type="submit"]');
      await s.see('.s-locked .field__error');
    }),
  ] },

  { id: 'center', title: 'Панель руководителя отделения', routes: ['#/dashboard-center'], states: [
    state('center', 'Сегодня', 'normal', s => s.dashboard('center'), { live: { dash: 'normal' } }),
    state('center-week', 'Неделя', 'normal', async s => { await s.dashboard('center'); await s.choose('#dash-period', 'week'); }),
    state('center-high', 'Высокая очередь', 'normal', s => s.dashboard('center', 'high'), { live: { dash: 'high' } }),
    state('center-loading', 'Загрузка', 'wait', s => s.dashboard('center', 'loading'), { live: { dash: 'loading' } }),
    state('center-empty', 'За период нет данных', 'empty', s => s.dashboard('center', 'empty'), { live: { dash: 'empty' } }),
    state('center-error', 'Данные не обновились', 'error', s => s.dashboard('center', 'error'), { live: { dash: 'error' } }),
    state('center-queue', 'Очередь зоны', 'dialog', async s => { await s.dashboard('center'); await s.click('.queue-card'); await s.see('.drawer'); }),
    state('center-window', 'Показатели окна', 'dialog', async s => { await s.dashboard('center'); await s.click('.window-table tbody tr'); await s.see('.drawer'); }),
  ] },

  { id: 'network', title: 'Панель руководства', routes: ['#/dashboard-leadership'], states: [
    state('network', 'Вся сеть', 'normal', s => s.dashboard('leadership'), { live: { dash: 'normal' } }),
    state('network-region', 'Один регион, без проблем', 'normal', async s => { await s.dashboard('leadership'); await s.choose('#net-region', 'sughd'); }),
    state('network-loading', 'Загрузка', 'wait', s => s.dashboard('leadership', 'loading'), { live: { dash: 'loading' } }),
    state('network-empty', 'Отчётов нет', 'empty', s => s.dashboard('leadership', 'empty'), { live: { dash: 'empty' } }),
    state('network-error', 'Данные не обновились', 'error', s => s.dashboard('leadership', 'error'), { live: { dash: 'error' } }),
  ] },
];

export const KINDS = [
  ['normal', 'Обычные'],
  ['empty', 'Пустые'],
  ['wait', 'Загрузка и ожидание'],
  ['error', 'Ошибки и сбои'],
  ['dialog', 'Окна и меню'],
];

export const STATES = GROUPS.flatMap(group => group.states.map(item => ({ ...item, group })));

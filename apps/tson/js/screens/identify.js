/* ============================================================
   S2 · Идентификация гражданина · #/identify  (§6/S2)

   Приём начинается с одного вопроса реестру: есть ли у человека профиль.
   Два этапа: строка поиска и ответ реестра. Ответ — заголовок экрана
   («Профиль найден» / «Профиля нет»), под ним то, что искали, и «Изменить».
   В карточке остаётся только следующий шаг, а «гость» и «отменить» стоят под
   ней той же строкой, что и на поиске.

   1. Поиск. Под переключателем «Паспорт | ИНН» — поле с кнопкой поиска.
      Оператор не спрашивает гражданина «у вас есть аккаунт?»: люди этого не
      помнят, и раньше ответ выяснялся только после SMS-кода, когда обещание
      «сейчас войдём» уже было дано вслух. Теперь развилку решает реестр, и
      сразу. Чем искать, выбирает оператор, а не поле: угадывание по первой
      букве было незаметным правилом, которое приходилось объяснять.

   2а. Профиль есть → способ входа: QR-код на этом экране, уведомление в
       приложение IMZO или код по SMS. Все три привязаны к найденному профилю
       (mock/api.js, `target`): скан из чужого приложения не пройдёт, поэтому
       человек из очереди не откроет оператору свои данные вместо данных того,
       кто стоит у окна. Нет телефона с собой — сверка лица с профилем: тихая
       строка под способами, а не четвёртая вкладка — это исключение, а не
       выбор.

   2б. Профиля нет → регистрация в три шага (телефон, паспорт, лицо) на S2b.
       Карточка называет шаги ДО начала: паспорт нужно попросить сразу, а не
       узнать о нём на втором экране.

   Приёмка §6/S2: «до подтверждения согласия интерфейс не показывает ничего,
   кроме маскированного ФИО из отклика идентификации». Поиск имени не отдаёт
   вовсе — только «есть / нет» и маску номера, на который уйдёт код.

   Ответ гражданина (скан QR, подтверждение push, совпадение лица) приходит не
   из await на запрос, а событием — за гражданина играет демо-панель (§11.5).
   Отсюда identify.wait().
   ============================================================ */
import { h, mount, icon, scene, makeTablist, demoRow, mmss, note, errTone } from '../ui.js';
import { faceScan } from '../face-scan.js';
import { loadFace } from '../face-model.js';
import { t, errText } from '../i18n.js';
import { dispatch, getState, subscribe, ST } from '../store.js';
import { identify, sim, DEMO_CODE } from '../mock/api.js';
import { LOOKUP } from '../mock/data.js';
import { lookupField, otpInput, setLoading, resendCooldown, errorLine } from '../fields.js';
import { countdown } from '../clock.js';
import { qrSvg } from '/design-system/js/qr.js';

/* Порядок = порядок схемы приёма: QR не требует от гражданина ничего, кроме
   камеры, уведомление — открытого приложения, SMS — только телефона и
   поэтому стоит последним, как резерв для всех. */
const METHODS = [
  { id: 'qr',   key: 'identify.qr' },
  { id: 'push', key: 'identify.push' },
  { id: 'otp',  key: 'identify.otp' },
];

/* Чем искать — документом, который лежит перед оператором. Телефон в этом
   ряду не стоит: номер меняют и отдают родственникам, профиль по нему
   находился бы чужой. Он понадобится дальше — как способ входа (SMS) и как
   первый шаг регистрации. У паспорта поле ждёт букву серии и цифры. */
const LOOKUP_BY = {
  passport: { numeric: false },
  inn:      { numeric: true },
};

const REGISTRATION = ['phone', 'passport', 'face'];

export function renderIdentify(host) {
  loadFace();                // заранее: к сверке лица рисунок уже здесь
  let dead = false;
  let found = null;          // ответ поиска: { kind, sentTo, face } — без ПД
  let query = '';            // что искали, как это видно оператору
  let by = 'passport';       // выбранный способ поиска
  // Набранное — у каждого способа своё: переключился на ИНН и обратно —
  // паспорт на месте. «Изменить» возвращает к тому же значению.
  const drafts = { passport: '', inn: '' };
  let method = null;
  let lastMethod = 'qr';
  let stop = () => {};       // таймеры и ожидания текущего метода

  // Узлы ступени «способ входа». Объявлены здесь, а не рядом с drawFound:
  // экран возвращает teardown раньше, чем дошёл бы до них, и let ниже return
  // остался бы непроинициализированным навсегда.
  let methods = null;        // область способов внутри карточки
  let demo = null;           // «Демо»: ответ за гражданина
  let answer = () => {};     // чем он отвечает на текущий способ
  let banner = null;
  let body = null;
  let seg = null;
  let tabs = null;

  // Экран меняет содержимое целиком, поэтому объявление о результате поиска
  // живёт вне его: узел, вставленный вместе с текстом, скринридер не
  // читает, а изменение текста в живой области — читает (§9).
  const live = h('p', { class: 'sr-only', 'aria-live': 'polite' });
  const card = h('div', { class: 's-identify__card' });
  const heading = h('h1', { class: 'page-title' }, t('identify.searchTitle'));
  const cancel = h('div', { class: 'row center s-identify__foot' },
    h('button', { class: 'btn btn--ghost', type: 'button', onClick: () => dispatch('CANCEL') },
      t('common.cancelVisit')));
  const page = h('div', { class: 'canvas s-gate s-identify' }, card);
  const links = h('div', { class: 's-identify__links' });
  mount(host, page, live);

  /* Ответ реестра: заголовок, карточка, тихая строка под ней. Гость — только
     когда профиля нет: найденный профиль — уже не повод обслуживать анонимно. */
  function resultLayout(state) {
    card.className = 'panel s-identify__card';
    mount(page,
      summary(state),
      card,
      mount(links, state === 'missing' ? guestRow() : null, cancel));
    page.dataset.result = state;
    live.textContent = t(`identify.${state}`);
  }

  // 1/2/3 — переключение способа (§11.6). Только когда профиль найден:
  // до поиска выбирать нечего, и цифра должна печататься в поле.
  //
  // В фазе перехвата, а не всплытия: прототип вешает на те же цифры
  // переключение платформ (design-system/js/platform-switcher.js), и оно
  // стоит на window раньше экрана. На всплытии оно срабатывало первым, и
  // «3 — SMS» уводило оператора посреди приёма в АРМ ведомства.
  const onKey = e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    if (!found || typing || e.ctrlKey || e.metaKey || e.altKey) return;
    const i = ['1', '2', '3'].indexOf(e.key);
    if (i === -1) return;
    e.preventDefault();
    drawMethods(METHODS[i].id);
  };
  addEventListener('keydown', onKey, true);

  drawFind();

  return () => {
    dead = true;
    stop();
    identify.forget();
    removeEventListener('keydown', onKey, true);
  };

  /* ============================================================
     Ступень 1 · поиск
     ============================================================ */
  function drawFind(kind = by) {
    halt();
    found = null;
    by = kind;

    let look = null;
    const slot = h('div', { id: 'identify-lookup', role: 'tabpanel' });
    const banner = h('div', { class: 's-identify__banner' });
    const find = h('button', { class: 'btn btn--primary btn--l', type: 'submit' },
      h('span', {}, t('identify.find')));

    const choice = h('div', { class: 'seg s-identify__types', role: 'tablist', 'aria-label': t('identify.lookupBy') },
      ...Object.keys(LOOKUP_BY).map(k => h('button', {
        class: 'seg__item', role: 'tab', type: 'button', id: `identify-by-${k}`,
        'aria-selected': String(k === by), 'aria-controls': 'identify-lookup',
        onClick: () => pick(k, true),
      }, t(`identify.by.${k}`))));
    // Стрелки переключают сегмент, оставляя фокус на нём (§6, модель
    // таб-листа); щелчок — сразу в поле: выбрал «Паспорт» — значит, печатаешь.
    const tabs = makeTablist(choice, {
      onSelect: btn => pick(Object.keys(LOOKUP_BY)[[...choice.children].indexOf(btn)], false),
    });

    const form = h('form', {
      class: 'stack g-4 s-identify__form', novalidate: true,
      onSubmit: async e => {
        e.preventDefault();
        banner.replaceChildren();
        const q = look.parsed();
        if (!q.complete) {
          look.error(t(`identify.invalid.${by}`));
          look.input.focus();
          return;
        }
        const submitted = look;
        setLoading(find, true);
        try {
          const r = await identify.lookup({ kind: by, value: q.value });
          if (dead || look !== submitted || look.parsed().value !== q.value) return;
          query = q.display;
          if (r.needsImzo) {
            mount(banner, h('p', { class: 'banner banner--warn', role: 'alert' }, icon('warn'), t('desk.imzoRequired')));
          } else if (r.found) drawFound(r);
          else drawMissing(r);
        } catch (err) {
          if (dead || look !== submitted || look.parsed().value !== q.value) return;
          if (err.code === 'BAD_LOOKUP') look.error(t(`identify.invalid.${by}`));
          else mount(banner, errorBanner(err));
        } finally { if (!dead) setLoading(find, false); }
      },
    }, choice, slot, banner);

    card.className = 's-identify__card s-identify__search';
    live.textContent = '';
    mount(page, card);
    mount(card,
      h('header', { class: 's-identify__heading' }, scene('account-profile'), heading),
      form,
      h('div', { class: 's-identify__links' }, guestRow(), cancel));
    field();
    // Профиль только что создан: сообщение стоит там же, где любой ответ поиска.
    if (getState().identify?.registered) {
      mount(banner, h('p', { class: 'banner banner--ok', role: 'status' }, icon('check'),
        h('span', { class: 'banner__text' }, t('desk.registered'))));
    }
    look.input.focus();

    function pick(k, typing) {
      if (k === by) { if (typing) look.input.focus(); return; }
      drafts[by] = look.value();
      by = k;
      [...choice.children].forEach(btn =>
        btn.setAttribute('aria-selected', String(btn.id === `identify-by-${k}`)));
      tabs.sync();
      banner.replaceChildren();
      field();
      if (typing) look.input.focus();
    }

    function field() {
      look = lookupField({
        label: t(`identify.field.${by}`),
        placeholder: t(`identify.placeholder.${by}`),
        read: LOOKUP[by],
        action: find,
        ...LOOKUP_BY[by],
      });
      look.set(drafts[by]);
      look.input.addEventListener('input', () => {
        look.error('');
        banner.replaceChildren();
        drafts[by] = look.value();
      });
      slot.setAttribute('aria-labelledby', `identify-by-${by}`);
      mount(slot, look.el);
    }
  }

  /* Итог поиска — заголовок экрана: что ответил реестр и по чему искали.
     «Изменить» возвращает на поиск с тем же значением: опечатка в одной цифре
     не должна стоить оператору всего номера заново. */
  function summary(state) {
    return h('header', { class: `s-identify__result s-identify__result--${state}` },
      h('h1', { class: 'page-title s-identify__result-title' }, t(`identify.${state}`)),
      h('div', { class: 's-identify__query' },
        h('span', { class: 's-identify__result-sub' }, query),
        h('button', {
          class: 'btn btn--ghost btn--s s-identify__change', type: 'button',
          onClick: () => drawFind(by),
        }, t('identify.change'))));
  }

  /* ============================================================
     Ступень 2а · профиль есть → способ входа
     ============================================================ */
  function drawFound(r) {
    resultLayout('found');
    found = r;
    methods = h('div', { class: 's-identify__methods' });
    mount(card, methods);
    drawMethods('qr');
    seg?.querySelector('[aria-selected="true"]')?.focus();
  }

  function drawMethods(id) {
    if (!seg || !methods.contains(seg)) {
      seg = h('div', { class: 'seg s-identify__types', role: 'tablist', 'aria-label': t('identify.method') },
        ...METHODS.map((m, i) => h('button', {
          class: 'seg__item', role: 'tab', type: 'button', id: `identify-tab-${m.id}`,
          'aria-selected': 'false', 'aria-controls': 'identify-panel',
          'aria-keyshortcuts': String(i + 1),
          onClick: () => select(m.id),
        }, t(m.key))));
      banner = h('div', { class: 's-identify__banner' });
      body = h('div', { class: 's-identify__body', role: 'tabpanel', id: 'identify-panel', tabindex: '-1' });

      mount(methods,
        seg, banner, body,
        // Сверка лица — только если в профиле есть лицо: предлагать способ,
        // который заведомо не сработает, хуже, чем не предлагать (§6).
        found.face
          ? h('div', { class: 's-identify__alt' },
              h('span', { id: 'identify-no-phone' }, t('identify.noPhone')),
              h('button', {
                class: 'btn btn--ghost btn--s', type: 'button',
                'aria-describedby': 'identify-no-phone', onClick: drawFace,
              }, t('identify.checkFace')))
          : null,
        demo = h('div', { class: 's-identify__demo' }));

      /* role="tab" обещает скринридеру стрелки, Home и End — обещание
         выполняет общий хелпер (§6: свой контрол — с полной клавиатурной
         моделью). Цифры 1/2/3 остаются невидимыми: на вкладке цифра читалась
         бы как шаг мастера. */
      tabs = makeTablist(seg, {
        onSelect: btn => select(METHODS[[...seg.children].indexOf(btn)].id),
      });
    }
    select(id);
  }

  function select(id) {
    halt();
    method = id;
    lastMethod = id;
    banner.replaceChildren();

    [...seg.children].forEach((btn, i) =>
      btn.setAttribute('aria-selected', String(METHODS[i].id === id)));
    body.setAttribute('aria-labelledby', `identify-tab-${id}`);
    tabs.sync();
    // Выбрали цифрой, пока фокус стоял на вкладках, — фокус идёт за выбором,
    // иначе кольцо фокуса осталось бы на вкладке, которая уже не выбрана.
    if (seg.contains(document.activeElement)) seg.querySelector('[aria-selected="true"]')?.focus();

    stop = { qr: mountQr, push: mountPush, otp: mountOtp }[id]() || (() => {});
  }

  /* Все три способа — одна композиция на одной оси: рисунок, что происходит,
     одна строка для разговора с гражданином и действие. Высота у них общая
     (app.css), поэтому карточка не прыгает при смене вкладки. */
  function pane({ art, title, lead }, ...content) {
    mount(demo, demoRow(t(`identify.demo.${method}`), () => answer()));
    mount(body, art,
      h('div', { class: 's-identify__ask' },
        h('h2', { class: 's-identify__ask-title' }, title),
        h('p', { class: 's-identify__lead' }, lead)),
      ...content);
  }

  /* ---------- QR-код (§6/S2) ----------
     Код появляется сразу, без кнопки: QR — это уже ожидание, и слова для
     гражданина нужны тут же. Код живёт две минуты и обновляется сам: «код
     истёк, нажмите обновить» заставляло оператора следить за таймером,
     пока гражданин ищет приложение. */
  function mountQr() {
    let alive = true;
    let stopTtl = () => {};
    answer = () => sim.identified();

    const code = h('div', { class: 'qr__code' });
    const caption = h('span', { class: 'qr__caption' }, t('common.loading'));

    pane({ art: code, title: t('identify.qrTitle'), lead: t('identify.qrLead') }, caption);

    issue();
    (async () => { const res = await identify.wait('qr'); if (alive) done(res); })();

    async function issue() {
      stopTtl();
      code.classList.add('is-loading');
      try {
        const r = await identify.qr();
        if (!alive) return;
        mount(code, qrSvg(r.challenge, { label: t('identify.qrAlt') }));
        stopTtl = countdown(r.ttlMs,
          left => { caption.textContent = t('identify.qrTtl', { t: mmss(left) }); },
          () => { if (alive) issue(); });
      } catch (e) {
        if (alive) fail(e);
      } finally {
        if (alive) code.classList.remove('is-loading');
      }
    }

    return () => { alive = false; stopTtl(); };
  }

  /* ---------- уведомление в IMZO (§6/S2) ----------
     Номер вводить не нужно: уведомление уходит на устройство, привязанное к
     найденному профилю. Отправили — ждём, пока гражданин подтвердит у себя. */
  function mountPush() {
    let alive = true;
    let stopResend = () => {};

    const send = h('button', { class: 'btn btn--primary btn--l', type: 'button', onClick: go },
      t('identify.pushSend'));
    // Ответить можно и до отправки: сначала уйдёт уведомление, потом ответ.
    answer = async () => { await go(); if (alive) sim.identified(); };

    pane({ art: scene('account-notifications'), title: t('identify.pushTitle'), lead: t('identify.pushLead') }, send);

    async function go() {
      banner.replaceChildren();
      setLoading(send, true);
      try {
        const r = await identify.push();
        if (!alive) return;
        waiting(r);
      } catch (e) {
        if (alive) fail(e);
      } finally { if (alive) setLoading(send, false); }
    }

    function waiting(r) {
      const resend = h('button', { class: 'btn btn--ghost btn--s', type: 'button' });
      const arm = ms => {
        stopResend();
        stopResend = resendCooldown(resend, ms, 'identify.pushResend', 'identify.pushResendIn');
      };
      resend.addEventListener('click', async () => {
        banner.replaceChildren();
        try {
          const again = await identify.push();
          if (alive) arm(again.resendAfterMs);
        } catch (e) { if (alive) fail(e); }
      });
      arm(r.resendAfterMs);

      const bell = scene('account-notifications');
      bell.classList.add('is-waiting');
      pane({ art: bell, title: t('identify.pushWaiting'), lead: t('identify.pushConfirm') }, resend);
      live.textContent = t('identify.pushWaiting');
      body.focus();          // нажатой кнопки больше нет — фокус остаётся в панели

      answer = () => sim.identified();
      (async () => { const res = await identify.wait('push'); if (alive) done(res); })();
    }

    return () => { alive = false; stopResend(); };
  }

  /* ---------- код по SMS (§6/S2) ----------
     Код уходит на номер профиля — даже если искали по паспорту. Маска номера
     стоит до отправки: «код придёт на •••• 45 67» — это вопрос гражданину
     «этот телефон у вас с собой?», и задать его нужно до, а не после. */
  function mountOtp() {
    let alive = true;
    let stopResend = () => {};

    const send = h('button', { class: 'btn btn--primary btn--l', type: 'button', onClick: go },
      t('identify.smsSend'));
    answer = async () => { if (await go()) answer(); };      // код уйдёт и сразу впишется

    pane({
      art: scene('account-messages'), title: t('identify.smsTitle'), lead: t('identify.otpLead', { to: found.sentTo }),
    }, send);

    async function go() {
      banner.replaceChildren();
      setLoading(send, true);
      try {
        const r = await identify.sms();
        if (!alive) return;
        askCode(r);
        return true;
      } catch (e) {
        if (alive) fail(e);
      } finally { if (alive) setLoading(send, false); }
    }

    function askCode(r) {
      const cells = otpInput(code => confirm(code));
      const confirmBtn = h('button', {
        class: 'btn btn--primary btn--l', type: 'button',
        onClick: () => confirm(cells.value()),
      }, t('identify.otpConfirm'));
      const err = h('span', { class: 'field__error', role: 'alert', hidden: true });

      const resend = h('button', { class: 'btn btn--ghost btn--s', type: 'button' });
      const arm = () => {
        stopResend();
        stopResend = resendCooldown(resend, 60_000, 'identify.smsResend', 'identify.smsResendIn');
      };
      resend.addEventListener('click', async () => {
        try { await identify.sms(); if (alive) { arm(); cells.clear(); } } catch (e) { if (alive) fail(e); }
      });
      arm();
      answer = () => cells.set(DEMO_CODE);

      pane({ title: t('enroll.codeTitle'), lead: t('identify.otpSentTo', { to: r.sentTo }) },
        h('div', { class: 's-identify__code' }, cells.el, err, confirmBtn, resend));
      cells.focus();

      async function confirm(code) {
        errorLine(err);
        cells.error(false);
        setLoading(confirmBtn, true);
        try {
          done(await identify.smsConfirm(code));
        } catch (e2) {
          if (!alive) return;
          cells.error(true);
          errorLine(err, errText(e2));
          cells.clear();
        } finally { if (alive) setLoading(confirmBtn, false); }
      }
    }

    return () => { alive = false; stopResend(); };
  }

  /* ---------- нет телефона с собой → сверка лица (§6/S2) ----------
     Запасной путь: лицо сверяется 1:1 с профилем, который нашёл поиск. Лицо
     у профиля есть, потому что регистрация в ЦОН снимает его третьим шагом
     (§6/S2b), — схема приёма замыкается: что собрали при регистрации, тем и
     входят без телефона. Та же сверка, что и там (face-scan.js, §3 live-scan). */
  function drawFace() {
    halt();
    method = 'face';
    let alive = true;

    let leave = 0, unlocked = () => {};

    const ring = faceScan();
    const caption = h('span', { class: 'facescan__caption' }, t('common.loading'));
    const tile = h('div', { class: 'facescan facescan--embed' }, ring.el, caption);
    banner = h('div', { class: 's-identify__banner' });

    mount(methods,
      banner,
      h('div', { class: 's-identify__body' }, tile));
    // «Другие способы» — выход из шага, как «Вернуться к паспорту» при
    // регистрации: в той же тихой строке под карточкой.
    mount(links, h('button', {
      class: 'btn btn--ghost', type: 'button', onClick: () => { mount(links, cancel); drawMethods(lastMethod); },
    }, icon('chev-l', { size: 20 }), t('identify.otherMethods')), cancel);
    seg = null;

    (async () => {
      try {
        await identify.face();
        if (!alive) return;
        tile.classList.add('facescan--scanning');
        ring.set('scanning');
        caption.textContent = t('identify.faceScan');
        const res = await identify.wait('face');
        if (!alive || !res) return;
        tile.classList.replace('facescan--scanning', 'facescan--success');
        ring.set('success');
        caption.textContent = t('identify.faceMatched');
        // Галочка дорисуется, и только потом экран уйдёт. Под замком не
        // уходит: сверка дождётся, пока оператор вернётся.
        leave = setTimeout(() => {
          if (getState().app !== ST.LOCKED) return done(res);
          unlocked = subscribe((_, event) => { if (event === 'UNLOCK') leave = setTimeout(() => done(res)); });
        }, 1300);
      } catch (e) {
        if (!alive) return;
        tile.classList.remove('facescan--scanning');
        tile.classList.add('facescan--error');
        ring.set('error');
        // Несовпадение говорит сама голова и слова под ней, как при регистрации.
        // Сообщение нужно только сбою связи: его на рисунке не видно.
        caption.textContent = t('identify.faceGuide');
        tile.append(h('button', { class: 'btn btn--primary btn--l', type: 'button', onClick: drawFace }, t('enroll.faceRetry')));
        caption.before(h('h2', { class: 'h2--card' }, t(e.code === 'FACE_NO_MATCH' ? 'identify.faceNoMatch' : 'enroll.faceInterrupted')));
        if (e.code !== 'FACE_NO_MATCH') fail(e);
        tile.lastChild.focus();
      }
    })();

    stop = () => { alive = false; clearTimeout(leave); unlocked(); };
  }

  /* ============================================================
     Ступень 2б · профиля нет → регистрация (§6/S2b)
     ============================================================ */
  function drawMissing(r) {
    resultLayout('missing');
    found = null;

    if (r.kind === 'inn') {
      const passport = h('button', { class: 'btn btn--primary btn--l', type: 'button', onClick: () => drawFind('passport') }, t('identify.searchPassport'));
      mount(card,
        h('p', { class: 's-identify__lead' }, t('desk.checkId')),
        passport);
      passport.focus();
      return;
    }

    // Паспорт из поиска в регистрацию не переезжает: его серию даст скан, а
    // не набранная руками строка.
    const start = h('button', {
      class: 'btn btn--primary btn--l', type: 'button',
      onClick: () => dispatch('NOT_REGISTERED'),
    }, t('identify.enrollStart'));

    mount(card,
      h('div', { class: 's-identify__intro' },
        h('h2', { class: 'h2--card' }, t('enroll.title')),
        h('p', { class: 's-identify__lead' }, t('identify.enrollLead'))),
      h('ol', { class: 's-identify__plan' },
        ...REGISTRATION.map(k => h('li', {},
          h('span', { class: 's-identify__plan-title' }, t(`enroll.step.${k}`)),
          h('span', { class: 's-identify__plan-hint' }, t(`identify.plan.${k}`))))),
      start,
      demoFoundRow());
    start.focus();
  }

  /* Демо: в реестре прототипа один гражданин, и любой другой ввод ведёт
     сюда. Эта строка переводит приём на ветку «профиль найден» с тем же
     набранным значением — показать вход зарегистрированного можно, не зная
     демо-номера. Подписана «Демо», чтобы не читаться рабочим действием. */
  function demoFoundRow() {
    const note = h('div', { class: 's-identify__banner' });
    const row = demoRow(t('identify.demoFound'), async e => {
      const btn = e.currentTarget;
      setLoading(btn, true);
      note.replaceChildren();
      try {
        const r = await identify.assumeFound(by);
        if (!dead) drawFound(r);
      } catch (err) {
        if (!dead) { setLoading(btn, false); mount(note, errorBanner(err)); }
      }
    });
    return h('div', { class: 's-identify__demo' }, note, row);
  }

  /* ============================================================
     Общее
     ============================================================ */
  function halt() {
    stop();
    stop = () => {};
    identify.abort();          // прошлый способ больше никого не ждёт
  }

  // Гостевой вход — тихая ссылка рядом с отменой, не вторая панель (§10.6):
  // на поиске и на «профиля нет» она стоит на одном и том же месте.
  function guestRow() {
    return h('div', { class: 'guest-identify' },
      h('button', { class: 'btn btn--ghost btn--s', type: 'button', onClick: () => dispatch('GUEST') },
        t('identify.guestCta')));
  }

  function done(res) {
    if (!res || dead) return;
    dispatch('VERIFY', { method, maskedName: res.maskedName });
  }

  /* Часть ошибок — не тупик, а развилка: «уведомление не дошло» оставляет
     человека у окна, и его можно впустить кодом из SMS; «лицо не совпало»
     чаще всего лечится повтором (блик, отвёл взгляд). */
  function fail(e) {
    if (dead) return;
    const actions = {
      PUSH_UNDELIVERED: [['identify.tryOtp', () => drawMethods('otp')]],
    }[e.code] || [];

    mount(banner, errorBanner(e,
      ...actions.map(([key, fn]) =>
        h('button', { class: 'btn btn--ghost btn--s', type: 'button', onClick: fn }, t(key)))));
  }
}

const errorBanner = (e, ...actions) => note(errTone(e), errText(e), ...actions);

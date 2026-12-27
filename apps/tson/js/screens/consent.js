/* ============================================================
   S3 · Ожидание согласия · #/consent  (§6/S3)

   Оператор видит статус и объём запрошенного — и ничего больше.

   Приёмка §6/S3: «до события GRANTED в памяти нет объекта citizen». Это
   держится не аккуратностью экрана, а конструкцией: citizen приезжает в
   payload GRANTED (store.js), а сюда «сервер» отдаёт только маску имени.
   Список скоупов ниже — это то, что БУДЕТ доступно, а не данные.

   Церемония успеха (§6/S3: кольцо → галочка 400ms, тост, переход через 600ms)
   играется ДО dispatch('GRANTED'): после него app становится SESSION, роутер
   уводит на S4, и играть было бы уже негде и некому.
   ============================================================ */
import { h, mount, icon, ring, demoRow, mmss, errTone, toneIcon } from '../ui.js';
import { t, errText, serviceTitle } from '../i18n.js';
import { dispatch, getState, subscribe } from '../store.js';
import { consent, sim } from '../mock/api.js';
import { countdown } from '../clock.js';
import { SCOPE_ICON } from '../scope.js';
import { SCOPES, SERVICE } from '../mock/data.js';

/* Пороги кольца для 120-секундного согласия. У сессии пороги заданы в §3.2
   (5:00 / 1:00) — здесь их нет, поэтому берём тот же смысл в масштабе:
   янтарь, когда «уже пора бы», красный, когда «сейчас истечёт». */
const WARN_MS = 30_000;
const DANGER_MS = 10_000;

export function renderConsent(host) {
  let dead = false;
  let stopTimer = () => {};
  let lastStatus = null;
  let attempt = 0;

  const card = h('div', { class: 'panel s-consent__card' });

  // Тихий выход из итога стоит под карточкой, как на выборе услуги.
  const under = h('button', {
    class: 'btn btn--ghost s-service__cancel', type: 'button', hidden: true, onClick: () => dispatch('CANCEL'),
  }, t('common.cancelVisit'));

  mount(host, h('div', { class: 'canvas s-gate s-consent' }, card, under));

  const unsub = subscribe((_, event) => {
    // Статус мог сменить кто угодно: демо-панель (§11.5) дёргает те же
    // события машины, что и этот экран. Перерисовываемся по состоянию, а не
    // по своему представлению о нём.
    //
    // RETRY из waiting — особый случай (Д-06): статус остаётся waiting
    // (waiting→waiting по §2.2), значит по смене статуса перерисовки бы не
    // случилось, новый consent.request() не ушёл бы, а старое кольцо всё
    // тикало бы к таймауту. Поэтому на RETRY перерисовываемся по событию:
    // draw() пере-выпускает запрос и регистрирует новое ожидание.
    if (event === 'LOCK') {
      attempt++;
      stopTimer();
      consent.abort();
      card.classList.remove('is-granted');
      return;
    }
    const st = getState().consent?.status;
    if (event === 'UNLOCK' && st) return draw();
    if (event === 'RETRY') return draw();
    if (st && st !== lastStatus) draw();
  });

  draw();

  return () => {
    dead = true;
    stopTimer();
    consent.abort();
    unsub();
  };

  /* ---------- рендер по статусу ---------- */
  function draw() {
    attempt++;
    stopTimer();
    const st = getState();
    const status = st.consent?.status || 'waiting';
    lastStatus = status;
    under.hidden = true;

    if (status === 'waiting') return drawWaiting(st);
    if (status === 'denied') return drawDenied(st);
    if (status === 'timeout') return drawTimeout(st);
  }

  /* ---------- ожидание ---------- */
  function drawWaiting(st) {
    const r = ring({ label: mmss(120_000), frac: 1 });
    const row = demoRow(t('desk.grant'), () => sim.consentGranted(), { disabled: true });
    row.classList.add('s-consent__demo');
    const live = h('p', { class: 'sr-only', 'aria-live': 'polite' });

    const via = t(`consent.via.${st.identify?.method || 'qr'}`);
    const who = [st.identify?.maskedName, via].filter(Boolean).join(' · ');
    mount(card,
      h('header', { class: 's-consent__head' }, r,
        h('div', { class: 's-consent__ask' },
          h('h1', { class: 's-consent__title' }, t('consent.waiting')),
          h('p', { class: 's-consent__instruction' }, t('consent.instruction')))),
      requestCard(st.consent?.scopes || [], SERVICE[st.identify?.service], who),
      live,
      h('div', { class: 's-consent__foot' },
        h('button', { class: 'btn btn--secondary', type: 'button', onClick: retry }, t('consent.resend')),
        h('button', { class: 'btn btn--ghost', type: 'button', onClick: () => dispatch('CANCEL') }, t('common.cancelVisit'))),
      row);

    request(r, live, row.querySelector('button'));
  }

  async function request(r, live, demo) {
    const requestId = attempt;
    try {
      const req = await consent.request(getState().consent?.scopes);
      if (dead || requestId !== attempt) return;

      let announced = 0;
      stopTimer = countdown(req.ttlMs,
        (left, frac) => {
          const tone = left <= DANGER_MS ? 'danger' : left <= WARN_MS ? 'warn' : '';
          r.update(frac, mmss(left), tone);

          // §6/S3 — «aria-live polite каждые 30с». Кольцо тикает каждые 250ms;
          // озвучивать это скринридеру значило бы сделать экран неслышимым.
          const bucket = Math.floor((req.ttlMs - left) / 30_000);
          if (bucket > announced) {
            announced = bucket;
            live.textContent = t('consent.stillWaiting', { t: mmss(left) });
          }
        },
        () => { if (!dead) dispatch('TIMEOUT'); });

      demo.disabled = false;
      const res = await consent.wait();
      if (!res || dead || requestId !== attempt) return;

      stopTimer();
      if (res.status === 'granted') return celebrate();
      dispatch(res.status === 'denied' ? 'DENIED' : 'TIMEOUT');
    } catch (e) {
      if (dead || requestId !== attempt) return;
      mount(card,
        h('div', { class: `hero-mark hero-mark--${errTone(e)}` }, icon(toneIcon(errTone(e)))),
        h('h1', { class: 'h2--card s-consent__title' }, t('consent.failed')),
        h('p', { class: 's-consent__instruction' }, errText(e)),
        h('div', { class: 'row center g-3 s-consent__foot' },
          h('button', { class: 'btn btn--primary', onClick: retry }, t('common.retry'))));
      under.hidden = false;
    }
  }

  /* ---------- согласие получено (§6/S3, §8) ---------- */
  function celebrate() {
    card.classList.add('is-granted');
    mount(card,
      h('div', { class: 'hero-mark hero-mark--draw' }, icon('check')),
      h('h1', { class: 'h2--card s-consent__title' }, t('consent.granted')),
      h('p', { class: 's-consent__instruction' }, t(getState().identify.service ? 'desk.openForm' : 'consent.grantedHint')));

    const id = setTimeout(() => {
      if (dead) return;
      const { consent: request, identify } = getState();
      dispatch('GRANTED', consent.approve(request.scopes, identify.service));
    }, 600);
    stopTimer = () => clearTimeout(id);
  }

  /* ---------- отказ (§6/S3 состояния) ----------
     Набор кнопок тот же, что и в таймауте, и это разрешение противоречия
     §6/S3 против §7 (Д-17): §6 давал в отказе только «повтор / завершить»,
     §7 требовал ещё «сменить метод». Приводим к §7 — и к тому, что уже
     написано в самой машине (store.js: «DENIED и TIMEOUT … оставляют
     оператора на S3 с выбором Попробовать снова / Сменить метод /
     Завершить»). Причина отказа оператору неизвестна: гражданин мог не
     разобраться с QR, и предложить другой метод — самое полезное, что можно
     сделать, не заставляя начинать приём заново. */
  function drawDenied(st) {
    mount(card,
      h('div', { class: 'hero-mark hero-mark--error' }, icon('x')),
      h('h1', { class: 'h2--card s-consent__title' }, t('consent.denied')),
      h('p', { class: 's-consent__instruction' }, t('consent.deniedHint')),
      h('div', { class: 'row center g-3 s-consent__foot' },
        h('button', {
          class: 'btn btn--secondary',
          onClick: () => { const ticket = st.ticket; dispatch('CANCEL'); dispatch('START', { ticket }); },
        }, t('consent.changeMethod')),
        h('button', { class: 'btn btn--primary', onClick: retry }, t('common.retry'))));
    under.hidden = false;
  }

  /* ---------- таймаут (§6/S3 состояния) ---------- */
  function drawTimeout(st) {
    mount(card,
      h('div', { class: 'hero-mark hero-mark--warn' }, icon('clock')),
      h('h1', { class: 'h2--card s-consent__title' }, t('consent.timeout')),
      h('p', { class: 's-consent__instruction' }, t('consent.timeoutHint')),
      h('div', { class: 'row center g-3 s-consent__foot' },
        // «Сменить метод» = вернуться на S2. Из CONSENT_WAIT в IDENTIFY машина
        // §2.2 не ходит, поэтому это CANCEL + START — два легальных перехода,
        // а не один самодельный.
        h('button', {
          class: 'btn btn--secondary',
          onClick: () => { const ticket = st.ticket; dispatch('CANCEL'); dispatch('START', { ticket }); },
        }, t('consent.changeMethod')),
        h('button', { class: 'btn btn--primary', onClick: retry }, t('consent.resend'))));
    under.hidden = false;
  }

  function retry() {
    consent.abort();
    dispatch('RETRY');
  }
}

/* Сам запрос одной карточкой: для какой услуги и о ком, что откроется и на
   каких условиях. Это не данные, а список того, что БУДЕТ доступно. */
function requestCard(ids, service, who) {
  return h('section', { class: 's-consent__scopes' },
    h('div', { class: 's-consent__subject' },
      service ? h('h2', { class: 'h3' }, serviceTitle(service)) : null,
      h('p', { class: 's-consent__who' }, who)),
    h('div', { class: 's-consent__access' },
      h('p', { class: 's-consent__label' }, t('consent.willBeAvailable')),
      h('ul', {}, ...ids.map(id => h('li', {},
        icon(SCOPE_ICON[id] || 'doc', { size: 20 }),
        h('span', {}, SCOPES[id] ? t(`consent.scope.${id}`) : id))))),
    h('p', { class: 's-consent__note' }, icon('lock', { size: 16 }), t('consent.privacy')));
}

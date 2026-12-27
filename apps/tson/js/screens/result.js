/* ============================================================
   S8 · Результат и выдача · #/session/result  (§6/S8)

   Приёмка §6/S8: «после завершения приёма кнопка "назад" и история не
   воспроизводят ни PDF, ни номер, ни ФИО». Держится тем же, чем и всё
   остальное: номер и PDF живут в session, который стирает wipe(), а
   blob-URL самого PDF зарегистрирован в trackBlobUrl() — иначе файл
   пережил бы приём в памяти вкладки, сколько бы раз мы ни чистили DOM.
   ============================================================ */
import { h, mount, icon, copyButton, toast, demoRow, errTone, toneIcon } from '../ui.js';
import { t, errText, serviceTitle } from '../i18n.js';
import { getState, patchSession, dispatch, trackBlobUrl, STEP } from '../store.js';
import { qrSvg } from '/design-system/js/qr.js';
import { result, citizen, application } from '../mock/api.js';
import { setLoading } from '../fields.js';
import { fmtTime, fmtDate, fmtFee, fmtTerm } from '../format.js';
import { endVisit } from '../session.js';
import { SERVICE } from '../mock/data.js';

export function renderResult(host) {
  let dead = false;

  const st = getState();
  let app = st.session?.application;
  const svc = SERVICE[st.session?.service];

  if (!app || !svc) { dispatch('GOTO', { step: STEP.CATALOG }); return () => {}; }

  const bodyEl = h('div', { class: 's-result__body', 'aria-live': 'polite' });
  const title = h('h1', { class: 'page-title s-result__title' });
  const finish = h('button', { title: 'F9', 'aria-keyshortcuts': 'F9', onClick: () => endVisit() }, t('session.end'));

  mount(host,
    h('div', { class: 'canvas s-result' },
      title,

      h('div', { class: 'row center g-2 s-result__no' },
        h('span', { class: 'tnum' }, `№ ${app.no}`),
        h('span', { class: 'ink-faint' }, '·'),
        h('span', { class: 'tnum ink-2' }, `${fmtDate(app.at)} ${fmtTime(app.at)}`),
        copyButton(app.no, { cls: 'btn btn--ghost btn--icon btn--s', size: 20 })),

      bodyEl,

      h('div', { class: 's-result__foot' },
        h('button', { class: 'btn btn--secondary', onClick: again }, t('result.again')),
        h('span', { class: 'spacer' }),
        finish)));

  draw();

  function draw() {
    title.textContent = t(app.issued ? 'visit.result.issued' : svc.instant ? 'result.accepted' : 'desk.' + app.status);
    finish.className = 'btn btn--' + (!app.issued && app.status === 'ready' ? 'secondary' : 'primary');
    if (app.status === 'ready') instant();
    else if (app.status === 'payment') payment();
    else deferred();
  }

  function simulation() {
    const paying = app.status === 'payment';
    return demoRow(t(paying ? 'desk.payDemo' : 'desk.readyDemo'), () => {
      app = application.advance(app.no);
      patchSession({ application: app });
      draw();
    }, paying ? { note: t('desk.paymentDemoNote') } : {});
  }

  function payment() {
    const send = h('button', { class: 'btn btn--secondary', onClick: async () => {
      setLoading(send, true);
      try {
        await result.sendToApp();
        if (!dead) mount(send, icon('check', { size: 16 }), t('desk.sent'));
      } catch (e) {
        if (!dead) toast(errText(e), 'error');
      } finally { if (!dead) setLoading(send, false); }
    } }, t('desk.link'));
    mount(bodyEl, h('section', { class: 'panel s-result__payment' },
      h('div', { class: 'qr__code' }, qrSvg(app.no, { label: t('desk.qr') })),
      h('div', { class: 's-result__payment-details' },
        h('header', {},
          h('h2', { class: 's-result__payment-service' }, serviceTitle(svc)),
          h('strong', { class: 'tnum' }, fmtFee(svc))),
        h('p', { class: 'small ink-2' }, t('desk.payHint')),
        send),
      simulation()));
  }

  return () => { dead = true; };

  /* ---------- мгновенная услуга: готовый PDF (§6/S8) ---------- */
  async function instant() {
    mount(bodyEl, h('div', { class: 'panel stack g-4' },
      h('div', { class: 'skel skel--title' }),
      h('div', { class: 'skel s-result__skel' })));

    try {
      const pdf = await result.pdf({ no: app.no, serviceId: svc.id });
      if (dead) { URL.revokeObjectURL(pdf.url); return; }
      trackBlobUrl(pdf.url);        // §6/S7 приёмка — revoke на завершении

      // Данные листа — через шлюз скоупов и только те, что нужны ЭТОЙ услуге
      // (Д-03). Раньше превью читало st.session.citizen напрямую и печатало
      // блок «Состав семьи» для любой мгновенной услуги: пенсионная справка
      // выносила на лист состав семьи, которого её скоуп не запрашивал.
      const sheet = await sheetData();
      if (dead) return;

      const handover = h('button', { class: 'btn btn--primary', onClick: delivered }, t('desk.handover'));
      const print = h('button', { class: svc.instant ? 'btn btn--primary' : 'btn btn--secondary', onClick: doPrint },
        t('result.print'));

      const send = h('button', { class: 'btn btn--secondary', onClick: doSend },
        t('result.toApp'));

      mount(bodyEl, h('div', { class: 'panel stack g-4' },
        h('h2', { class: 'h3' }, serviceTitle(svc)),
        !svc.instant && !app.issued ? h('p', { class: 'small ink-2 s-result__instruction' }, t('desk.verifyIssue')) : null,
        h('div', { class: 's-result__grid' },
          preview(pdf.url, sheet),
          h('div', { class: 'stack g-2 s-result__actions' },
            !svc.instant && !app.issued ? handover : null, print, send,
            h('a', {
              class: 'btn btn--ghost', href: pdf.url, download: `${app.no}.pdf`,
            }, t('result.download'))))));

      function delivered() {
        if (svc.instant || dead) return;
        application.issue(app.no);
        title.textContent = t('visit.result.issued');
        finish.className = 'btn btn--primary';
        handover.hidden = true;
        bodyEl.querySelector('.s-result__instruction')?.remove();
        app = { ...app, issued: true };
        patchSession({ application: app });
      }

      async function doPrint() {
        setLoading(print, true);
        try {
          await result.print();
          if (!dead) toast(t('result.printed'), 'success');
        } catch (e) {
          if (dead) return;
          // §7 — «Принтер не печатает: тост-ошибка, повтор, fallback Скачать».
          toast(errText(e), 'error', t('result.printFallback'));
        } finally { if (!dead) setLoading(print, false); }
      }

      async function doSend() {
        setLoading(send, true);
        try {
          await result.sendToApp();
          if (dead) return;
          delivered();
          mount(send, icon('check', { size: 20 }), t('result.delivered'));
          send.classList.add('is-done');
        } catch (e) {
          if (!dead) toast(errText(e), 'error');
        } finally { if (!dead) setLoading(send, false); }
      }
    } catch (e) {
      if (dead) return;
      failed(e, instant);
    }
  }

  /* ---------- превью первой страницы (§6/S8) ----------
     Раньше здесь стоял <iframe> с настоящим PDF. Отказались: в iframe
     открывается встроенная смотрелка браузера — со своим тёмным фоном,
     своей панелью и своими правилами, и застилить её нельзя. Оператор видел
     чёрный прямоугольник вместо документа.

     Поэтому превью — то, чем оно и названо в §6/S8: отрисованная первая
     страница. Данные в ней настоящие, из этой сессии. Настоящий файл никуда
     не делся — он под «Скачать PDF» и уходит в печать; в проде превью
     присылает бэкенд картинкой (или рисует pdf.js), и этот же слот займёт
     оно. Клик по миниатюре открывает сам файл.

     Подписи листа берутся из словаря интерфейса. Нюанс на будущее: язык
     САМОГО документа выбирает гражданин в форме (поле «Язык справки»), и
     он не обязан совпадать с языком АРМ — печатать справку на языке
     оператора нельзя. В прототипе документ рисуем на языке интерфейса;
     настоящий PDF придёт с бэкенда уже на values.lang. */
  /* Что услуга вправе напечатать на листе — по её собственным скоупам, через
     citizen.get() (тот же 403-шлюз, что и у S5). Скоуп, которого у услуги нет,
     сюда физически не попадает: мы за ним не ходим, а если бы пошли — сервер
     не отдал бы. Ошибку глушим: непечатаемый блок лучше пустого экрана S8. */
  async function sheetData() {
    const need = svc.scopes || [];
    const out = {};

    for (const scope of ['profile', 'family']) {
      if (!need.includes(scope)) continue;
      try {
        out[scope] = await citizen.get(scope);
      } catch (e) {
        console.warn(`result: скоуп "${scope}" не загрузился (${e.code}) — блок не печатаем`);
      }
      if (dead) return out;
    }
    return out;
  }

  function preview(url, sheet) {
    const c = sheet.profile || {};
    const family = sheet.family?.items || [];

    return h('button', {
      class: 'doc-thumb',
      title: t('result.openPdf'), 'aria-label': `${t('result.preview')}: ${t('result.openPdf')}`,
      onClick: () => window.open(url, '_blank', 'noopener'),
    },
      h('div', { class: 'doc-page' },
        h('div', { class: 'doc-page__head' },
          icon('logo', { size: 20 }),
          h('span', {}, t('doc.org')),
          h('span', { class: 'spacer' }),
          h('span', { class: 'tnum' }, app.no)),
        h('h3', { class: 'doc-page__title' }, serviceTitle(svc)),
        h('div', { class: 'doc-page__rows' },
          // Профиль есть у всех 12 услуг, но офлайн (§7) может оставить срез
          // пустым — лист печатаем без значения, а не падаем на .replace.
          c.full ? docRow(t('doc.issuedTo'), c.full) : null,
          c.inn ? docRow(t('doc.inn'), String(c.inn).replace(/(\d{3})(?=\d)/g, '$1 ')) : null,
          docRow(t('doc.date'), `${fmtDate(app.at)} ${fmtTime(app.at)}`)),
        family.length
          ? h('div', { class: 'doc-page__rows' },
              h('span', { class: 'doc-page__key' }, t('doc.family')),
              ...family.map(f => docRow(f.rel, `${f.full}, ${f.birth}`)))
          : null,
        h('div', { class: 'doc-page__sign' },
          icon('sign', { size: 16 }),
          h('span', {}, t('doc.signed')))));
  }

  function docRow(k, v) {
    return h('div', { class: 'doc-page__row' },
      h('span', { class: 'doc-page__key' }, k),
      h('span', { class: 'doc-page__val' }, v));
  }

  /* ---------- отложенная услуга: таймлайн (§6/S8) ---------- */
  function node(done, text) {
    return h('span', { class: `timeline__node${done ? ' timeline__node--done' : ''}` },
      h('span', { class: 'dot' }), text);
  }

  function deferred() {
    mount(bodyEl, h('div', { class: 'panel stack g-4' },
      h('h2', { class: 'h3' }, serviceTitle(svc)),
      h('div', { class: 'timeline' },
        node(true, t('result.stAccepted', { t: fmtTime(app.at) })),
        h('span', { class: 'timeline__line' }),
        svc.fee ? [node(true, t('desk.paid', { fee: fmtFee(svc) })), h('span', { class: 'timeline__line' })] : null,
        node(false, t('catalog.term') + ' · ' + fmtTerm(svc))),
      h('p', { class: 'small ink-2' }, t('result.notify')),
      simulation()));
  }

  /* §6/S8 — «ошибка… red hero + Повторить, данные не теряются». */
  function failed(e, retry) {
    mount(bodyEl, h('div', { class: 'panel stack g-4 center-text' },
      h('div', { class: 'row center' }, h('div', { class: `hero-mark hero-mark--${errTone(e)}` }, icon(toneIcon(errTone(e))))),
      h('h2', { class: 'h3' }, t('result.failed')),
      h('p', { class: 'small' }, errText(e)),
      h('div', { class: 'row center' },
        h('button', { class: 'btn btn--primary', onClick: retry }, t('common.retry')))));
  }

  function again() {
    if (!st.session.guest) return dispatch('CHANGE_SERVICE');
    patchSession({ service: null, draft: null, docs: {}, application: null });
    dispatch('GOTO', { step: STEP.CATALOG });
  }
}

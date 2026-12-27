/* ============================================================
   S7 · Приём документов · #/session/docs  (§6/S7)

   Приёмка §6/S7: «нельзя отправить без обязательных документов; blob-URL
   превью отзываются при завершении сессии».

   Второе — про сканы, загруженные файлом: URL.createObjectURL держит файл в
   памяти вкладки, пока URL не отозвали, и «завершил приём» без revoke
   означало бы паспорт гражданина, переживший свою сессию. Поэтому каждый
   такой URL уходит в trackBlobUrl() — реестр в store.js, который чистит
   wipe(). Мок-сканы приходят data-url'ами и revoke не требуют, но правило
   одно: URL, созданный из данных гражданина, регистрируется всегда.
   ============================================================ */
import { h, mount, icon, scene, toast, modal, confirmDanger, note, errTone } from '../ui.js';
import { t, plural, errText, serviceTitle } from '../i18n.js';
import { getState, patchSession, dispatch, trackBlobUrl, STEP } from '../store.js';
import { docs as api, application, sim } from '../mock/api.js';
import { setLoading } from '../fields.js';
import { scanner } from '../scanner.js';
import { kindOf, SHAPE } from '../document-art.js';
import { SERVICE, FORM_STUB } from '../mock/data.js';
import { isExpired, fmtTerm, fmtFee } from '../format.js';

export function renderDocs(host) {
  let dead = false;
  let activeDoc = null;
  let activePage = 0;
  let sending = false;
  let scanning = false;

  const st = getState();
  const svc = SERVICE[st.session?.service];
  if (!svc) { dispatch('GOTO', { step: STEP.CATALOG }); return () => {}; }

  // Пункты чеклиста = требования услуги + «иные» документы, добавленные
  // оператором по ходу (§6/S7 «ДОПОЛНИТЕЛЬНО»).
  let items = [...svc.docs];
  const extra = Object.keys(st.session?.docs || {}).filter(id => !items.some(d => d.id === id));
  items.push(...extra.map(id => ({ id, name: t('docs.other'), required: false, custom: true })));
  activeDoc = items[0]?.id ?? null;

  /* Слева список без своей подложки: он принадлежит странице, а карточка на
     экране одна — та, где работают. Справа сцена: стекло сканера всегда одного
     размера и на одном месте, под ним одна строка «что это» и «что сделать».
     Пусто, съёмка, снимок — меняется содержимое, а не раскладка. */
  const listEl = h('div', { class: 's-docs__groups' });
  const stageEl = h('section', { class: 's-docs__stage panel', 'aria-label': t('step.docs') });
  const banner = h('div', {});
  const glass = scanner({ label: t('step.docs') });
  const rail = h('div', { class: 's-docs__rail', role: 'group', 'aria-label': t('docs.pages') });
  const caption = h('div', { class: 's-docs__caption', role: 'status' });
  const acts = h('div', { class: 's-docs__acts' });
  glass.el.append(rail);

  const scanBtn = h('button', { class: 'btn btn--primary', onClick: scan }, t('docs.scan'));

  const fileInput = h('input', {
    type: 'file', hidden: true, accept: 'application/pdf,image/jpeg,image/png',
    onChange: e => upload(e.target.files[0]),
  });

  const uploadBtn = h('button', { class: 'btn btn--secondary', onClick: () => fileInput.click() }, t('docs.upload'));

  const submitBtn = h('button', { class: 'btn btn--primary', onClick: confirmSubmit }, h('span', {}, t('desk.review')));

  /* Почему «Отправить» недоступна — видимой строкой рядом с кнопкой, а не в
     её title. Подсказка стояла на disabled-кнопке, а `.btn:disabled` гасит
     pointer-events: hover до неё физически не доходил, и объяснение было
     недостижимо ни мышью, ни клавиатурой (§6, §9). */
  const submitWhy = h('span', { class: 'small ink-2 s-docs__why', id: 'docs-why' });

  mount(host,
    h('div', { class: 'canvas s-docs' },
      h('h1', { class: 'page-title' }, t('step.docs')),
      banner,
      h('div', { class: 's-docs__cols' },
        svc.docs.length ? h('div', { class: 's-docs__list' },
          listEl,
          // Строка той же анатомии, что документы над ней: плюс стоит в
          // колонке их кружков.
          h('button', { class: 's-docs__item s-docs__add', onClick: addOther },
            h('span', { class: 's-docs__mark' }, icon('plus', { size: 20 })), t('docs.addOther')),
          fileInput) : null,
        stageEl),
      h('div', { class: 's-docs__foot' },
        h('button', {
          class: 'btn btn--secondary',
          onClick: () => dispatch('GOTO', { step: STEP.FORM }),
        }, icon('chev-l', { size: 20 }), t('common.back')),
        h('span', { class: 'spacer' }),
        submitWhy,
        submitBtn)));

  const unsubSim = sim.onChange(() => {
    if (!dead) { drawBanner(); drawStage(); }
  });

  /* ---------- данные ----------
     Стоят ДО draw() и до return намеренно: const не поднимается, и стрелка,
     объявленная ниже return, навсегда остаётся в TDZ — первый же вызов падал
     бы «Cannot access before initialization». Ниже return допустимы только
     function declaration. */
  const pages = id => getState().session?.docs?.[id] || [];

  /* Паспорт, уже сверенный с оригиналом при регистрации в eKhizmat (§6/S2b).

     Читается из session.citizen.documents — то есть ТОЛЬКО если гражданин
     выдал скоуп «Документы». Это не перестраховка: без скоупа у АРМ нет
     никакого права знать даже сам факт, что паспорт в системе есть, и
     закрывать по нему пункт чеклиста было бы решением, принятым на данных,
     которых гражданин не давал. Скоуп не выдан → сверенного паспорта нет →
     оператор сканирует, как раньше.

     Просроченный не считается: сверка была правдой в своё время, но документ,
     срок которого вышел, личность больше не удостоверяет. */
  function verifiedPassport() {
    const items2 = getState().session?.citizen?.documents?.items || [];
    return items2.find(d => d.identity && d.verified && !isExpired(d.expires)) || null;
  }

  // Пункт закрывается реестром, а не сканером.
  const byRegistry = d => !!(d.identity && verifiedPassport());

  const done = d => byRegistry(d) || pages(d.id).length > 0;
  const complete = () => items.filter(d => d.required).every(done);

  const rows = new Map();     // id → строка списка: узлы живут, меняется состояние

  if (svc.docs.length) dropZone(stageEl);
  draw();

  return () => {
    dead = true;
    unsubSim();
  };

  function setPages(id, list) {
    const all = { ...(getState().session?.docs || {}) };
    if (list.length) all[id] = list; else delete all[id];
    patchSession({ docs: all });
  }

  /* ---------- рендер ---------- */
  function draw() {
    drawList();
    drawStage();
    drawBanner();
    const ok = complete();
    submitBtn.disabled = !ok || sending;
    if (ok) submitBtn.removeAttribute('aria-describedby');
    else submitBtn.setAttribute('aria-describedby', 'docs-why');
    submitWhy.textContent = ok ? '' : t('docs.missing', {
      list: items.filter(d => d.required && !done(d)).map(d => d.name).join(', '),
    });
  }

  function drawBanner() {
    const nodes = [];
    if (sim.faults.network) {
      nodes.push(h('div', { class: 'banner banner--warn' },
        icon('warn'), h('span', { class: 'banner__text' }, t('err.offline'))));
    }
    if (svc.docs.length && sim.faults.scanner) {
      // §7 — «сканер недоступен: банер + путь через загрузку файла».
      nodes.push(h('div', { class: 'banner banner--warn' },
        icon('warn'), h('span', { class: 'banner__text' }, t('docs.noScanner'))));
    }
    mount(banner, ...nodes);
    scanBtn.disabled = sim.faults.scanner;
  }

  /* Три группы, и заголовок отвечает за всех сразу: что обязательно и сколько
     уже есть, что по желанию, что добавил сам оператор. Подпись «ожидает» под
     каждой строкой повторяла пустой кружок рядом с ней. */
  function drawList() {
    const required = items.filter(d => d.required);
    const group = (title, list, count) => (list.length
      ? h('section', { class: 's-docs__group' },
          h('div', { class: 's-docs__grouphead' }, h('h2', { class: 'label' }, title), count),
          ...list.map(itemRow))
      : null);

    mount(listEl,
      group(t('docs.required'), required, h('span', { class: 'small ink-2 tnum', role: 'status' },
        t('docs.progress', { done: required.filter(done).length, total: required.length }))),
      group(t('docs.optional'), items.filter(d => !d.required && !d.custom)),
      group(t('docs.additional'), items.filter(d => d.custom)));
  }

  function itemRow(d) {
    if (!rows.has(d.id)) {
      const mark = h('span', { class: 's-docs__mark', 'aria-hidden': 'true' });
      const note = h('span', { class: 'small ink-2' });
      const state = h('span', { class: 'sr-only' });
      const el = h('button', { class: 's-docs__item', onClick: () => { activeDoc = d.id; activePage = 0; draw(); } },
        mark, h('span', { class: 's-docs__name' }, d.name, state, note));
      rows.set(d.id, { el, mark, note, state });
    }
    const row = rows.get(d.id);
    const n = pages(d.id).length;
    const registry = byRegistry(d) && !n;

    // Закрытый реестром пункт отмечаем щитом, а не галочкой: галочка означает
    // «оператор это сделал», щит — «система за это ручается».
    // Нечёткий снимок приложен, но пункт им ещё не закрыт на вид: янтарный знак
    // и слова вместо зелёной галочки.
    const blurry = pages(d.id).some(p => p.blurry);
    mount(row.mark, icon(registry ? 'shield' : blurry ? 'bang' : 'check', { size: 16 }));
    row.el.classList.toggle('is-done', done(d) && !blurry);
    row.el.classList.toggle('is-blurry', blurry);
    row.el.classList.toggle('is-active', d.id === activeDoc);
    if (d.id === activeDoc) row.el.setAttribute('aria-current', 'true'); else row.el.removeAttribute('aria-current');
    row.note.textContent = registry ? t('docs.fromRegistry') : blurry ? t('docs.blurryShort') : n ? `${n} ${plural(n, 'plural.pages')}` : '';
    row.state.textContent = done(d) ? '' : `, ${t('docs.waiting')}`;
    return row.el;
  }

  function drawStage() {
    const list = pages(activeDoc);
    const d = items.find(x => x.id === activeDoc);

    if (!d) {
      mount(stageEl, h('div', { class: 'empty', role: 'status' },
        scene('account-my-applications'),
        h('p', { class: 'empty__title' }, t('desk.noDocs')),
        h('p', { class: 'empty__hint' }, t('desk.noDocsHint'))));
      return;
    }

    // §6/S2b — паспорт уже сверен, сканировать нечего. Показываем НЕ пустоту,
    // а сам документ из реестра: оператор всё равно смотрит в паспорт на
    // столе, и ему нужно, с чем сверить номер. Возможность приложить скан
    // остаётся — паспорт могли заменить после регистрации, и упереться в
    // «система знает лучше» было бы худшим ответом на живой документ в руке.
    const registry = byRegistry(d) && !list.length && !scanning;
    const p = registry ? verifiedPassport() : null;
    // Во время съёмки на стекле лежит лист, а не прежний снимок.
    const page = scanning ? null : list[Math.min(activePage, list.length - 1)] || null;

    if (!stageEl.contains(glass.el)) mount(stageEl, glass.el, h('div', { class: 's-docs__bar' }, caption, acts));
    glass.el.querySelector('.s-docs__facts')?.remove();
    stageEl.classList.toggle('is-registry', registry);
    glass.show({
      kind: kindOf(d), n: page?.n || activePage + 1,
      values: p && { number: p.no, issued: p.issued, expires: p.expires },
      scan: page || (registry ? {} : null),
      alt: `${d.name}. ${t('docs.previewAlt', { n: activePage + 1 })}`,
    });

    if (registry) {
      glass.el.append(h('dl', { class: 's-docs__facts' },
        fact(t('docs.docType'), p.type),
        fact(t('docs.docNo'), p.no),
        fact(t('docs.docIssued'), `${p.issued} · ${p.by}`),
        p.expires ? fact(t('docs.docExpires'), p.expires) : null));
    }

    drawRail(list);
    drawCaption(d, list, page, p);
    drawActs(d, page, registry);
  }

  /* Что лежит на стекле. Имя документа — заголовок, под ним одна строка:
     сколько страниц, чем плох снимок или что делать. */
  function drawCaption(d, list, page, p) {
    const [title, about] =
      scanning ? [t('docs.scanning'), d.name]
      : p ? [t('docs.verified'), t('docs.verifiedHint', { at: p.verified.at, by: p.verified.by })]
      : !page && sim.faults.scanner ? [t('docs.uploadTitle'), t('docs.uploadHint')]
      : !page ? [t('docs.emptyTitle'), t('docs.emptyHint')]
      : [d.name, page.blurry ? t('docs.blurry') : page.name || t('docs.pageOf', { n: activePage + 1, total: list.length })];

    mount(caption,
      h('p', { class: 's-docs__title', title }, title),
      h('p', { class: 'small ink-2' }, about));
  }

  function drawActs(d, page, registry) {
    if (registry) {
      return mount(acts, h('button', { class: 'btn btn--secondary', onClick: scan }, t('docs.scanAnyway')));
    }
    // Без сканера остаётся один путь, и он же главный: мёртвой синей кнопки нет.
    if (!page) {
      uploadBtn.className = `btn btn--${sim.faults.scanner ? 'primary' : 'secondary'}`;
      return sim.faults.scanner ? mount(acts, uploadBtn) : mount(acts, uploadBtn, scanBtn);
    }

    const tool = (name, label, onClick, cls = 'btn--secondary') => h('button', {
      class: `btn ${cls} btn--icon`, 'aria-label': label, title: label, onClick,
    }, icon(name, { size: 20 }));

    mount(acts,
      items.length > 1 ? moveTo() : null,
      tool('refresh', t('docs.rotate'), rotate),
      tool('trash', t('docs.delete'), remove, 'btn--danger'),
      h('button', { class: `btn ${page.blurry ? 'btn--primary' : 'btn--secondary'} s-docs__again`, onClick: rescan }, t('docs.rescan')));
  }

  /* Страницы — миниатюрами на самом стекле, как в просмотрщике: видно, что
     снято, а не только сколько. */
  function drawRail(list) {
    rail.style.setProperty('--ratio', SHAPE[kindOf(items.find(d => d.id === activeDoc))].ratio);
    mount(rail, ...(list.length ? [
      ...list.map((p, i) => h('button', {
        class: 'thumb', 'aria-pressed': String(i === activePage),
        'aria-label': t('docs.previewAlt', { n: i + 1 }),
        onClick: () => { activePage = i; drawStage(); },
      }, p.type === 'application/pdf' ? String(i + 1) : h('img', { src: p.url, alt: '' }))),
      h('button', { class: 'thumb thumb--add', 'aria-label': t('docs.addPage'), title: t('docs.addPage'), onClick: scan },
        icon('plus', { size: 20 })),
    ] : []));
  }

  /* «Перенести» (§6/S7) — скан мог лечь не в тот пункт, и пересканировать
     из-за этого документ было бы издевательством. Список нативный: он умеет
     клавиатуру и скринридер, а кнопкой он только выглядит. */
  function moveTo() {
    const sel = h('select', { 'aria-label': t('docs.attachTo'), title: t('docs.attachTo') },
      h('option', { value: '', selected: true, disabled: true, hidden: true }, t('docs.move')),
      ...items.filter(d => d.id !== activeDoc).map(d => h('option', { value: d.id }, d.name)));

    sel.addEventListener('change', () => {
      const from = activeDoc, to = sel.value;
      const list = [...pages(from)];
      const [moved] = list.splice(activePage, 1);
      setPages(from, list);
      setPages(to, [...pages(to), moved]);

      activeDoc = to;
      activePage = pages(to).length - 1;
      toast(t('docs.moved'), 'success', items.find(d => d.id === to).name);
      draw();
    });

    return h('span', { class: 'btn btn--ghost s-docs__move' }, t('docs.move'), icon('chev-d', { size: 16 }), sel);
  }

  /* ---------- действия ---------- */
  function scan() { return shoot(pages(activeDoc).length); }
  function rescan() { return shoot(activePage); }

  /* Одна съёмка на «сканировать», «пересканировать» и «ещё страница»: разница
     только в том, на какое место ляжет снимок. */
  async function shoot(index) {
    if (scanning) return;
    const id = activeDoc;
    const byKeyboard = stageEl.contains(document.activeElement);
    const before = pages(id)[index];
    scanning = true;
    activePage = index;
    drawStage();
    setLoading(scanBtn, true);
    stageEl.classList.add('is-scanning');
    if (listEl.parentElement) listEl.parentElement.inert = true;   // секунда съёмки: документ на стекле не меняется
    glass.scanning(true);
    let got = false;
    try {
      const page = { ...await api.scan(index + 1, kindOf(items.find(d => d.id === id))), n: index + 1 };
      if (dead || pages(id)[index] !== before) return;
      const list = [...pages(id)];
      list[index] = page;
      setPages(id, list);
      got = true;
    } catch (e) {
      if (!dead) toast(errText(e), 'error');
    } finally {
      scanning = false;
      if (!dead) {
        setLoading(scanBtn, false);
        stageEl.classList.remove('is-scanning');
        if (listEl.parentElement) listEl.parentElement.inert = false;
        if (activeDoc === id) activePage = Math.max(0, Math.min(index, pages(id).length - 1));
        draw();
        glass.scanning(false);
        // Кнопка съёмки ушла вместе с пустым стеклом. Фокус идёт туда, куда
        // идёт работа: к следующему недостающему документу или к проверке.
        if (got && byKeyboard) (rows.get(items.find(d => d.required && !done(d))?.id)?.el || submitBtn).focus({ preventScroll: true });
      }
    }
  }

  async function upload(file) {
    const id = activeDoc;
    if (!file || !id) return;
    try {
      const r = await api.upload(file);
      if (dead) { URL.revokeObjectURL(r.url); return; }
      // Файл гражданина в памяти вкладки — регистрируем, чтобы wipe отозвал.
      trackBlobUrl(r.url);
      setPages(id, [...pages(id), r]);
      if (activeDoc === id) activePage = pages(id).length - 1;
      draw();
    } catch (e) {
      if (!dead) toast(errText(e), 'error');
    }
    fileInput.value = '';
  }

  function rotate() {
    const list = [...pages(activeDoc)];
    list[activePage] = { ...list[activePage], rot: (list[activePage].rot || 0) + 90 };
    setPages(activeDoc, list);
    drawStage();
  }

  function remove() {
    confirmDanger({
      title: t('docs.deleteTitle'),
      body: h('p', {}, t('docs.deleteBody')),
      confirmText: t('docs.delete'),
      onConfirm: () => {
        const list = [...pages(activeDoc)];
        list.splice(activePage, 1);
        setPages(activeDoc, list);
        activePage = Math.max(0, activePage - 1);
        draw();
      },
    });
  }

  function addOther() {
    const id = `other-${items.filter(d => d.custom).length + 1}`;
    items.push({ id, name: t('docs.other'), required: false, custom: true });
    activeDoc = id;
    activePage = 0;
    draw();
  }

  /* Drag-n-drop на зону превью (§6/S7). Вешается один раз на сам stageEl:
     drawStage() меняет его содержимое, а не его самого, и подписка изнутри
     рендера копила бы по слушателю на каждую перерисовку. */
  function dropZone(el) {
    el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('is-drop'); });
    el.addEventListener('dragleave', () => el.classList.remove('is-drop'));
    el.addEventListener('drop', e => {
      e.preventDefault();
      el.classList.remove('is-drop');
      upload(e.dataTransfer.files[0]);
    });
  }

  /* ---------- отправка (§6/S7) ---------- */
  function confirmSubmit() {
    if (sending || !complete()) return;
    const values = getState().session.draft?.values || {};
    const summary = (svc.form || FORM_STUB).sections.map(section => {
      const rows = section.fields.filter(f => values[f.id]).map(f =>
        sumRow(f.label, f.options?.find(o => o.v === values[f.id])?.n || values[f.id]));
      return rows.length ? h('section', {},
        h('h3', { class: 'h3' }, section.title), h('div', { class: 'def' }, ...rows)) : null;
    });
    const attachments = items.filter(done).map(d => {
      const n = pages(d.id).length;
      return sumRow(d.name, n ? n + ' ' + plural(n, 'plural.pages') : t('docs.fromRegistry'));
    });
    const aloud = h('input', { class: 'check__input', type: 'checkbox', 'data-focus': '' });

    let close = () => {};
    const ok = h('button', { class: 'btn btn--primary', disabled: true, onClick: () => { close(); send(); } },
      t('docs.submit'));

    aloud.addEventListener('change', () => { ok.disabled = !aloud.checked; });

    close = modal({
      title: t('desk.reviewTitle'),
      wide: true,
      className: 's-review',
      body: h('div', { class: 'stack g-4' },
        h('div', { class: 's-review__details stack g-4', tabindex: '0' },
          h('div', { class: 'def' },
            sumRow(t('docs.sumService'), serviceTitle(svc)),
            sumRow(t('catalog.term'), fmtTerm(svc)),
            sumRow(t('catalog.fee'), fmtFee(svc))),
          ...summary,
          attachments.length ? h('section', {},
            h('h3', { class: 'h3' }, t('step.docs')), h('div', { class: 'def' }, ...attachments)) : null),
        h('label', { class: 'check' }, aloud, h('span', {}, t('desk.confirm')))),
      actions: [
        h('button', { class: 'btn btn--ghost', onClick: () => {
          close();
          dispatch('GOTO', { step: STEP.FORM });
        } }, t('desk.edit')),
        h('button', { class: 'btn btn--secondary', onClick: () => close() }, t('step.docs')),
        ok,
      ],
    });
  }

  async function send() {
    sending = true;
    setLoading(submitBtn, true);
    try {
      const app = await application.submit({
        serviceId: svc.id,
        values: getState().session?.draft?.values || {},
        docs: getState().session?.docs || {},
      });
      if (dead) return;
      patchSession({ application: app });
      dispatch('GOTO', { step: STEP.RESULT });
    } catch (e) {
      if (dead) return;
      const missing = e.code === 'DOCS_REQUIRED' && e.missing?.map(d => d.name).join(', ');
      const error = missing ? t('docs.missing', { list: missing }) : errText(e);
      mount(banner, note(errTone(e), `${error.replace(/[.!?]$/, '')}. ${t('desk.retry')}`));
    } finally {
      sending = false;
      if (!dead) setLoading(submitBtn, false);
    }
  }
}

const fact = (k, v) => h('div', {}, h('dt', {}, k), h('dd', {}, v));

function sumRow(k, v) {
  return h('div', { class: 'def__row' },
    h('span', { class: 'def__key' }, k),
    h('span', { class: 'def__val grow' }, v));
}

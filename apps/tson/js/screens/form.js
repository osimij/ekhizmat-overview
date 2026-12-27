/* ============================================================
   S6 · Форма заявления · #/session/form  (§6/S6)

   Правило экрана: форма слева, источник справа.

   Приёмка §6/S6: «типовая справка заполняется без единого клика мышью (всё
   автозаполнено, Tab + Ctrl+Enter); валидация не даёт отправить пустое
   обязательное поле». Из этого следуют два неочевидных решения:

   · Автофокус ставится в первое НЕзаполненное поле, а не в первое поле.
     Иначе Tab пришлось бы жать через всё, что уже заполнил реестр.
   · Реестровые поля read-only (§6/S6) и не участвуют в Tab-порядке как
     поля — но кнопка «изменить» участвует: запрет портить данные реестра
     не должен превращаться в невозможность их поправить.
   ============================================================ */
import { h, mount, icon, scene, toast } from '../ui.js';
import { t, plural, serviceTitle } from '../i18n.js';
import { getState, patchSession, rememberForm, dispatch, subscribe, STEP, ST } from '../store.js';
import { citizen, application } from '../mock/api.js';
import { field, maskedField, selectField, textareaField, radioGroup, sourceChip } from '../fields.js';
import { renderDataPanel } from './data.js';
import { fmtTime } from '../format.js';
import { SERVICE, SCOPES, FORM_STUB } from '../mock/data.js';

const AUTOSAVE_MS = 10_000;   // §6/S6 — «каждые 10с изменений»

export function renderForm(host) {
  let dead = false;
  let saveTimer = null;
  let edited = false;
  let panel = null;             // данные гражданина справа

  const st = getState();
  const svc = SERVICE[st.session?.service];

  // Услуга не выбрана — на форме делать нечего. Такое возможно только через
  // прямой заход в URL, и роутер уже разрешил его как «легальный в SESSION».
  if (!svc) {
    dispatch('GOTO', { step: STEP.CATALOG });
    return () => {};
  }

  // §11.4 (Д-01): формы прописаны только у двух услуг; остальные получают
  // типовую заглушку. Guard на случай, если и её не окажется: внятный пустой
  // экран, а не молчаливое падение (renderForm раньше читал svc.form.sections
  // безусловно и на услуге без формы отдавал полупустой экран без ошибки).
  const formSpec = svc.form || FORM_STUB;
  if (!formSpec?.sections?.length) {
    mount(host, h('div', { class: 'canvas s-form' },
      h('div', { class: 'panel empty' },
        scene('state-error'),
        h('span', { class: 'empty__title' }, t('form.noFormTitle')),
        h('span', { class: 'empty__hint' }, t('form.noFormHint', { name: svc.name })),
        h('button', {
          class: 'btn btn--secondary',
          onClick: () => dispatch('GOTO', { step: STEP.CATALOG }),
        }, icon('chev-l', { size: 20 }), t('data.back')))));
    return () => {};
  }

  const fields = new Map();     // id → api поля
  const marks = [];             // «из профиля» в заголовках секций
  const summary = h('div', { class: 's-form__summary', hidden: true, tabindex: '-1' });
  const savedMark = h('span', { class: 'small ink-faint s-form__saved' });
  const banner = h('div', {});
  const sections = h('div', { class: 'stack g-4' });
  const priorCases = (st.session.pending || []).map(app =>
    h('button', {
      class: 'panel s-form__prior', type: 'button',
      onClick: () => {
        patchSession({ application: app });
        dispatch('GOTO', { step: STEP.RESULT });
      },
    },
      icon(app.status === 'ready' ? 'check' : 'clock', { cls: app.status === 'ready' ? 'green-ink' : 'ink-2' }),
      h('span', { class: 'stack g-1 grow' },
        h('span', { class: 'h3' }, t('desk.' + app.status)),
        h('span', { class: 'small ink-2' }, t('visit.result.acceptedNo', { no: app.no }))),
      icon('chev-r', { size: 20 })));

  const next = h('button', {
    class: 'btn btn--primary', type: 'submit', title: 'Ctrl+Enter', 'aria-keyshortcuts': 'Control+Enter',
  }, t('form.next'));

  const saveBtn = h('button', {
    class: 'btn btn--secondary', type: 'button',
    onClick: () => save(),
  // Без иконки: «скачать» — не «сохранить черновик», а других подходящих
  // глифов у действия нет. Текст и подсказка Ctrl+S называют его точнее.
  }, t('form.saveDraft'));

  // Футер — ВНУТРИ <form>. Снаружи кнопка type="submit" ничего не отправляет:
  // она не связана с формой, и «К документам» просто не работает.
  const form = h('form', {
    class: 's-form__col s-form__form', novalidate: true,
    onSubmit: e => { e.preventDefault(); submit(); },
  },
    ...priorCases,
    banner,
    summary,
    sections,
    h('div', { class: 's-form__foot' }, saveBtn, savedMark, h('span', { class: 'spacer' }), next));

  const context = h('aside', { class: 's-form__context stack g-4' });
  const reqHost = h('div', {});

  // Выдача скоупа — это patchSession, а не переход машины: ловим её событием
  // записи данных, тем же, по которому оживает панель данных (Д-15).
  const unsubReq = subscribe((_, event) => {
    if (event === 'SESSION_PATCH' && !dead) drawRequirements();
  });

  mount(host, h('div', { class: 'canvas s-form' },
    h('h1', { class: 'page-title' }, serviceTitle(svc)), form, context));

  // Хелперы ниже — только function declaration: всё, что стоит после return,
  // обязано подниматься. Стрелка в const здесь навсегда осталась бы в TDZ,
  // и первый же вызов падал бы «Cannot access before initialization».
  function fmtValue(v, type) {
    return (type === 'inn' || type === 'phone' || type === 'date') ? String(v) : v;
  }

  function values() {
    return Object.fromEntries([...fields].map(([id, f]) => [id, f.api.value()]));
  }

  build();
  fill();

  const onKey = e => {
    if (getState().app !== ST.SESSION || !(e.ctrlKey || e.metaKey)) return;
    if (e.key === 'Enter') { e.preventDefault(); submit(); }
    if (e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
  };
  addEventListener('keydown', onKey);

  return () => {
    dead = true;
    if (edited) rememberForm(svc.id, values());
    clearTimeout(saveTimer);
    panel?.destroy();
    unsubReq();
    removeEventListener('keydown', onKey);
  };

  /* ---------- построение формы из описания услуги ---------- */
  function build() {
    mount(sections, ...formSpec.sections.map(sec => {
      // Источник назван один раз, у секции: чип и «изменить» у каждого поля
      // повторяли одно и то же четыре раза подряд (§10.6).
      const mark = sec.fields.some(f => f.from) ? sourceChip('profile') : null;
      if (mark) marks.push({ mark, ids: sec.fields.map(f => f.id) });

      // Секция из одного свободного текста — это само поле: его имя и есть
      // заголовок карточки. Раньше «Заявление», «Комментарий» и подсказка
      // называли одно и то же трижды.
      const [first] = sec.fields;
      const note = sec.fields.length === 1 && first.type === 'textarea';
      const el = h('section', { class: `panel s-form__sec${note ? ' s-form__sec--note' : ''}` },
        h('div', { class: 's-form__head' },
          h('h2', { class: 'h3' }, note ? first.label : sec.title),
          mark,
          note && !first.required ? h('span', { class: 'small ink-faint' }, t('form.optional')) : null),
        h('div', { class: 'tiles' }, ...sec.fields.map(build1)));
      if (note) fields.get(first.id).api.labelEl.classList.add('sr-only');
      return el;
    }));

    // Контекст справа: данные гражданина (те же вкладки, §6/S6) + требования.
    if (st.session.guest) return;
    const panelHost = h('div', {});
    mount(context, reqHost, panelHost);
    panel = renderDataPanel(panelHost);
    drawRequirements();
  }

  function drawMarks() {
    for (const { mark, ids } of marks) mark.hidden = !ids.some(id => fields.get(id).api.input.readOnly);
  }

  /* Список перерисовывается на выдачу скоупа (Д-15): доступ, выданный из
     панели ниже, сразу уходит из требований. */
  function drawRequirements() {
    mount(reqHost, requirements());
  }

  function build1(f) {
    const api = make(f);
    fields.set(f.id, { api, spec: f });

    if (f.from) api.loading();
    if (f.value) api.set(f.value);

    // Валидация на blur (§6/S6). На вводе — только гасим ошибку: ругаться на
    // каждую букву незаполненного поля значит ругаться на процесс печати.
    api.input.addEventListener('blur', () => validate1(f.id));
    api.input.addEventListener('input', () => { api.input.dataset.touched = 'yes'; api.error(''); touch(); });
    api.input.addEventListener('change', touch);

    if (f.type === 'textarea' || f.id.endsWith('addr')) api.el.classList.add('tiles__wide');
    return api.el;
  }

  function make(f) {
    const base = { label: f.label, help: f.help, name: f.id, value: f.value };
    if (f.type === 'select') return selectField({ ...base, options: f.options });
    if (f.type === 'radio') return radioGroup({ ...base, options: f.options });
    if (f.type === 'textarea') return textareaField({ ...base, placeholder: f.placeholder });
    if (f.type === 'inn' || f.type === 'phone' || f.type === 'date') {
      return maskedField({ ...base, kind: f.type });
    }
    return field(base);
  }

  /* ---------- требования услуги (правая колонка, §6/S6) ---------- */
  function requirements() {
    // Уже открытый доступ не требование: его показывает строка сессии. Здесь
    // остаётся только то, что ещё предстоит получить у гражданина.
    const have = getState().session?.scopes || [];
    const missing = svc.scopes.filter(id => !have.includes(id));
    const docs = svc.docs.filter(d => d.required);
    if (!missing.length && !docs.length) return null;
    return h('section', { class: 'panel stack g-3' },
      h('h2', { class: 'h3' }, t('form.requirements')),
      h('div', { class: 'check-list' },
        // «Скоуп: семья» и «Форма 040-У → ③» — язык разработчика: оператор
        // не говорит «скоуп», а «③» не называет ни шага, ни момента. Строки
        // называют то же самое словами, которыми оператор объясняет это
        // гражданину вслух (§9: понятность — часть локализации).
        ...missing.map(id => h('div', { class: 'check-item check-item--locked' },
          icon('lock'),
          h('span', {}, t('form.scopeRow', { name: SCOPES[id].name })))),
        ...docs.map(d => h('div', { class: 'check-item' },
          icon('doc'),
          h('span', {}, d.name)))));
  }

  /* ---------- автозаполнение из скоупов (§6/S6) ---------- */
  async function fill() {
    // Черновик этой же сессии — в памяти; черновик прошлого приёма того же
    // гражданина лежит «на сервере» (§7: TTL истёк → при новом приёме
    // «восстановить черновик?»). Второй запрашиваем, только если первого нет.
    // Свой черновик (этот же приём, шаг назад с S7) и чужой (прошлый приём
    // того же гражданина) — разные вещи, и обходятся по-разному (Д-13).
    const own = getState().session?.draft;
    const draft = own || await application.getDraft(svc.id);
    if (dead) return;

    const need = [...new Set(formSpec.sections.flatMap(s =>
      s.fields.filter(f => f.from).map(f => f.from.split('.')[0])))];

    const data = {};
    const failed = new Set();
    let offline = false;

    for (const scope of need) {
      try {
        data[scope] = await citizen.get(scope);
      } catch (e) {
        // 403/офлайн — не повод падать: поля просто останутся ручными (§7).
        // Но и молчать нельзя: без автозаполнения форма выглядит «просто
        // пустой», и отличить «скоуп не выдан» от бага в коде будет нечем.
        // Код ошибки — не данные гражданина, логировать его §11.2 не мешает.
        console.warn(`form: скоуп "${scope}" не загрузился (${e.code}) — поле останется ручным`);
        data[scope] = null;
        failed.add(scope);
        if (e.code === 'OFFLINE') offline = true;
      }
      if (dead) return;
    }

    const stale = Object.values(data).some(d => d?.stale);

    for (const [id, { api, spec }] of fields) {
      if (!spec.from || api.input.dataset.touched) continue;
      api.unlock();
      const [scope, key] = spec.from.split('.');

      // Раздел не доехал: поле остаётся ручным и говорит почему (Д-14). Когда
      // молчит весь реестр, причину один раз называет банер над формой.
      if (failed.has(scope)) {
        if (!offline) api.el.append(h('span', { class: 'field__hint field__hint--warn' },
          icon('info', { size: 16 }), t('form.noAutofillField')));
        continue;
      }

      const value = data[scope]?.[key];
      if (!value) continue;

      // §7 — «Реестр-источник недоступен → поля без автозаполнения → ручной
      // ввод». Непроверенный снимок в официальное заявление не переносим:
      // показать его в S5 с пометкой честно, а вписать молча — нет.
      if (data[scope].stale) continue;

      api.set(fmtValue(value, spec.type));
      api.lock(drawMarks);
    }
    drawMarks();
    // Автозаполнения нет — снимок профиля справа открыт сразу: с него
    // оператор и перенесёт данные, сверив их с гражданином.
    if (offline || stale) panel?.open('profile');

    if (offline) {
      // §7 «Сеть пропала»: объясняем, почему форма пустая, — иначе оператор
      // решит, что реестр не знает гражданина, и начнёт искать причину не там.
      mount(banner, h('div', { class: 'banner banner--warn' },
        icon('warn'), h('span', { class: 'banner__text' }, t('form.offlineRegistry'))));
    } else if (stale) {
      mount(banner, h('div', { class: 'banner banner--warn' },
        icon('warn'), h('span', { class: 'banner__text' }, t('form.staleRegistry'))));
    }

    // Свой черновик накатываем молча: оператор возвращается с S7 к тому, что
    // сам только что набрал, и спрашивать «восстановить?» про собственный,
    // ещё не остывший ввод — значит прятать его за баннером и требовать
    // лишний клик (Д-13). Чужой (прошлый приём) по-прежнему предлагаем.
    if (own) applyDraft(own, { announce: false });
    else if (draft) restore(draft);

    focusFirstEmpty();
  }

  /* ---------- черновик (§6/S6) ---------- */
  function applyDraft(draft, { announce = true } = {}) {
    for (const [id, v] of Object.entries(draft.values || {})) {
      const f = fields.get(id);
      if (!f || (!announce && f.api.input.dataset.touched)) continue;

      // §6/S6 «конфликт данных»: реестр отдал одно, в черновике другое.
      // Молча затирать нельзя ни в одну сторону — оператор должен видеть оба.
      const reg = f.api.value();
      if (f.spec.from && reg && v && reg !== v) { conflict(f.api, reg, v); }
      f.api.set(v);
    }
    drawMarks();
    if (announce) {
      edited = true;
      toast(t('form.draftRestored'), 'success');
    }
    focusFirstEmpty();
  }

  function restore(draft) {
    mount(banner, h('div', { class: 'banner banner--info' },
      icon('history'),
      h('span', { class: 'banner__text' }, t('form.draftFound', { t: fmtTime(draft.savedAt) })),
      h('button', {
        class: 'btn btn--ghost btn--s',
        type: 'button', onClick: e => { applyDraft(draft); e.currentTarget.closest('.banner').remove(); },
      }, t('form.draftRestore')),
      h('button', {
        class: 'btn btn--ghost btn--s',
        type: 'button', onClick: e => e.currentTarget.closest('.banner').remove(),
      }, t('form.draftIgnore'))));
  }

  function conflict(api, registryValue, draftValue) {
    api.el.querySelector('.field__hint')?.remove();
    api.unlock();              // в поле уже не значение реестра
    api.el.append(h('span', { class: 'field__hint field__hint--warn' },
      icon('info', { size: 16 }),
      h('span', { class: 'grow' }, t('form.conflict', { v: registryValue })),
      h('button', {
        class: 'btn btn--ghost btn--s', type: 'button',
        onClick: e => {
          e.currentTarget.closest('.field__hint').remove();
          api.set(registryValue); api.lock(drawMarks); drawMarks();
        },
      }, t('form.useRegistry'))));
  }

  function touch() {
    edited = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => save(), AUTOSAVE_MS);
  }

  async function save() {
    clearTimeout(saveTimer);
    try {
      const draft = await application.draft({ serviceId: svc.id, values: values() });
      if (dead) return;
      patchSession({ draft });
      savedMark.textContent = t('form.savedAt', { t: fmtTime(draft.savedAt) });
    } catch (e) {
      if (dead) return;
      // Офлайн — не теряем введённое (§7): черновик просто не уехал.
      // Одна подпись у кнопок и для автосохранения, и для кнопки: тост рядом
      // повторял бы её.
      mount(savedMark, icon('info', { size: 16, cls: 's-form__save-mark' }), t('form.saveFailed'));
    }
  }

  /* ---------- валидация (§6/S6) ---------- */
  function validate1(id) {
    const { api, spec } = fields.get(id);
    const empty = !String(api.value()).trim();

    if (spec.required && empty) { api.error(t('form.required')); return false; }
    if (!empty && api.valid && !api.valid()) { api.error(api.maskError); return false; }

    api.error('');
    return true;
  }

  function submit() {
    const bad = [...fields.keys()].filter(id => !validate1(id));

    if (bad.length) {
      // §6/S6 — сводка сверху, клик = скролл к полю; §9 — сводка получает
      // фокус при сабмите, иначе клавиатурный оператор о ней не узнает.
      mount(summary,
        h('div', { class: 'banner banner--error' },
          icon('alert'),
          h('div', { class: 'banner__text' },
            t('form.errors', { n: bad.length, word: plural(bad.length, 'plural.fieldsBad') }),
            h('div', { class: 's-form__bad' }, ...bad.map(id => h('button', {
              class: 'btn btn--ghost btn--s', type: 'button',
              onClick: () => {
                const el = fields.get(id).api.input;
                el.scrollIntoView({ block: 'center', behavior: 'smooth' });
                el.focus();
              },
            }, fields.get(id).spec.label))))));

      summary.hidden = false;
      summary.focus();
      return;
    }

    summary.hidden = true;
    save();
    patchSession({ draft: { savedAt: Date.now(), serviceId: svc.id, values: values() } });
    dispatch('GOTO', { step: STEP.DOCS });
  }

  function focusFirstEmpty() {
    for (const [, f] of fields) {
      if (f.spec.required && !f.api.input.readOnly && !String(f.api.value()).trim()) { f.api.input.focus(); return; }
    }
    (priorCases[0] || next).focus({ preventScroll: true });
  }
}

/* ============================================================
   Life situations: the home cards, the «see all» list and one page per
   situation (design-guide §3 «Citizen life situations»). A card does not
   jump into a service — it opens a page that says, step by step, which
   services the moment needs and in what order, what to bring, and what
   happens in person; every service on it opens the same overview the
   catalogue does, so Apply stays an informed choice (rule 54).
   ============================================================ */
import { LIFE } from './life-data.js';

const SPRITE = "/design-system/assets/icons.svg#";
const ART = "/design-system/assets/illustrations.svg#ill-";
const icon = (name, cls) => `<svg${cls ? ` class="${cls}"` : ""} aria-hidden="true"><use href="${SPRITE}${name}"/></svg>`;
const spriteArt = (name, cls) => `<svg class="ekh-ill${cls ? " " + cls : ""}" aria-hidden="true" focusable="false"><use href="${ART}${name}"/></svg>`;

function art(l, cls){
  if (!l.home) return spriteArt(l.art, cls);
  const src = new URL(`../assets/life/${l.id}.webp`, import.meta.url).href;
  return `<img class="${cls}" src="${src}" alt="" decoding="async">`;
}

const COPY = {
  tg:{ details:"Муфассал", crumbs:"Роҳи саҳифа", home:"Асосӣ", lead:"Хизматҳое, ки одатан якҷоя лозим мешаванд — қадам ба қадам ва бо ҳамон тартибе, ки ба шумо лозим мешаванд.",
       toc:"Мундариҷа", step:"Қадами {n}", need:"Лозим мешавад", services:"Хизматҳо", faq:"Донистан муфид аст", more:"Дигар лаҳзаҳои зиндагӣ", kind:"Лаҳзаи зиндагӣ" },
  ru:{ details:"Подробнее", crumbs:"Навигационная цепочка", home:"Главная", lead:"Услуги, которые обычно нужны вместе, — по шагам и в том порядке, в котором они понадобятся.",
       toc:"Содержание", step:"Шаг {n}", need:"Понадобится", services:"Услуги", faq:"Полезно знать", more:"Другие жизненные ситуации", kind:"Жизненная ситуация" },
  en:{ details:"View details", crumbs:"Breadcrumb", home:"Home", lead:"Services you usually need together — step by step, in the order you'll need them.",
       toc:"Contents", step:"Step {n}", need:"You'll need", services:"Services", faq:"Good to know", more:"Other life moments", kind:"Life moment" }
};

export const LIFE_IDS = LIFE.map(l => l.id);
/* a one- or two-letter word («в», «и», «ба») never ends a line: it travels with the next word */
const bind = str => str.replace(/(^|\s)([^\s]{1,2})\s/gu, "$1$2\u00a0");

export function initLifePage(ctx){
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const lang = () => ctx.getLang();
  const C = () => COPY[lang()] || COPY.tg;
  const pick = obj => obj ? (obj[lang()] || obj.ru || obj.tg) : "";
  const esc = ctx.esc;
  const say = obj => esc(bind(pick(obj)));
  const byId = id => LIFE.find(l => l.id === id) || null;

  /* ---------- the card: the home row, the full list and «other situations» share it ---------- */
  function cardTitle(title){
    // Split only at ordinary spaces so short words stay with the next word.
    const text = bind(pick(title));
    const middle = text.length / 2;
    const before = text.lastIndexOf(" ", middle);
    const after = text.indexOf(" ", middle);
    const split = before < 0 || (after >= 0 && after - middle < middle - before) ? after : before;
    return esc(split < 0 ? text : text.slice(0, split) + "\n" + text.slice(split + 1));
  }
  function cardHtml(l, onHome = false){
    return `<a class="moment" href="#/life/${l.id}" data-route ` +
      `style="--moment-tint:var(--h-${l.hue}-bg); --moment-accent:var(--ic-${l.hue}-2); --moment-hue:var(--h-${l.ink || l.hue}-fg)">` +
      `<span class="moment-copy"><span class="moment-title">${onHome ? say(l.t) : cardTitle(l.t)}</span><span class="moment-text">${say(l.p)}</span></span>` +
      `<span class="btn btn-sm moment-cta">${onHome ? say(l.cta) : C().details}${icon("i-chev-r")}</span>` +
      art(l, "moment-art") +
    `</a>`;
  }
  const row = $("#moments");
  const nav = $("#momSect .moments-nav");
  const [prev, next] = nav.children;
  let glide = null, settleTimer, touching = false;
  const railEnd = () => row.scrollWidth - row.clientWidth;
  function cardStep(){
    const [first, second] = row.children;
    return second ? second.getBoundingClientRect().left - first.getBoundingClientRect().left : 0;
  }
  function syncRail(){
    const end = railEnd();
    const position = glide?.target ?? row.scrollLeft;
    nav.hidden = end <= 1;
    prev.disabled = position <= 1;
    next.disabled = position >= end - 1;
  }
  function stopGlide(){
    clearTimeout(settleTimer);
    if (glide) cancelAnimationFrame(glide.frame);
    glide = null;
  }
  function moveTo(index, step){
    const start = row.scrollLeft;
    const target = Math.max(0, Math.min(railEnd(), index * step));
    const distance = target - start;
    const velocity = glide?.velocity ?? 0;
    stopGlide();
    const timing = getComputedStyle(row).getPropertyValue('--t-carousel').trim();
    const duration = parseFloat(timing) * (timing.endsWith('ms') ? 1 : 1000);
    if (Math.abs(distance) < 1 || !duration || ctx.reduceMotion()){
      row.scrollLeft = target;
      syncRail();
      return;
    }
    // Short corrections settle faster. Carry forward speed on repeated
    // clicks, limiting the initial slope so the card cannot overshoot.
    const ms = duration * Math.min(1.4, Math.sqrt(Math.abs(distance) / step));
    const slope = Math.max(0, Math.min(3, velocity * ms / distance));
    const from = performance.now();
    glide = { target, velocity, frame: requestAnimationFrame(tick) };
    syncRail();
    function tick(now){
      const t = ctx.reduceMotion() ? 1 : Math.max(0, Math.min(1, (now - from) / ms));
      const rest = 1 - t;
      // Cubic interpolation ends at zero speed.
      row.scrollLeft = start + distance * (t*t*(3 - 2*t) + slope*t*rest*rest);
      if (t < 1){
        glide.velocity = distance / ms * rest * (6*t + slope*(1 - 3*t));
        glide.frame = requestAnimationFrame(tick);
      } else {
        glide = null;
        syncRail();
      }
    }
  }
  function turn(direction){
    const step = cardStep();
    if (!step) return;
    const position = (glide?.target ?? row.scrollLeft) / step;
    moveTo(Math.round(position) + direction, step);
  }
  // Keep trackpad and touch inertia native. Align only after input and
  // momentum both go quiet, never while a finger is resting on the row.
  function settleLater(){
    clearTimeout(settleTimer);
    if (touching || glide) return;
    settleTimer = setTimeout(() => {
      const step = cardStep();
      if (step) moveTo(Math.round(row.scrollLeft / step), step);
    }, 120);
  }
  prev.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));
  row.addEventListener('wheel', event => {
    if (!event.deltaX && !event.shiftKey) return;
    stopGlide();
    settleLater();
  }, { passive:true });
  row.addEventListener('touchstart', () => {
    touching = true;
    stopGlide();
  }, { passive:true });
  for (const type of ['touchend', 'touchcancel']){
    row.addEventListener(type, event => {
      touching = event.touches.length > 0;
      settleLater();
    }, { passive:true });
  }
  row.addEventListener('scroll', () => {
    if (glide) return;
    syncRail();
    settleLater();
  }, { passive:true });
  new ResizeObserver(() => {
    stopGlide();
    syncRail();
    settleLater();
  }).observe(row);
  function renderHome(){
    const labels = {
      tg:["Лаҳзаи қаблӣ", "Лаҳзаи баъдӣ"],
      ru:["Предыдущая ситуация", "Следующая ситуация"],
      en:["Previous life event", "Next life event"]
    }[lang()] || ["Қаблӣ", "Баъдӣ"];
    prev.setAttribute('aria-label', labels[0]);
    next.setAttribute('aria-label', labels[1]);
    row.innerHTML = LIFE.filter(l => l.home).sort((a, b) => a.home - b.home).map(l => cardHtml(l, true)).join("");
    requestAnimationFrame(syncRail);
  }

  const crumbs = trail => `<nav class="ekh-crumbs" aria-label="${esc(C().crumbs)}"><ol>` +
    trail.map(([href, label]) => `<li><a href="${href}" data-route>${esc(label)}</a></li>`).join("") + `</ol></nav>`;

  /* ---------- «see all»: every situation, the same cards on the same paper ---------- */
  function renderIndex(){
    const c = C();
    $("#lifeRoot").innerHTML =
      `<div class="life-band"><div class="life-wrap life-hero life-hero--index">` +
        `<div class="life-hero__copy">${crumbs([["#/", c.home]])}` +
          `<h1 id="lifeTitle">${esc(ctx.t("mom.t"))}</h1><p class="life-hero__lead">${esc(c.lead)}</p></div>` +
      `</div></div>` +
      `<div class="life-wrap life-all"><div class="moments" id="lifeAll">${LIFE.map(l => cardHtml(l)).join("")}</div></div>`;
  }

  /* ---------- one step's services: the registry overview, or a built flow ---------- */
  function svcHtml(ref){
    let hash, name, meta, paid;
    if (ref.href){
      hash = ref.href; name = pick(ref.t); meta = pick(ref.meta); paid = false;
    } else {
      const s = ctx.lookup(ref.cat, ref.re);
      if (!s) return ""; /* this audience's catalogue does not carry it */
      hash = s.hash; name = pick(ref.t); paid = s.paid;
      meta = s.time + " · " + s.org;
    }
    return `<li><a class="life-svc" href="${hash}" data-route>` +
      `<span class="life-svc__copy"><b>${esc(bind(name))}</b><span>${esc(meta)}</span></span>` +
      `<span class="tag ${paid ? "pay" : "free"}">${esc(ctx.t(paid ? "meta.paid" : "meta.free"))}</span>` +
      icon("i-chev-r", "life-svc__go") +
    `</a></li>`;
  }
  function stepHtml(s, i){
    const c = C(), n = i + 1;
    const rows = (s.svc || []).map(svcHtml).join("");
    const need = s.need ? (s.need[lang()] || s.need.ru) : null;
    return `<section class="life-step" id="life-s${n}" aria-labelledby="life-s${n}-h">` +
      `<div class="life-step__head"><span class="life-step__n" aria-hidden="true">${n}</span>` +
        `<h2 id="life-s${n}-h"><span class="sr-only">${esc(c.step.replace("{n}", n))}. </span>${say(s.t)}</h2></div>` +
      `<div class="life-step__body">` +
        `<p class="life-step__text">${say(s.p)}</p>` +
        (need ? `<div class="life-need"><b>${esc(c.need)}</b><ul>${need.map(x => `<li>${esc(bind(x))}</li>`).join("")}</ul></div>` : "") +
        (s.note ? `<p class="banner banner--info life-note">${icon("i-info")}<span class="banner__text">${say(s.note)}</span></p>` : "") +
        (rows ? `<ul class="life-svcs" aria-label="${esc(c.services)}">${rows}</ul>` : "") +
      `</div>` +
    `</section>`;
  }
  function sections(l){
    return l.steps.map((s, i) => ({ id:"s" + (i + 1), n:i + 1, label:pick(s.t) }))
      .concat(l.faq ? [{ id:"faq", n:null, label:C().faq }] : []);
  }

  let current = null;
  function renderLife(route){
    if (!route.id){ current = null; renderIndex(); return true; }
    const l = byId(route.id);
    if (!l) return false;
    current = l;
    const c = C();
    const toc = sections(l);
    $("#lifeRoot").innerHTML =
      /* the page opens on the card it came from: the same wash, the same scene */
      `<div class="life-band"><div class="life-wrap life-hero">` +
        `<div class="life-hero__copy">${crumbs([["#/", c.home], ["#/life", ctx.t("mom.t")]])}` +
          `<h1 id="lifeTitle">${say(l.t)}</h1>` +
          `<p class="life-hero__lead">${say(l.lead)}</p>` +
          (l.act ? `<div class="life-hero__act"><a class="btn btn-pri" href="${l.act.href}" data-route>${say(l.act.t)}</a><span>${say(l.act.meta)}</span></div>` : "") +
        `</div>` +
        art(l, "life-hero__art") +
      `</div></div>` +
      `<div class="life-wrap prof-grid life-grid">` +
        `<nav class="prof-nav life-toc" aria-label="${esc(c.toc)}">` +
          toc.map(s => `<a class="pn" href="#/life/${l.id}/${s.id}" data-route data-replace data-life-link="${s.id}">` +
            (s.n ? `<span class="life-toc__n" aria-hidden="true">${s.n}</span>` : `<span class="life-toc__n" aria-hidden="true"></span>`) +
            `<span>${esc(bind(s.label))}</span></a>`).join("") +
        `</nav>` +
        `<div class="life-body">` +
          l.steps.map(stepHtml).join("") +
          (l.faq ? `<section class="life-faq" id="life-faq" aria-labelledby="life-faq-h"><h2 id="life-faq-h">${esc(c.faq)}</h2>` +
            `<div class="ekh-disclosures">` + l.faq.map((f, i) =>
              `<details class="ekh-disclosure" id="life-q${i + 1}"><summary>${say(f.q)}${icon("i-chev-d", "ekh-disclosure__chev")}</summary>` +
              `<div class="ekh-disclosure__body"><p>${say(f.a)}</p></div></details>`).join("") +
            `</div></section>` : "") +
          `<section class="life-more" aria-labelledby="life-more-h"><h2 id="life-more-h">${esc(c.more)}</h2>` +
            `<div class="moments life-more__grid">${l.next.map(byId).filter(Boolean).map(l => cardHtml(l)).join("")}</div></section>` +
        `</div>` +
      `</div>`;
    syncToc();
    return true;
  }

  /* ---------- the contents menu follows the reading position (the help guide's model) ---------- */
  function syncToc(){
    const scr = $("#scr-life");
    if (!scr || scr.hidden || !current) return;
    const ids = sections(current).map(s => s.id);
    const line = (ctx.headerHeight() || 64) + 32;
    let at = ids[0];
    ids.forEach(id => {
      const el = $("#life-" + id);
      if (el && el.getBoundingClientRect().top <= line) at = id;
    });
    /* the last section can be too short to reach the line: at the page foot it is the one being read */
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) at = ids[ids.length - 1];
    $$("[data-life-link]").forEach(a => a.setAttribute("aria-current", String(a.dataset.lifeLink === at)));
  }
  window.addEventListener("scroll", syncToc, { passive:true });
  function focusSection(id, opts){
    const el = id && $("#life-" + id);
    if (!el) return false;
    const h = $("h2", el);
    const instant = opts?.instant || ctx.reduceMotion();
    el.scrollIntoView({ block:"start", behavior:instant ? "instant" : "smooth" });
    h.setAttribute("tabindex", "-1");
    h.focus({ preventScroll:true });
    $$("[data-life-link]").forEach(a => a.setAttribute("aria-current", String(a.dataset.lifeLink === id)));
    /* a deep link scrolls before the web font has loaded; the font reflows the
       steps, so land on the step again once it has */
    if (instant && document.fonts && document.fonts.status !== "loaded"){
      document.fonts.ready.then(() => { if (el.isConnected && document.activeElement === h){ el.scrollIntoView({ block:"start", behavior:"instant" }); syncToc(); } });
    }
    return true;
  }

  /* ---------- search: each situation is an intent that opens its page ---------- */
  function intents(){
    return LIFE.map(l => ({ icon:l.glyph, kw:l.kw, label:l.t,
      meta:{ tg:COPY.tg.kind, ru:COPY.ru.kind, en:COPY.en.kind }, act:{ type:"nav", hash:"#/life/" + l.id } }));
  }

  return { renderHome, renderLife, focusSection, syncToc, intents, has:id => Boolean(byId(id)) };
}

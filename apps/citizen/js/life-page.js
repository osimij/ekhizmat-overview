/* ============================================================
   Life situations: the home cards, the «see all» list and one page per
   situation (design-guide §3 «Citizen life situations»). A card does not
   jump into a service — it opens a page that says, step by step, which
   services the moment needs and in what order, what to bring, and what
   happens in person; every service on it opens the same overview the
   catalogue does, so Apply stays an informed choice (rule 54).
   ============================================================ */
import { LIFE } from './life-data.js';
/* the flat ink at the top of each scene: the card under it takes the same one. Scenes and inks come from
   ekhizmat-icons/life-cards (docs/life-events-card-design-guide.md) */
import SKY from '../assets/life-scenes/sky.json';

const SPRITE = "/design-system/assets/icons.svg#";
const icon = (name, cls) => `<svg${cls ? ` class="${cls}"` : ""} aria-hidden="true"><use href="${SPRITE}${name}"/></svg>`;
/* a situation's picture, by day and by night; the hidden one is never fetched (lazy + display:none).
   The card shows the thing in its place, the head of the page the thing alone, on the same colour. */
const picture = ([day, night], cls, size = "") => [[day, "day"], [night, "night"]].map(([src, time]) =>
  `<img class="${cls} ${cls}--${time}" src="${src}"${size} alt="" loading="lazy" decoding="async">`).join("");
const scene = id => picture([
  new URL(`../assets/life-scenes/${id}.webp`, import.meta.url).href,
  new URL(`../assets/life-scenes/${id}-dark.webp`, import.meta.url).href], "life-scene__art", ` width="840" height="1120"`);
const thing = id => picture([
  new URL(`../assets/life-scenes/${id}-page.webp`, import.meta.url).href,
  new URL(`../assets/life-scenes/${id}-page-dark.webp`, import.meta.url).href], "life-hero__art");
/* the card's own colour, by day and by night */
const ground = id => `--day:${SKY[id]}; --night:${SKY[id + "-dark"]}`;

const COPY = {
  tg:{ details:"Муфассал", crumbs:"Роҳи саҳифа", home:"Асосӣ", lead:"Хизматҳое, ки одатан якҷоя лозим мешаванд — қадам ба қадам ва бо ҳамон тартибе, ки ба шумо лозим мешаванд.",
       toc:"Мундариҷа", step:"Қадами {n}", need:"Лозим мешавад", services:"Хизматҳо", faq:"Донистан муфид аст", rest:"Боз хизматҳо дар ин мавзӯъ", showMore:"Боз {n} хизмат", more:"Дигар лаҳзаҳои зиндагӣ", kind:"Лаҳзаи зиндагӣ" },
  ru:{ details:"Подробнее", crumbs:"Навигационная цепочка", home:"Главная", lead:"Услуги, которые обычно нужны вместе, — по шагам и в том порядке, в котором они понадобятся.",
       toc:"Содержание", step:"Шаг {n}", need:"Понадобится", services:"Услуги", faq:"Полезно знать", rest:"Ещё услуги по теме", showMore:"Показать ещё {n}", more:"Другие жизненные ситуации", kind:"Жизненная ситуация" },
  en:{ details:"View details", crumbs:"Breadcrumb", home:"Home", lead:"Services you usually need together — step by step, in the order you'll need them.",
       toc:"Contents", step:"Step {n}", need:"You'll need", services:"Services", faq:"Good to know", rest:"More services for this situation", showMore:"Show {n} more", more:"Other life moments", kind:"Life moment" }
};

export const LIFE_IDS = LIFE.map(l => l.id);
/* a one- or two-letter word («в», «и», «ба») never ends a line: it travels with the next word */
/* a step with more services than this shows the first ones and folds the rest */
const FOLD = 6;
const bind = str => str.replace(/(^|\s)([^\s]{1,2})\s/gu, "$1$2\u00a0");

/* a very long word may break on a narrow card where a reader would break it: no browser hyphenates Tajik */
const soften = str => str.replace(/(\p{L}{10,})(логия|ҳои)(?!\p{L})/gu, "$1\u00ad$2");

export function initLifePage(ctx){
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const lang = () => ctx.getLang();
  const C = () => COPY[lang()] || COPY.tg;
  const pick = obj => obj ? (obj[lang()] || obj.ru || obj.tg) : "";
  const esc = ctx.esc;
  const say = obj => esc(bind(pick(obj)));
  const byId = id => LIFE.find(l => l.id === id) || null;

  /* ---------- the card: the home row, the full list and «other situations» share it ----------
     A tall scene fills it, the words stand on its quiet top. The home row speaks in the citizen's
     own words (`t`); everywhere else the card carries the situation's official name. */
  function cardHtml(l, title = l.name){
    return `<a class="life-scene" href="#/life/${l.id}" data-route style="${ground(l.id)}">` +
      scene(l.id) +
      `<span class="life-scene__copy"><span class="life-scene__title">${soften(say(title))}</span><span class="life-scene__text">${say(l.p)}</span></span>` +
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
    row.innerHTML = LIFE.filter(l => l.home).sort((a, b) => a.home - b.home).map(l => cardHtml(l, l.t)).join("");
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
      /* citizens' and business situations: the audience being served comes first */
      `<div class="life-wrap life-all" id="lifeAll">` +
        (ctx.getAccount() === "biz" ? ["biz", "person"] : ["person", "biz"]).map(audience =>
          `<section class="life-set" aria-labelledby="life-${audience}"><div class="sect-h"><h2 id="life-${audience}">${esc(ctx.t("acct." + audience))}</h2></div>` +
          `<div class="moments">${LIFE.filter(l => l.audience === audience).map(l => cardHtml(l)).join("")}</div></section>`).join("") +
      `</div>`;
  }

  /* ---------- one step's services: the registry overview, or a built flow ---------- */
  function resolve(ref){
    if (ref.href) return { hash:ref.href, name:pick(ref.t), meta:pick(ref.meta), paid:false };
    /* a catalogue step names the service itself; a hand-written one gives it an everyday name */
    const s = typeof ref === "string" ? ctx.service(ref) : ctx.lookup(ref.cat, ref.re);
    if (!s) return null; /* this audience's catalogue does not carry it */
    return { hash:s.hash, name:ref.t ? pick(ref.t) : s.name, meta:s.time + " · " + s.org, paid:s.paid };
  }
  function svcHtml({ hash, name, meta, paid }){
    return `<li><a class="life-svc" href="${hash}" data-route>` +
      `<span class="life-svc__copy"><b>${esc(bind(name))}</b><span>${esc(meta)}</span></span>` +
      `<span class="tag ${paid ? "pay" : "free"}">${esc(ctx.t(paid ? "meta.paid" : "meta.free"))}</span>` +
      icon("i-chev-r", "life-svc__go") +
    `</a></li>`;
  }
  function svcList(refs, label){
    const rows = refs.map(resolve).filter(Boolean).map(svcHtml);
    if (!rows.length) return "";
    const list = part => `<ul class="life-svcs" aria-label="${esc(label)}">${part.join("")}</ul>`;
    if (rows.length <= FOLD + 1) return list(rows);
    return list(rows.slice(0, FOLD)) + `<details class="life-fold"><summary class="btn btn-sec btn-sm">` +
      `${esc(C().showMore.replace("{n}", rows.length - FOLD))}${icon("i-chev-d")}</summary>${list(rows.slice(FOLD))}</details>`;
  }
  function stepHtml(s, i){
    const c = C(), n = i + 1;
    const need = s.need ? (s.need[lang()] || s.need.ru) : null;
    return `<section class="life-step" id="life-s${n}" aria-labelledby="life-s${n}-h">` +
      `<div class="life-step__head"><span class="life-step__n" aria-hidden="true">${n}</span>` +
        `<h2 id="life-s${n}-h"><span class="sr-only">${esc(c.step.replace("{n}", n))}. </span>${say(s.t)}</h2></div>` +
      `<div class="life-step__body">` +
        (s.p ? `<p class="life-step__text">${say(s.p)}</p>` : "") +
        (need ? `<div class="life-need"><b>${esc(c.need)}</b><ul>${need.map(x => `<li>${esc(bind(x))}</li>`).join("")}</ul></div>` : "") +
        (s.note ? `<p class="banner banner--info life-note">${icon("i-info")}<span class="banner__text">${say(s.note)}</span></p>` : "") +
        svcList(s.svc || s.keys || [], c.services) +
      `</div>` +
    `</section>`;
  }
  /* a hand-written page links the services its story needs; the rest of the
     catalogue's list for the situation follows, under the catalogue's own steps */
  function restOf(l){
    if (!l.official) return [];
    const linked = new Set(l.steps.flatMap(s => s.svc || []).map(resolve).filter(Boolean).map(s => s.hash.split("/").pop()));
    return l.official.map(step => ({ t:step, keys:step.services.filter(key => !linked.has(key)) })).filter(step => step.keys.length);
  }
  function restHtml(l){
    const groups = restOf(l);
    if (!groups.length) return "";
    return `<section class="life-step life-rest" id="life-rest" aria-labelledby="life-rest-h"><h2 id="life-rest-h">${esc(C().rest)}</h2>` +
      groups.map(g => `<h3>${say(g.t)}</h3>${svcList(g.keys, pick(g.t))}`).join("") + `</section>`;
  }
  function sections(l){
    return l.steps.map((s, i) => ({ id:"s" + (i + 1), n:i + 1, label:pick(s.t) }))
      .concat(restOf(l).length ? [{ id:"rest", n:null, label:C().rest }] : [])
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
      /* the page opens on the card it came from: the same colour, the same thing */
      `<div class="life-band life-band--scene" style="${ground(l.id)}"><div class="life-wrap life-hero">` +
        `<div class="life-hero__copy">${crumbs([["#/", c.home], ["#/life", ctx.t("mom.t")]])}` +
          `<h1 id="lifeTitle">${say(l.name)}</h1>` +
          `<p class="life-hero__lead">${l.lead ? say(l.lead) : esc(bind(c.lead))}</p>` +
          (l.act ? `<div class="life-hero__act"><a class="btn btn-pri" href="${l.act.href}" data-route>${say(l.act.t)}</a><span>${say(l.act.meta)}</span></div>` : "") +
        `</div>` +
        `<div class="life-hero__stage">${thing(l.id)}</div>` +
      `</div></div>` +
      `<div class="life-wrap prof-grid life-grid">` +
        `<nav class="prof-nav life-toc" aria-label="${esc(c.toc)}">` +
          toc.map(s => `<a class="pn" href="#/life/${l.id}/${s.id}" data-route data-replace data-life-link="${s.id}">` +
            (s.n ? `<span class="life-toc__n" aria-hidden="true">${s.n}</span>` : `<span class="life-toc__n" aria-hidden="true"></span>`) +
            `<span>${esc(bind(s.label))}</span></a>`).join("") +
        `</nav>` +
        `<div class="life-body">` +
          l.steps.map(stepHtml).join("") +
          restHtml(l) +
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
    return LIFE.map(l => ({ icon:l.glyph, kw:l.kw, label:l.name,
      meta:{ tg:COPY.tg.kind, ru:COPY.ru.kind, en:COPY.en.kind }, act:{ type:"nav", hash:"#/life/" + l.id } }));
  }

  return { renderHome, renderLife, focusSection, syncToc, intents, has:id => Boolean(byId(id)) };
}

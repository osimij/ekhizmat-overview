import "./home-news.css";
import { NEWS, newsDay } from "./news-data.js";

const stories = NEWS.slice(0, 6);
const directions = {
  tg: ["Ба қафо", "Ба пеш"],
  ru: ["Назад", "Вперёд"],
  en: ["Previous", "Next"]
};

// Compact display copy for the gallery. Articles retain their full headlines.
const galleryTitles = {
  "president-day":{tg:"Рӯзи Президенти Ҷумҳурии Тоҷикистон", ru:"День Президента Республики Таджикистан", en:"Day of the President of Tajikistan"},
  amonatbank:{tg:"Машваратҳо оид ба eKhizmat дар Амонатбонк", ru:"Консультации по eKhizmat в Амонатбанке", en:"Help with eKhizmat at Amonatbank"},
  "civil-registry":{tg:"Хизматҳои нави САҲШ дар eKhizmat", ru:"Новые услуги ЗАГС на eKhizmat", en:"New civil registry services"},
  "taj-tech":{tg:"Форуми TAJ-TECH 2026", ru:"Форум TAJ-TECH 2026", en:"TAJ-TECH 2026 forum"},
  inspection:{tg:"Талони электронии муоинаи техникӣ", ru:"Электронный талон техосмотра", en:"Digital vehicle inspection tickets"}
};
const galleryBriefs = {
  "president-day":{
    tg:"Дар рӯзи ҷашн ҳам метавонед ариза диҳед. Баррасӣ аз рӯзи кории навбатӣ оғоз мешавад.",
    ru:"Заявления принимают и в праздник. Их начнут рассматривать в ближайший рабочий день.",
    en:"You can apply on the holiday. Reviews start the next working day."
  },
  amonatbank:{
    tg:"Шарикон баррасӣ карданд, ки чӣ гуна бонк дар насби барнома ва пешниҳоди аризаҳо кумак карда метавонад.",
    ru:"Партнёры обсудили, как банк сможет помочь с установкой приложения и подачей заявлений.",
    en:"The partners discussed how bank staff could help people install the app and apply online."
  },
  "civil-registry":{
    tg:"Акнун барои сабти таваллуд, никоҳ, талоқ ва фавт онлайн ариза дода метавонед.",
    ru:"Теперь можно подать заявление на регистрацию рождения, брака, развода или смерти онлайн.",
    en:"You can now apply online to register a birth, marriage, divorce or death."
  },
  "taj-tech":{
    tg:"Меҳмонони форум бо кори портали eKhizmat ва барномаи мобилӣ шинос шуданд.",
    ru:"Гостям форума показали, как работают портал и мобильное приложение eKhizmat.",
    en:"Visitors saw the eKhizmat portal and mobile app in action at the forum."
  },
  inspection:{
    tg:"Аз 15 сентябр талонҳои навро танҳо тавассути eKhizmat мегиред.",
    ru:"С 15 сентября новые талоны можно получить только через eKhizmat.",
    en:"From 15 September, new tickets are available only through eKhizmat."
  },
  "mobile-app":{
    tg:"Аз телефон ариза диҳед, боҷ пардохт кунед ва ҳуҷҷатҳои электрониро нишон диҳед.",
    ru:"Подавайте заявления, оплачивайте пошлины и показывайте документы с телефона.",
    en:"Apply, pay fees and show digital documents from your phone."
  }
};
const icon = name => `<svg aria-hidden="true" focusable="false"><use href="/design-system/assets/icons.svg#i-${name}"/></svg>`;

// The story keeps its illustration and color as it moves through the gallery.
const scenes = {
  "president-day":["sky", "palace"],
  amonatbank:["teal", "account-help-support"],
  "civil-registry":["rose", "life-new-baby"],
  "taj-tech":["violet", "account-appointment"],
  inspection:["amber", "service-transport-roads"],
  "mobile-app":["blue", "account-qr-code"]
};
const scene = n => scenes[n.id] || ["slate", "account-messages"];
function artwork(n){
  const [,name] = scene(n);
  if(name==="palace") return '<span class="ns-palace" aria-hidden="true"></span>';
  return `<svg class="ekh-ill ns-art" aria-hidden="true"><use href="/design-system/assets/illustrations.svg#ill-${name}"/></svg>`;
}

export function initHomeNews(ctx){
  const grid = document.getElementById("newsGrid");
  if (!grid) return null;
  const { getLang, esc } = ctx;
  let feature = 0;
  const say = obj => esc(obj[getLang()] || obj.ru);
  const day = n => newsDay(n.date, getLang());
  const meta = n => `<span class="ns-meta"><span>${say(n.cat)}</span><time datetime="${n.date}">${day(n)}</time></span>`;
  const link = (n, content, type="") => `<a class="ns-link ${type}" data-route href="#/news/${n.id}">${content}</a>`;

  function render(){
    const [prev, next] = directions[getLang()];
    // Put the newest three in view, then continue outward in both directions.
    const slides = [stories[0], ...stories.filter((_,i) => i%2), ...stories.filter((_,i) => i && !(i%2)).reverse()];
    const nearby = step => slides[(feature+step+slides.length)%slides.length];
    const side = step => `<button type="button" class="ns-wing" data-turn="${step}"></button>`;
    grid.innerHTML = `<div class="ns-gallery">
      ${side(-1)}<div class="ns-focus" aria-live="polite" aria-atomic="true"></div>${side(1)}
      <div class="ns-gallery-nav">
        <button type="button" class="btn btn-sec" data-turn="-1">${icon("chev-l")}${prev}</button>
        <button type="button" class="btn btn-sec" data-turn="1">${next}${icon("chev-r")}</button>
      </div></div>`;
    const frame = grid.querySelector(".ns-gallery");
    const focus = frame.querySelector(".ns-focus");
    function turn(step){
      feature = slides.indexOf(nearby(step));
      const current = slides[feature];
      const heading = current.id === "president-day" ? say(current.t) : say(galleryTitles[current.id] || current.t);
      focus.innerHTML = link(current,
        `<div class="ns-cover" data-tone="${scene(current)[0]}">${meta(current)}<h3>${heading}</h3>${artwork(current)}</div>
         <p>${say(galleryBriefs[current.id] || current.s)}</p>`, "ns-hero");
      frame.querySelectorAll(".ns-wing").forEach(b => {
        const offset = Number(b.dataset.turn);
        const n = nearby(offset);
        const caption = (galleryTitles[n.id] || n.t)[getLang()];
        b.dataset.tone = scene(n)[0];
        b.innerHTML = `${artwork(n)}${meta(n)}<span class="ns-side-title">${esc(caption)}</span>`;
        b.setAttribute("aria-label", (offset < 0 ? prev : next) + " — " + caption);
      });
    }
    frame.querySelectorAll("[data-turn]").forEach(b => b.onclick = () => turn(Number(b.dataset.turn)));
    let start;
    frame.ontouchstart = e => { start = e.touches.length===1 ? e.touches[0] : null; };
    frame.ontouchend = e => {
      if(!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      if(Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)*1.5) turn(dx<0?1:-1);
      start = null;
    };
    turn(0);
  }

  render();
  let study;
  if (import.meta.env.DEV && new URLSearchParams(location.search).has("newsLayout")){
    import("./news-study.js").then(({ initNewsStudy }) => {
      study = initNewsStudy(grid, ctx, artwork);
    });
  }
  return { render(){ render(); study?.render(); } };
}

// Local design comparison, available on /citizen/?newsLayout=a through h.
// The landing page gallery stays mounted so its current slide survives comparison.
import "./news-study.css";
import { NEWS, newsDay } from "./news-data.js";

const stories = NEWS.slice(0, 6);
const labels = {
  tg:["Тарҳ", "Ҳозира", "Хабари асосӣ", "Аксҳо", "Тақвим", "Пешнамоиш", "Ба қафо", "Ба пеш"],
  ru:["Вариант", "Сейчас", "Главное", "Фотолента", "Календарь", "Обзор", "Назад", "Вперёд"],
  en:["Layout", "Current", "Lead story", "Photo strip", "Calendar", "Story picker", "Previous", "Next"]
};
// Short display headlines for long announcements. The articles keep their official titles.
const shortTitles = {
  amonatbank:{
    tg:"Кумак дар истифодаи eKhizmat дар филиалҳои Амонатбонк",
    ru:"Помощь с eKhizmat в отделениях Амонатбанка",
    en:"Help using eKhizmat at Amonatbank branches"
  },
  "civil-registry":{
    tg:"Хизматҳои нави сабти асноди ҳолати шаҳрвандӣ дар eKhizmat",
    ru:"Новые услуги ЗАГС на eKhizmat",
    en:"New civil registry services on eKhizmat"
  },
  inspection:{
    tg:"Аз 15 сентябр талони муоинаи техникӣ танҳо дар eKhizmat дастрас мешавад",
    ru:"С 15 сентября талоны техосмотра можно получить только на eKhizmat",
    en:"From 15 September, vehicle inspection tickets are available only on eKhizmat"
  }
};
const icon = name => `<svg aria-hidden="true" focusable="false"><use href="/design-system/assets/icons.svg#i-${name}"/></svg>`;
const variants = {
  tg:["Тасвирҳо","Нигористон","Мавзӯъҳо","Мухтасар"],
  ru:["Иллюстрации","Галерея","Темы","Кратко"],
  en:["Illustrated","Gallery","Topics","Brief"]
};
const rounds = [["a","b","c","d"],["e","f","g","h"]];
const layouts = ["current",...rounds.flat()];

export function initNewsStudy(grid, ctx, artwork){
  const { getLang, esc, t } = ctx;
  const section = grid.closest("#newsSect");
  const bar = document.createElement("div");
  bar.className = "ns-switch";
  bar.setAttribute("role","group");
  section.prepend(bar);
  const stage = document.createElement("div");
  stage.className = "ns-stage";
  grid.after(stage);
  const query = new URLSearchParams(location.search).get("newsLayout");
  let layout = layouts.includes(query) ? query : "a";
  let active = 0;
  let round = rounds[1].includes(layout) ? 1 : 0;
  let topic = 0, selected = 0;
  let observer;
  const say = obj => esc(obj[getLang()] || obj.ru);
  const title = n => say(shortTitles[n.id] || n.t);
  const day = n => newsDay(n.date, getLang());
  const photo = n => `<img class="ns-photo" src="${n.img}" width="1280" height="720" alt="">`;
  const meta = n => `<span class="ns-meta"><span>${say(n.cat)}</span><time datetime="${n.date}">${day(n)}</time></span>`;
  const headline = n => `<h3>${title(n)}</h3>`;
  const link = (n, content, type="") => `<a class="ns-link ${type}" data-route href="#/news/${n.id}">${content}</a>`;
  const card = (n, type) => link(n,photo(n) + `<div>${meta(n)}${headline(n)}</div>`, type);

  function lead(){
    return `<div class="ns-lead">${card(stories[0],"ns-main")}
      <div class="ns-stack">${stories.slice(1,4).map(n => card(n,"ns-small")).join("")}</div></div>`;
  }

  function strip(copy){
    stage.innerHTML = `<div class="ns-track">${stories.map(n => card(n,"ns-item")).join("")}</div>
      <div class="ns-controls"><div class="ns-progress" aria-hidden="true"><span></span></div>
        ${[-1,1].map((step,i)=>`<button type="button" class="btn btn-sec btn--icon" aria-label="${copy[i+6]}" data-shift="${step}">${icon(i ? "chev-r" : "chev-l")}</button>`).join("")}
      </div>`;
    const track = stage.querySelector(".ns-track");
    const [prev,next] = stage.querySelectorAll("[data-shift]");
    const thumb = stage.querySelector(".ns-progress span");
    function sync(){
      const {scrollLeft,scrollWidth,clientWidth} = track;
      prev.setAttribute("aria-disabled",scrollLeft <= 1);
      next.setAttribute("aria-disabled",scrollLeft + clientWidth >= scrollWidth - 1);
      thumb.style.width = 100 * clientWidth / scrollWidth + "%";
      thumb.style.transform = "translateX(" + 100 * scrollLeft / clientWidth + "%)";
    }
    for(const button of [prev,next]){
      button.onclick = e => {
        if(button.getAttribute("aria-disabled")==="true") return;
        const step = track.children[1].offsetLeft - track.children[0].offsetLeft;
        const count = Math.max(1,Math.round(track.clientWidth/step));
        const motion = e.detail && !matchMedia("(prefers-reduced-motion: reduce)").matches;
        track.scrollBy({left:step * count * Number(button.dataset.shift), behavior:motion?"smooth":"instant"});
      };
    }
    track.onscroll = sync;
    observer = new ResizeObserver(sync);
    observer.observe(track);
    sync();
  }

  function calendar(){
    const entries = stories.map(n => {
      const [d,name] = day(n).split(" ");
      const month = getLang()==="tg" ? name.replace(/и$/, "") : name;
      const date = `<time datetime="${n.date}" aria-label="${day(n)}"><b>${d.padStart(2,"0")}</b>${month}</time>`;
      const text = n.id === "president-day" ? title(n).replace(/^[^:]+: /, "") : title(n);
      return link(n,date + `<div><span class="ns-meta">${say(n.cat)}</span><h3>${text}</h3></div>`, "ns-date");
    });
    return `<div class="ns-calendar">${entries.join("")}</div>`;
  }

  function picker(){
    const items = stories.slice(0,4);
    stage.innerHTML = `<div class="ns-picker"><div class="ns-options">${items.map((n,i) =>
      `<div class="ns-option">
        <h3><button type="button" aria-controls="ns-panel-${i}" aria-expanded="${active===i}" aria-disabled="${active===i}">
          <span>${title(n)}</span>${icon("chev-d")}</button></h3>
        <div class="ns-panel" id="ns-panel-${i}" ${active===i?"":"hidden"}>
          ${photo(n)}${meta(n)}
          <p>${esc((n.s[getLang()] || n.s.ru).split(/(?<=[.!?])\s/)[0])}</p>
          <a data-route href="#/news/${n.id}" aria-label="${esc(t("news.more"))} — ${title(n)}">${esc(t("news.more"))}${icon("chev-r")}</a>
        </div>
      </div>`).join("")}</div></div>`;
    const options = stage.querySelectorAll(".ns-option");
    options.forEach((option,i) => {
      const button = option.querySelector("button");
      button.onclick = () => {
        if(i===active) return;
        const before = button.getBoundingClientRect().top;
        active = i;
        options.forEach((el,k) => {
          el.querySelector("button").setAttribute("aria-expanded",k===active);
          el.querySelector("button").setAttribute("aria-disabled",k===active);
          el.querySelector(".ns-panel").hidden = k!==active;
        });
        // Keep the tapped heading visible when the previous mobile panel folds.
        const top = button.getBoundingClientRect().top;
        const inset = (document.querySelector(".hdr")?.offsetHeight || 0) + 12;
        if(top < inset) window.scrollBy({top:top-Math.max(inset,Math.min(before,innerHeight/4)),behavior:"instant"});
      };
    });
  }

  function illustrated(){
    return `<div class="ns-illustrated">${stories.slice(0,3).map(n => link(n,
      `<div>${meta(n)}${headline(n)}</div>` + artwork(n), "ns-tile")
    ).join("")}</div>`;
  }

  function topics(){
    const tabs = {
      tg:["Навтарин", "Хизматҳо", "Рӯйдодҳо"],
      ru:["Последние", "Услуги", "События"],
      en:["Latest", "Services", "Events"]
    }[getLang()];
    const groups = [
      stories.slice(0,3),
      stories.filter(n => ["civil-registry","inspection","mobile-app"].includes(n.id)),
      stories.filter(n => ["president-day","amonatbank","taj-tech"].includes(n.id))
    ];
    stage.innerHTML = `<div class="ns-topics">
      <div class="ns-topics-nav" role="group" aria-labelledby="newsH">
        ${tabs.map(label=>`<button type="button">${label}${icon("chev-r")}</button>`).join("")}
      </div><div class="ns-topic-feed" aria-live="polite"></div></div>`;
    const buttons = stage.querySelectorAll(".ns-topics-nav button");
    function select(i){
      topic = i;
      buttons.forEach((btn,k)=>btn.setAttribute("aria-pressed",i===k));
      stage.querySelector(".ns-topic-feed").innerHTML = groups[i].map(n => link(n,
        `<div><time datetime="${n.date}">${day(n)}</time>${headline(n)}</div>${photo(n)}`,"ns-line")
      ).join("");
    }
    buttons.forEach((btn,i)=>btn.onclick=()=>select(i));
    select(topic);
  }

  function contactSheet(){
    stage.innerHTML = `<div class="ns-sheet">
      <div class="ns-brief" aria-live="polite"></div>
      <div class="ns-picks" role="group" aria-labelledby="newsH">
        ${stories.map(n=>`<button type="button" aria-label="${title(n)}" title="${title(n)}">${photo(n)}</button>`).join("")}
      </div></div>`;
    const picks = stage.querySelectorAll(".ns-picks button");
    function choose(i){
      selected = i;
      const n = stories[i];
      picks.forEach((btn,k)=>btn.setAttribute("aria-pressed",i===k));
      stage.querySelector(".ns-brief").innerHTML = link(n,meta(n) + headline(n) +
        `<span class="ns-read">${esc(t("news.more"))}${icon("chev-r")}</span>`);
    }
    picks.forEach((btn,i)=>btn.onclick=()=>choose(i));
    choose(selected);
  }

  function render(){
    observer?.disconnect();
    const copy = labels[getLang()];
    bar.setAttribute("aria-label",copy[0]);
    const names = round ? variants[getLang()] : copy.slice(2,6);
    const controls = ["current", ...rounds[round]];
    bar.innerHTML = controls.map((id,i) => {
      const name = i ? names[i-1] : copy[1];
      const code = i ? id.toUpperCase() : "";
      return `<button type="button" data-layout-id="${id}" aria-pressed="${id===layout}" aria-label="${code ? code+" · " : ""}${name}">${i ? code + `<span> · ${name}</span>` : name}</button>`;
    }).join("") + `<button type="button" class="ns-round" data-layout-id="${round?"a":"e"}">${round?"A–D":"E–H"}</button>`;
    grid.hidden = layout !== "current" && layout !== "f";
    stage.hidden = !grid.hidden;
    stage.replaceChildren();
    if(layout==="a") stage.innerHTML = lead();
    if(layout==="b") strip(copy);
    if(layout==="c") stage.innerHTML = calendar();
    if(layout==="d") picker();
    if(layout==="e") stage.innerHTML = illustrated();
    if(layout==="g") topics();
    if(layout==="h") contactSheet();
  }
  bar.onclick = e => {
    const button = e.target.closest("button");
    if(!button || button.dataset.layoutId===layout) return;
    layout = button.dataset.layoutId;
    if(layout!=="current") round = rounds[1].includes(layout) ? 1 : 0;
    const url = new URL(location.href);
    url.searchParams.set("newsLayout",layout);
    history.replaceState(history.state,"",url);
    render();
    bar.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  };
  render();
  const reveal = () => {
    if(section.getClientRects().length) bar.scrollIntoView({block:"start",behavior:"instant"});
  };
  window.addEventListener("popstate", () => requestAnimationFrame(reveal));
  document.fonts.ready.then(() => requestAnimationFrame(reveal));
  return {render};
}

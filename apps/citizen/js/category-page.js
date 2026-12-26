/* Citizen service catalogue. The registry keeps the official service names. */
import './category-page.css';
import { svcKey, typeWords, DOC_TYPES } from './service-page.js';

// Short names for browsing, keyed to the registry record: Russian, Tajik, extra search words.
// The full name and provider stay searchable.
const shortNames = {
  '1tncuox': ['Регистрация рождения', 'Бақайдгирии таваллуд', 'роды ребёнок малыш таваллуд'],
  peiukq: ['Регистрация брака', 'Бақайдгирии ақди никоҳ', 'свадьба жениться замуж тӯй'],
  spm566: ['Расторжение брака', 'Бекор кардани ақди никоҳ', 'развод талоқ'],
  '10kcl48': ['Регистрация усыновления или удочерения', 'Бақайдгирии фарзандхондӣ'],
  wiqkrp: ['Установление отцовства', 'Муқаррар намудани падарӣ'],
  cp9fhs: ['Регистрация смерти', 'Бақайдгирии вафот'],
  t1bxv5: ['Смена фамилии, имени или отчества', 'Иваз кардани насаб, ном ё номи падар'],
  '19g3eih': ['Справка о семейном положении', 'Маълумотнома оид ба вазъи оилавӣ'],
  '1na3j5u': ['Справка о выдаче дубликата или изменении записи', 'Маълумотнома дар бораи нусхаи дуюм ё тағйири сабт'],
  '12e4bw1': ['Справка о наличии или отсутствии записи ЗАГС', 'Маълумотнома дар бораи мавҷуд будан ё набудани сабти САҲШ'],
  ylu0rj: ['Заключение о восстановлении записи ЗАГС', 'Хулоса дар бораи барқарор кардани сабти САҲШ'],
  '187d2o5': ['Заключение об исправлении записи ЗАГС', 'Хулоса дар бораи ислоҳи сабти САҲШ'],
  '1j04qyt': ['Заключение об имени ребёнка', 'Хулоса дар бораи номгузории кӯдак'],
  '1g334et': ['Заключение о фамилии, имени и отчестве', 'Хулоса дар бораи насаб, ном ва номи падар'],
  txgd9e: ['Справка о составе семьи', 'Маълумотнома дар бораи ҳайати оила'],
  brcm35: ['Подтверждение подлинности справки о семейном положении', 'Тасдиқи аслияти маълумотнома оид ба вазъи оилавӣ'],
  h7a86k: ['Свидетельство на долю в общем имуществе супругов', 'Шаҳодатномаи ҳуқуқ ба ҳиссаи молу мулки муштараки зану шавҳар'],
  '1q6676v': ['Аттестат о начальном образовании','Аттестати таҳсилоти умумии асосӣ'],
  '4h5py3': ['Аттестат о среднем общем образовании','Аттестати таҳсилоти миёнаи умумӣ'],
  pbr460: ['Диплом бакалавра, специалиста или магистра','Дипломи бакалавр, мутахассис ё магистр'],
  '12o8mnj': ['Документ о повышении квалификации или переподготовке','Ҳуҷҷат дар бораи такмили ихтисос ё бозомӯзӣ'],
  '1kxlbyu': ['Свидетельство о профессии','Шаҳодатнома дар бораи касб'],
  '1vdu1mt': ['Регистрация на вступительные экзамены','Бақайдгирӣ барои имтиҳонҳои дохилшавӣ'],
  vr7txo: ['Изменение выбора или данных абитуриента, участие в перераспределении','Тағйири интихоб ё маълумоти довталаб, иштирок дар тақсимоти такрорӣ'],
  '1f495z': ['Допуск ко второму туру для пропустивших первый тур','Иҷозати иштирок дар даври дуюм барои онҳое, ки дар даври аввал иштирок накарданд'],
  hv5a1g: ['Справка о результатах вступительных экзаменов','Маълумотнома дар бораи натиҷаҳои имтиҳонҳои дохилшавӣ'],
  wu4d8w: ['Определение равноценности иностранного документа об образовании','Муайян кардани баробарарзишии ҳуҷҷати таҳсилоти хориҷӣ'],
  f61k4i: ['Признание иностранного документа об образовании (нострификация)','Эътирофи ҳуҷҷати таҳсилоти давлати хориҷӣ'],
  '1x9wtn0': ['Признание учёной степени, полученной за рубежом','Эътирофи дараҷаи илмии дар хориҷ гирифташуда'],
  '13xhuhg': ['Диплом об учёной степени','Дипломи дараҷаи илмӣ'],
  '1dhxdpu': ['Электронная копия диссертации','Нусхаи электронии диссертатсия'],
  n0g2pf: ['Электронная копия автореферата','Нусхаи электронии автореферат'],
  '1gyyh80': ['Справка «Антиплагиат»','Маълумотномаи «Антиплагиат»'],
  '4pw51r': ['Заключение по проверке аттестационного дела соискателя','Хулосаи экспертизаи парванда барои дараҷаи илмӣ'],
  vbvshv: ['Заключение по рассмотрению аттестационного дела соискателя','Хулосаи экспертизаи парванда барои унвони илмӣ'],
  qg0n9j: ['Экспертное заключение о создании диссертационного совета','Хулоса дар бораи таъсиси шурои диссертатсионӣ'],
  njb0c8: ['Экспертиза и регистрация научных рецензируемых журналов','Экспертиза ва бақайдгирии маҷаллаҳои илмии тақризшаванда'],
  '1nkk95e': ['Свидетельство об учёной степени','Шаҳодатномаи унвони илмӣ'],
  '16ji6bh': ['Подтверждение публикации объявления о защите диссертации','Тасдиқи нашри эълони ҳимояи диссертатсия'],
  '17ot8rd': ['Подтверждение регистрации кандидатской или докторской диссертации','Тасдиқи бақайдгирии рисолаи номзадӣ ё докторӣ'],
  '1yw1ktx': ['Сертификат об окончании краткосрочных курсов','Сертификати хатми курсҳои кӯтоҳмуддат'],
  yxhxz6: ['Заключение по тексту учебников','Хулоса ба матни китобҳои дарсӣ']
};
const copy = {
  ru: {
    categories:'Категории',
    eduLinks:['Результаты экзаменов','Диплом о высшем образовании','Антиплагиат'],
    clear:'Сбросить поиск и фильтры', search:'Поиск услуг', popular:'Часто ищут'
  },
  tg: {
    categories:'Бахшҳо',
    eduLinks:['Натиҷаҳои имтиҳонҳо','Дипломи таҳсилоти олӣ','Антиплагиат'],
    clear:'Тоза кардани ҷустуҷӯ ва филтрҳо', search:'Ҷустуҷӯ', popular:'Бештар меҷӯянд'
  },
  en: {
    categories:'Categories',
    eduLinks:['Exam results','University diploma','Plagiarism check'],
    clear:'Reset search and filters', search:'Find a service', popular:'Popular searches'
  }
};
// The main drawing and its smaller companion use the same palette as the
// category's icon. Titles, leads, counts and fees come from the app.
const scenes = {
  docs:['document-passport','document-id-card'],
  family:['life-new-baby','service-marriage'],
  visas:['service-travel-migration','document-passport'],
  transport:['life-moving-city','document-driving-licence'],
  roads:['service-transport-roads','document-permit-licence'],
  land:['service-housing-utilities','service-land-addresses'],
  building:['document-permit-licence','service-housing-utilities'],
  utilities:['service-electricity','service-water'],
  health:['service-health','account-my-applications'],
  edu:['service-education','service-school'],
  labor:['life-job-search','service-pension'],
  tax:['service-taxes','account-payments'],
  trade:['service-business-trade','document-permit-licence'],
  finance:['account-payments','account-security'],
  customs:['document-permit-licence','service-travel-migration'],
  justice:['service-courts-justice','account-e-signature'],
  ip:['document-certificate','account-security'],
  telecom:['account-messages','account-qr-code'],
  culture:['service-hospitality','service-travel-migration'],
  agro:['service-business-trade','service-water'],
  ecology:['service-water','service-land-addresses'],
  subsoil:['service-transport-roads','service-land-addresses'],
  safety:['service-emergency','service-police'],
  standards:['document-permit-licence','document-certificate'],
  // guest sections
  gov:['account-appointment','document-id-card'],
  consult:['account-help-support','account-appointment'],
  help:['account-messages','account-help-support']
};
const icon = id => `<svg aria-hidden="true"><use href="/design-system/assets/icons.svg#i-${id}"/></svg>`;
const $ = selector => document.querySelector(selector);
const normalize = str => str.toLowerCase().replaceAll('ё','е');

// Give the cost once when every service has the same fee status.
const ruForms = new Intl.PluralRules('ru');
function serviceCount(lang, n, fee){
  if (lang === 'ru'){
    const form = ruForms.select(n);
    const noun = {one:'услуга', few:'услуги', many:'услуг'}[form];
    const adjective = fee === 'paid' ? {one:'платная',few:'платные',many:'платных'} : {one:'бесплатная',few:'бесплатные',many:'бесплатных'};
    return fee ? `${n} ${adjective[form]} ${noun}` : `${n} ${noun}`;
  }
  if (lang === 'tg') return n + ' ' + ({paid:'хизматрасонии музднок', free:'хизматрасонии ройгон'}[fee] || 'хизматрасонӣ');
  return [n, fee, n === 1 ? 'service' : 'services'].filter(x => x != null).join(' ');
}

export function initCategoryPage({esc, t, svcName, svcOrg, openCat, groups, icons, tones, onFilter}){
  const page = $('.catpage'), input = $('#cpSearch'), cost = $('#cpPay'), type = $('#cpType');
  const popular = $('#cpPills'), filterControl = $('#cpFilters'), typeControl = $('#cpTypes');
  let lang, c, entries, section, account, sharedFee;

  input.addEventListener('input', filter);
  cost.addEventListener('change', () => onFilter({pay:cost.value}));
  type.addEventListener('change', () => onFilter({doc:type.value}));
  $('#cpList').addEventListener('click', e => {
    const toggle = e.target.closest('.svc-group__toggle');
    if (!toggle) return;
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    toggle.closest('.svc-group').classList.toggle('is-collapsed', open);
  });
  $('#cpEmpty button').onclick = () => {
    input.value = '';
    onFilter({pay:'all', doc:'all'});
    input.focus();
  };
  function paintHeader(g){
    $('#cpTitle').textContent = g.label[lang];
    const text = $('.cp-copy p');
    text.textContent = g.lead?.[lang] || '';
    text.hidden = !g.lead;
    const tone = (tones[section] || 't-gray').slice(2);
    page.style.setProperty('--category-wash', `var(--h-${tone}-bg)`);
    page.style.setProperty('--category-accent', `var(--ic-${tone})`);
    page.style.setProperty('--category-ink', `var(--h-${tone}-fg)`);
    $('.cp-scene').innerHTML = scenes[section].map(name =>
      `<svg class="ekh-ill" focusable="false"><use href="/design-system/assets/illustrations.svg#ill-${name}"/></svg>`
    ).join('');
  }
  function navigation(){
    const nav = $('.cp-index'), kept = $('.cp-links')?.scrollTop || 0;
    nav.setAttribute('aria-label', c.categories);
    nav.innerHTML = `<h2>${c.categories}</h2><div class="cp-links">${groups().map(g =>
      `<button class="cp-link" type="button" data-cat="${g.id}"${g.id === section ? ' aria-current="page"' : ''}>
        <span class="tile ${tones[g.id] || 't-gray'}"><svg aria-hidden="true"><use href="/design-system/assets/icons.svg#${icons[g.id] || 'i-cat-other'}"/></svg></span>
        <span>${esc(g.label[lang])}</span>
      </button>`).join('')}</div>
      <label class="ekh-filter"><span class="ekh-filter__label">${c.categories}</span>
      <span class="ekh-filter__field"><select>${groups().map(g =>
        `<option value="${g.id}"${g.id === section ? ' selected' : ''}>${esc(g.label[lang])}</option>`).join('')}</select>${icon('chev-d')}</span></label>`;
    nav.querySelector('select').onchange = e => openCat(e.target.value);
    $('.cp-links').scrollTop = kept;
    // The router shows the screen and returns to the top after this; measure then.
    requestAnimationFrame(() => { fitNavigation(); revealCurrent(); });
  }
  // Under the banner, the end of the list sits below the window until the page scrolls.
  function fitNavigation(){
    const list = $('.cp-links');
    if (!list?.offsetParent) return;
    const below = Math.max(0, Math.round(list.getBoundingClientRect().bottom - innerHeight));
    list.style.setProperty('--cp-below', below + 'px');
    list.style.setProperty('--cp-above', Math.min(list.scrollTop, 24) + 'px');
  }
  $('.cp-index').addEventListener('scroll', fitNavigation, {passive:true, capture:true});
  addEventListener('scroll', fitNavigation, {passive:true});
  addEventListener('resize', fitNavigation);
  // Bring the open category into the part of the list on screen, without moving the page.
  function revealCurrent(){
    const list = $('.cp-links'), link = list.querySelector('[aria-current]');
    if (!link.offsetParent) return;
    const box = link.getBoundingClientRect(), frame = list.getBoundingClientRect();
    const bottom = Math.min(frame.bottom, innerHeight);
    if (box.top < frame.top || box.bottom > bottom - box.height) list.scrollTop += (box.top + box.bottom - frame.top - bottom) / 2;
  }
  // Registry links open the service overview. Guest actions stay on their own flows.
  function serviceLink({it, key, name, quickName}, shortcut = false){
    const cls = shortcut ? 'popular-card' : 'svc-row';
    const title = esc(svcName(it));
    const content = shortcut
      ? `<span>${esc(quickName || name)}</span>`
      : `<span class="tt"><b title="${title}">${esc(name)}</b></span>`;
    const attrs = `class="${cls}"` + (shortcut ? ` title="${title}"` : '');
    if (it[5]){
      const action = it[5] === 'guest-appointment' ? 'data-go="guestService"' : 'data-toast="toast.demo"';
      return `<button ${attrs} type="button" ${action}>${content}</button>`;
    }
    return `<a ${attrs} href="#/service/${encodeURIComponent(section)}/${key}" data-route>${content}</a>`;
  }
  // The document types this category has, the most common here first and «Другое» last.
  // Equal counts keep the catalogue's order.
  function paintTypes(doc){
    const count = {};
    for (const r of entries) count[r.doc] = (count[r.doc] || 0) + 1;
    typeControl.hidden = Object.keys(count).length < 2 && doc === 'all';
    type.innerHTML = `<option value="all">${esc(t('cp.f.all'))}</option>` + DOC_TYPES
      .filter(({id}) => count[id] || id === doc)
      .sort((a,b) => (a.id === 'other') - (b.id === 'other') || (count[b.id] || 0) - (count[a.id] || 0))
      .map(({id, ...label}) => `<option value="${id}">${esc(label[lang])}</option>`).join('');
    type.value = doc;
  }
  function show(g, language, audience, curated, {pay, doc}){
    if (section !== g.id || account !== audience) input.value = '';
    section = g.id;
    account = audience;
    lang = language;
    c = copy[lang];
    cost.value = pay;
    paintHeader(g);
    $('#cpEmpty button').textContent = c.clear;
    input.placeholder = c.search;
    const quickKeys = account === 'person' && {family:['1tncuox','peiukq','txgd9e'], edu:['hv5a1g','pbr460','1gyyh80']}[section];
    const shortLabels = new Map(curated.map(hit => [hit.it,hit.label]));
    entries = g.subs.flatMap(s => s.items.map(it => {
      const key = svcKey(it);
      const alias = shortNames[key];
      const name = alias && lang !== 'en' ? alias[lang === 'tg' ? 1 : 0] : svcName(it);
      const heading = s.label?.[lang] || svcOrg(it);
      const quickName = section === 'edu' && quickKeys ? c.eduLinks[quickKeys.indexOf(key)] : shortLabels.get(it);
      const hay = normalize([name,heading,svcName(it),svcOrg(it),alias?.[2],quickName,typeWords(it)].join(' '));
      return {it, key, name, heading, hay, quickName, doc:DOC_TYPES[it[8]]?.id, fee:it[2] & 4 ? 'paid' : 'free'};
    }));
    const fees = new Set(entries.map(r => r.fee));
    sharedFee = fees.size === 1 ? [...fees][0] : null;
    const picks = quickKeys ? quickKeys.map(key => entries.find(r => r.key === key))
      : curated.map(hit => entries.find(r => r.it === hit.it));
    const shortcuts = [...new Set([...picks.filter(Boolean),...entries.slice().sort((a,b) => a.name.length - b.name.length)])].slice(0,3);
    popular.innerHTML = `<span class="popular-services__label">${c.popular}</span><div class="popular-services__grid">` +
      shortcuts.map(row => serviceLink(row, true)).join('') + '</div>';
    navigation();
    paintTypes(doc);
    filter();
  }
  function filter(){
    const query = normalize(input.value.trim()).split(/\s+/);
    const filtered = !!query[0] || cost.value !== 'all' || type.value !== 'all';
    const rows = entries.filter(r => (cost.value === 'all' || cost.value === r.fee) && (type.value === 'all' || type.value === r.doc) && query.every(word => r.hay.includes(word)));
    const n = rows.length;
    const groups = new Map();
    for (const row of rows){
      if (!groups.has(row.heading)) groups.set(row.heading,[]);
      groups.get(row.heading).push(row);
    }
    // A filter leaves the shortcuts in place, so its own control does not move under the pointer.
    popular.hidden = !!query[0];
    for (const [control, select] of [[typeControl, type], [filterControl, cost]]){
      control.classList.toggle('is-set', select.value !== 'all');
      select.previousElementSibling.textContent = select.selectedOptions[0]?.text || '';
    }
    // A bookmarked filter must remain clearable, even if it has no matches.
    filterControl.hidden = !!sharedFee && cost.value === 'all';
    $('#cpCount').textContent = filtered ? t('cp.found').replace('{n}', n) : serviceCount(lang, n, sharedFee);
    const blocks = [...groups].map(([heading,items]) =>
      `<section class="svc-group">
        <h2><button type="button" class="svc-group__toggle" aria-expanded="true">
          <span>${esc(heading)}</span>
          <svg class="svc-group__chev" aria-hidden="true"><use href="/design-system/assets/icons.svg#i-chev-d"/></svg>
        </button></h2>
        <div class="rows">${items.map(row => serviceLink(row)).join('')}</div>
      </section>`);
    $('#cpList').innerHTML = blocks.join('');
    $('#cpEmpty').hidden = !!n;
  }
  return {show};
}

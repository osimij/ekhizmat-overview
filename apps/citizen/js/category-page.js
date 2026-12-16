/* Citizen service catalogue. The registry keeps the official service names. */
import './category-page.css';
import { svcKey } from './service-page.js';

const family = {
  '1tncuox': [0, 'Регистрация рождения', 'Бақайдгирии таваллуд', 'роды ребёнок малыш таваллуд'],
  peiukq: [0, 'Регистрация брака', 'Бақайдгирии ақди никоҳ', 'свадьба жениться замуж тӯй'],
  spm566: [0, 'Расторжение брака', 'Бекор кардани ақди никоҳ', 'развод талоқ'],
  '10kcl48': [0, 'Регистрация усыновления или удочерения', 'Бақайдгирии фарзандхондӣ'],
  wiqkrp: [0, 'Установление отцовства', 'Муқаррар намудани падарӣ'],
  cp9fhs: [0, 'Регистрация смерти', 'Бақайдгирии вафот'],
  t1bxv5: [1, 'Смена фамилии, имени или отчества', 'Иваз кардани насаб, ном ё номи падар'],
  '19g3eih': [1, 'Справка о семейном положении', 'Маълумотнома оид ба вазъи оилавӣ'],
  '1na3j5u': [1, 'Справка о выдаче дубликата или изменении записи', 'Маълумотнома дар бораи нусхаи дуюм ё тағйири сабт'],
  '12e4bw1': [1, 'Справка о наличии или отсутствии записи ЗАГС', 'Маълумотнома дар бораи мавҷуд будан ё набудани сабти САҲШ'],
  ylu0rj: [1, 'Заключение о восстановлении записи ЗАГС', 'Хулоса дар бораи барқарор кардани сабти САҲШ'],
  '187d2o5': [1, 'Заключение об исправлении записи ЗАГС', 'Хулоса дар бораи ислоҳи сабти САҲШ'],
  '1j04qyt': [2, 'Заключение об имени ребёнка', 'Хулоса дар бораи номгузории кӯдак'],
  '1g334et': [2, 'Заключение о фамилии, имени и отчестве', 'Хулоса дар бораи насаб, ном ва номи падар'],
  txgd9e: [3, 'Справка о составе семьи', 'Маълумотнома дар бораи ҳайати оила'],
  brcm35: [4, 'Подтверждение подлинности справки о семейном положении', 'Тасдиқи аслияти маълумотнома оид ба вазъи оилавӣ'],
  h7a86k: [5, 'Свидетельство на долю в общем имуществе супругов', 'Шаҳодатномаи ҳуқуқ ба ҳиссаи молу мулки муштараки зану шавҳар']
};
// Keep each service keyed to its registry record. The full name and provider
// stay searchable even where we use a short label for browsing.
const education = {
  '1q6676v':[0,'Аттестат о начальном образовании','Аттестати таҳсилоти умумии асосӣ'],
  '4h5py3':[0,'Аттестат о среднем общем образовании','Аттестати таҳсилоти миёнаи умумӣ'],
  pbr460:[0,'Диплом бакалавра, специалиста или магистра','Дипломи бакалавр, мутахассис ё магистр'],
  '12o8mnj':[0,'Документ о повышении квалификации или переподготовке','Ҳуҷҷат дар бораи такмили ихтисос ё бозомӯзӣ'],
  '1kxlbyu':[0,'Свидетельство о профессии','Шаҳодатнома дар бораи касб'],
  '1vdu1mt':[1,'Регистрация на вступительные экзамены','Бақайдгирӣ барои имтиҳонҳои дохилшавӣ'],
  vr7txo:[1,'Изменение выбора или данных абитуриента, участие в перераспределении','Тағйири интихоб ё маълумоти довталаб, иштирок дар тақсимоти такрорӣ'],
  '1f495z':[1,'Допуск ко второму туру для пропустивших первый тур','Иҷозати иштирок дар даври дуюм барои онҳое, ки дар даври аввал иштирок накарданд'],
  hv5a1g:[1,'Справка о результатах вступительных экзаменов','Маълумотнома дар бораи натиҷаҳои имтиҳонҳои дохилшавӣ'],
  wu4d8w:[2,'Определение равноценности иностранного документа об образовании','Муайян кардани баробарарзишии ҳуҷҷати таҳсилоти хориҷӣ'],
  f61k4i:[2,'Признание иностранного документа об образовании (нострификация)','Эътирофи ҳуҷҷати таҳсилоти давлати хориҷӣ'],
  '1x9wtn0':[3,'Признание учёной степени, полученной за рубежом','Эътирофи дараҷаи илмии дар хориҷ гирифташуда'],
  '13xhuhg':[3,'Диплом об учёной степени','Дипломи дараҷаи илмӣ'],
  '1dhxdpu':[3,'Электронная копия диссертации','Нусхаи электронии диссертатсия'],
  n0g2pf:[3,'Электронная копия автореферата','Нусхаи электронии автореферат'],
  '1gyyh80':[3,'Справка «Антиплагиат»','Маълумотномаи «Антиплагиат»'],
  '4pw51r':[3,'Заключение по проверке аттестационного дела соискателя','Хулосаи экспертизаи парванда барои дараҷаи илмӣ'],
  vbvshv:[3,'Заключение по рассмотрению аттестационного дела соискателя','Хулосаи экспертизаи парванда барои унвони илмӣ'],
  qg0n9j:[3,'Экспертное заключение о создании диссертационного совета','Хулоса дар бораи таъсиси шурои диссертатсионӣ'],
  njb0c8:[3,'Экспертиза и регистрация научных рецензируемых журналов','Экспертиза ва бақайдгирии маҷаллаҳои илмии тақризшаванда'],
  '1nkk95e':[3,'Свидетельство об учёной степени','Шаҳодатномаи унвони илмӣ'],
  '16ji6bh':[3,'Подтверждение публикации объявления о защите диссертации','Тасдиқи нашри эълони ҳимояи диссертатсия'],
  '17ot8rd':[4,'Подтверждение регистрации кандидатской или докторской диссертации','Тасдиқи бақайдгирии рисолаи номзадӣ ё докторӣ'],
  '1yw1ktx':[5,'Сертификат об окончании краткосрочных курсов','Сертификати хатми курсҳои кӯтоҳмуддат'],
  yxhxz6:[6,'Заключение по тексту учебников','Хулоса ба матни китобҳои дарсӣ']
};
const copy = {
  ru: {
    categories:'Категории',
    eduGroups:['Школы, колледжи и вузы','Национальный центр тестирования','Агентство по надзору в сфере образования и науки','Высшая аттестационная комиссия','Национальный патентно-информационный центр','Комитет по начальному и среднему профессиональному образованию','Комитет по языку и терминологии'],
    eduLinks:['Результаты экзаменов','Диплом о высшем образовании','Антиплагиат'],
    clear:'Сбросить поиск и фильтр', search:'Поиск услуг', popular:'Часто ищут',
    headings:['ЗАГС · Регистрация', 'ЗАГС · Справки и записи', 'Комитет по языку и терминологии', 'Джамоаты и отделы соцзащиты', 'Министерство юстиции', 'Нотариальные конторы']
  },
  tg: {
    categories:'Бахшҳо',
    eduGroups:['Мактабҳо, коллеҷҳо ва донишгоҳҳо','Маркази миллии тестӣ','Агентии назорат дар соҳаи маориф ва илм','Комиссияи олии аттестатсионӣ','Маркази миллии патенту иттилоот','Кумитаи таҳсилоти ибтидоӣ ва миёнаи касбӣ','Кумитаи забон ва истилоҳот'],
    eduLinks:['Натиҷаҳои имтиҳонҳо','Дипломи таҳсилоти олӣ','Антиплагиат'],
    clear:'Тоза кардани ҷустуҷӯ ва филтр', search:'Ҷустуҷӯ', popular:'Бештар меҷӯянд',
    headings:['САҲШ · Бақайдгирӣ', 'САҲШ · Маълумотномаҳо ва сабтҳо', 'Кумитаи забон ва истилоҳот', 'Ҷамоатҳо ва бахшҳои ҳифзи иҷтимоӣ', 'Вазорати адлия', 'Идораҳои нотариалӣ']
  },
  en: {
    categories:'Categories',
    eduGroups:['Schools, colleges and universities','National Testing Centre','Agency for Supervision in Education and Science','Higher Attestation Commission','National Patent Information Centre','Committee for Primary and Secondary Vocational Education','Language and Terminology Committee'],
    eduLinks:['Exam results','University diploma','Plagiarism check'],
    clear:'Reset search and filter', search:'Find a service', popular:'Popular searches',
    headings:['Civil registry · Registration', 'Civil registry · Certificates and records', 'Language and Terminology Committee', 'Local councils and social protection offices', 'Ministry of Justice', 'Notary offices']
  }
};
// The main drawing and its smaller companion use the same palette as the
// category on the home screen. Titles, counts and fees come from the app.
const scenes = {
  family:['life-new-baby','service-marriage'],
  docs:['document-passport','document-id-card'],
  edu:['service-education','service-school'],
  health:['service-health','account-my-applications'],
  tax:['service-taxes','account-payments'],
  justice:['service-courts-justice','account-e-signature'],
  certs:['document-certificate','account-my-documents'],
  transport:['life-moving-city','document-driving-licence'],
  land:['service-housing-utilities','service-land-addresses'],
  culture:['service-hospitality','service-travel-migration'],
  gov:['document-permit-licence','account-e-signature'],
  other:['account-my-documents','account-my-applications'],
  license:['document-permit-licence','service-business-trade'],
  accred:['document-id-card','document-certificate'],
  consult:['account-help-support','account-appointment'],
  help:['account-messages','account-help-support'],
  centers:['account-appointment','document-id-card']
};
const leads = {
  family:['Регистрация рождения и брака, смена фамилии и справки о семье', 'Бақайдгирии таваллуд ва никоҳ, ивази насаб ва маълумотномаҳо дар бораи оила', 'Birth and marriage registration, name changes and family certificates'],
  docs:['Паспорта, визы, гражданство и регистрация по месту жительства', 'Шиноснома, раводид, шаҳрвандӣ ва бақайдгирӣ дар ҷойи истиқомат', 'Passports, visas, citizenship and residence registration'],
  edu:['Аттестаты, дипломы, результаты экзаменов и признание документов об образовании', 'Аттестатҳо, дипломҳо, натиҷаҳои имтиҳонҳо ва эътирофи ҳуҷҷатҳои таҳсилот', 'School certificates, diplomas, exam results and recognition of qualifications'],
  health:['Медицинские справки, заключения и лицензии для врачей и фармацевтов', 'Маълумотномаҳои тиббӣ, хулосаҳо ва иҷозатномаҳо барои табибон ва дорусозон', 'Medical certificates, assessments and licences for doctors and pharmacists'],
  tax:['Налоговые уведомления, справки о задолженности и патенты', 'Огоҳиномаҳои андоз, маълумотномаҳо дар бораи қарз ва патентҳо', 'Tax notices, debt certificates and patents'],
  justice:['Доверенности, заверение документов, апостиль и легализация', 'Ваколатномаҳо, тасдиқи ҳуҷҷатҳо, апостил ва қонунигардонӣ', 'Powers of attorney, document certification, apostilles and legalisation'],
  certs:['Справки о месте жительства, несудимости и страховом стаже', 'Маълумотномаҳо аз ҷойи истиқомат, дар бораи надоштани доғи судӣ ва собиқаи суғуртавӣ', 'Proof of residence, criminal record and insurance history certificates'],
  transport:['Регистрация транспорта, номерные знаки, техосмотр и разрешения на перевозки', 'Бақайдгирии нақлиёт, рақамҳои давлатӣ, муоинаи техникӣ ва иҷозати ҳамлу нақл', 'Vehicle registration, licence plates, inspections and transport permits'],
  land:['Земельные участки, регистрация прав на недвижимость и разрешения на строительство', 'Қитъаҳои замин, бақайдгирии ҳуқуқ ба амволи ғайриманқул ва иҷозати сохтмон', 'Land plots, property rights and building permits'],
  culture:['Билеты на выставки, библиотечные услуги и регистрация авторских прав', 'Чиптаҳои намоишгоҳ, хизматҳои китобхона ва бақайдгирии ҳуқуқи муаллиф', 'Exhibition tickets, library services and copyright registration'],
  gov:['Таможенные документы, разрешения на ввоз и вывоз товаров, экспертные заключения', 'Ҳуҷҷатҳои гумрукӣ, иҷозати воридоту содироти мол ва хулосаҳои ташхисӣ', 'Customs documents, import and export permits and expert assessments'],
  other:['Разрешения на рекламу, оценка имущества и другие услуги', 'Иҷозати реклама, арзёбии молу мулк ва дигар хизматҳо', 'Advertising permits, property valuation and other services'],
  license:['Лицензии на ведение бизнеса, разрешения и сертификаты качества', 'Иҷозатномаҳо барои фаъолияти соҳибкорӣ, иҷозатҳо ва сертификатҳои сифат', 'Business licences, permits and quality certificates'],
  accred:['Аккредитация и регистрационные карточки сотрудников представительств', 'Аккредитатсия ва кортҳои бақайдгирии кормандони намояндагиҳо', 'Accreditation and registration cards for representative office staff'],
  bizEdu:['Лицензирование, аккредитация и аттестация учебных заведений','Иҷозатномадиҳӣ, аккредитатсия ва аттестатсияи муассисаҳои таълимӣ','Licensing and accreditation for educational institutions'],
  bizHealth:['Лицензии, санитарные заключения и разрешения на ввоз лекарств','Иҷозатномаҳо, хулосаҳои санитарӣ ва иҷозати воридоти доруворӣ','Licences, sanitary assessments and medicine import permits'],
  bizCerts:['Статистические коды и архивные справки','Рамзҳои оморӣ ва маълумотномаҳои бойгонӣ','Statistical codes and archive certificates']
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

export function initCategoryPage({esc, t, svcName, svcOrg, openCat, tones, onPayChange}){
  const page = $('.catpage'), input = $('#cpSearch'), cost = $('#cpPay');
  const popular = $('#cpPills'), filterControl = $('#cpFilters');
  let lang, c, entries, section, account, sharedFee;

  input.addEventListener('input', filter);
  cost.addEventListener('change', () => onPayChange(cost.value));
  $('#cpList').addEventListener('click', e => {
    const toggle = e.target.closest('.svc-group__toggle');
    if (!toggle) return;
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    toggle.closest('.svc-group').classList.toggle('is-collapsed', open);
  });
  $('#cpEmpty button').onclick = () => {
    input.value = '';
    onPayChange('all');
    input.focus();
  };
  function paintHeader(){
    const guest = account === 'guest';
    const key = guest && section === 'gov' ? 'centers' : section;
    const bizLead = account === 'biz' && {edu:'bizEdu', health:'bizHealth', certs:'bizCerts'}[section];
    const text = $('.cp-copy p');
    text.textContent = guest ? '' : leads[bizLead || key]?.[{ru:0,tg:1,en:2}[lang]] || '';
    text.hidden = !text.textContent;
    const tone = (tones[section] || 't-gray').slice(2);
    page.style.setProperty('--category-wash', `var(--h-${tone}-bg)`);
    page.style.setProperty('--category-accent', `var(--ic-${tone})`);
    page.style.setProperty('--category-ink', `var(--h-${tone}-fg)`);
    $('.cp-scene').innerHTML = (scenes[key] || scenes.other).map(name =>
      `<svg class="ekh-ill" focusable="false"><use href="/design-system/assets/illustrations.svg#ill-${name}"/></svg>`
    ).join('');
  }
  function navigation(){
    const nav = $('.cp-index');
    const cats = [...document.querySelectorAll('#cats [data-cat]')];
    nav.setAttribute('aria-label', c.categories);
    nav.innerHTML = `<h2>${c.categories}</h2><div class="cp-links"></div>
      <label class="ekh-filter"><span class="ekh-filter__label">${c.categories}</span>
      <span class="ekh-filter__field"><select></select>${icon('chev-d')}</span></label>`;
    const select = nav.querySelector('select');
    for (const cat of cats){
      const link = cat.cloneNode(true), id = cat.dataset.cat;
      link.className = 'cp-link';
      if (id === section) link.setAttribute('aria-current','page');
      nav.querySelector('.cp-links').append(link);
      select.add(new Option(cat.textContent.trim(), id, false, id === section));
    }
    select.onchange = () => openCat(select.value);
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
  function show(g, language, audience, curated, pay){
    if (section !== g.id || account !== audience) input.value = '';
    section = g.id;
    account = audience;
    lang = language;
    c = copy[lang];
    cost.value = pay;
    $('#cpTitle').textContent = section === 'other' ? t('cats.more') : g.label[lang];
    paintHeader();
    $('#cpEmpty button').textContent = c.clear;
    input.placeholder = c.search;
    const labels = account === 'person' && {family, edu:education}[section];
    const headings = section === 'edu' ? c.eduGroups : c.headings;
    const quickKeys = labels && (section === 'edu' ? ['hv5a1g','pbr460','1gyyh80'] : ['1tncuox','peiukq','txgd9e']);
    const shortLabels = new Map(curated.map(hit => [hit.it,hit.label]));
    entries = g.subs.flatMap(s => s.items.map(it => {
      const key = svcKey(it);
      const alias = labels?.[key];
      const name = alias ? alias[lang === 'tg' ? 2 : 1] : svcName(it);
      const heading = alias ? headings[alias[0]] : [s.label?.[lang],svcOrg(it)].filter(Boolean).join(' · ');
      const quickName = section === 'edu' && quickKeys ? c.eduLinks[quickKeys.indexOf(key)] : shortLabels.get(it);
      const hay = normalize([name,heading,svcName(it),svcOrg(it),alias?.[3],quickName].join(' '));
      return {it, key, name, heading, hay, quickName, fee:it[2] & 4 ? 'paid' : 'free', group:alias ? alias[0] : 10};
    })).sort((a,b) => a.group - b.group);
    const fees = new Set(entries.map(r => r.fee));
    sharedFee = fees.size === 1 ? [...fees][0] : null;
    const picks = quickKeys ? quickKeys.map(key => entries.find(r => r.key === key))
      : curated.map(hit => entries.find(r => r.it === hit.it));
    const shortcuts = [...new Set([...picks.filter(Boolean),...entries.slice().sort((a,b) => a.name.length - b.name.length)])].slice(0,3);
    popular.innerHTML = `<span class="popular-services__label">${c.popular}</span><div class="popular-services__grid">` +
      shortcuts.map(row => serviceLink(row, true)).join('') + '</div>';
    navigation();
    filter();
  }
  function filter(){
    const query = normalize(input.value.trim()).split(/\s+/);
    const filtered = !!query[0] || cost.value !== 'all';
    const rows = entries.filter(r => (cost.value === 'all' || cost.value === r.fee) && query.every(word => r.hay.includes(word)));
    const n = rows.length;
    const groups = new Map();
    for (const row of rows){
      if (!groups.has(row.heading)) groups.set(row.heading,[]);
      groups.get(row.heading).push(row);
    }
    popular.hidden = filtered;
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

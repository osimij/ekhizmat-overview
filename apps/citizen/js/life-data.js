/* ============================================================
   Life situations: the services a moment in life usually needs,
   in the order the citizen will need them (my.gov.uz «Жизненные
   ситуации», redrawn in eKhizmat's own anatomy — design-guide §3
   «Citizen life situations»).

   One source for the home cards, the «see all» list, the pages and
   the search. A step names a real registry service by its section
   and the start of its official Russian name (`re`), so the page links
   to the same overview the catalogue opens; `href` links a built flow
   (the baby journey, the emergency mode) instead. A step without
   services is something the citizen does in person — the page says
   what to bring rather than pretending it is online.

   The official list is docs/portal-catalogue: 62 situations for
   citizens and business, each with its steps and services (window.EKHIZMAT_SITUATIONS, generated). Those with a
   hand-written page carry its number (`n`) and take its official name;
   the rest are built from the list alone (PLAIN below).
   ============================================================ */
import '../services-data.js';

const WRITTEN = [
  { id:"wedding", n:2, glyph:"i-rings", home:1, next:["baby", "home", "move"],
    kw:"свадьба свадьбу свадьбе брак жениться замуж загс тӯй тӯйро никоҳ издивоҷ wedding marriage marry",
    t:{ tg:"Тӯйро ба нақша мегирем", ru:"Планируем свадьбу", en:"Planning a wedding" },
    p:{ tg:"САҲШ, хизматҳои тиббӣ ва маълумотномаҳои муфид", ru:"ЗАГС, медицинские услуги и полезные справки", en:"Civil registry, medical check and useful certificates" },
    lead:{
      tg:"Ҳар он чи то ва баъд аз бақайдгирии никоҳ лозим мешавад: ариза ба САҲШ, муоинаи тиббӣ, шаҳодатнома ва шиносномаи нав, агар насабро иваз кунед.",
      ru:"Всё, что понадобится до и после регистрации брака: заявление в ЗАГС, медосмотр, свидетельство и новый паспорт, если меняете фамилию.",
      en:"Everything you'll need before and after registering a marriage: the registry application, the medical check, the certificate and a new passport if you change your surname." },
    steps:[
      { t:{ tg:"Ба САҲШ ариза медиҳед", ru:"Подаёте заявление в ЗАГС", en:"You apply to the civil registry" },
        p:{ tg:"Аризаро ҳарду ояндаҳамсар медиҳанд — онлайн ё дар шӯъбаи САҲШ. Сана ва вақти бақайдгириро ҳамон ҳангом интихоб мекунед.",
            ru:"Заявление подают оба будущих супруга — онлайн или в отделе ЗАГС. Дату и время регистрации выбираете сразу.",
            en:"Both partners apply — online or at a registry office. You choose the date and time of the ceremony right away." },
        need:{ tg:["Шиносномаҳои ҳарду", "Шаҳодатномаи бекор кардани никоҳи қаблӣ, агар буд", "Санаи дилхоҳ ва шӯъбаи САҲШ"],
               ru:["Паспорта обоих", "Свидетельство о расторжении прежнего брака, если был", "Желаемая дата и отдел ЗАГС"],
               en:["Both partners' IDs", "A divorce certificate, if either was married before", "Your preferred date and registry office"] },
        note:{ tg:"Ҳамсари дуюм аризаро дар кабинети худ бо рамзи SMS тасдиқ мекунад — то он вақт ариза интизор мешавад.",
               ru:"Второй супруг подтверждает заявление в своём кабинете кодом из SMS — до этого заявление ждёт.",
               en:"The other partner confirms the application in their own account with an SMS code — until then it waits." },
        svc:[{ cat:"family", re:/^Государственная регистрация брака/, t:{ tg:"Бақайдгирии никоҳ", ru:"Регистрация брака", en:"Marriage registration" } }] },
      { t:{ tg:"Аз муоинаи тиббӣ мегузаред", ru:"Проходите медицинское обследование", en:"You take the medical check" },
        p:{ tg:"Ояндаҳамсарон пеш аз бақайдгирӣ аз муоинаи тиббӣ мегузаранд. Натиҷаро танҳо худатон мебинед — ба САҲШ фақат қайди гузаштан меравад.",
            ru:"Будущие супруги проходят медосмотр до регистрации. Результат видите только вы — в ЗАГС уходит лишь отметка о прохождении.",
            en:"Both partners take a medical check before the ceremony. Only you see the results — the registry receives just a note that it was done." },
        svc:[{ cat:"health", re:/^Медицинская справка$/, t:{ tg:"Маълумотномаи тиббӣ", ru:"Медицинская справка", en:"Medical certificate" } }] },
      { t:{ tg:"Никоҳро ба қайд мегиред", ru:"Регистрируете брак", en:"You register the marriage" },
        p:{ tg:"Дар рӯзи интихобкарда бо шиносномаҳо ба САҲШ меоед. Бақайдгириро бо тантана гузаронидан мумкин аст, ва агар яке аз шумо бемор бошад — дар хона ё беморхона. Як-ду рӯз пеш вақтро бо шӯъба тасдиқ кунед.",
            ru:"В выбранный день приходите в ЗАГС с паспортами. Регистрацию можно провести торжественно, а если один из вас болен — дома или в больнице. За день-два подтвердите время в отделе.",
            en:"On the day you chose, come to the registry with your IDs. The ceremony can be a formal one, or — if one of you is ill — at home or in hospital. Confirm the time with the office a day or two before." },
        note:{ tg:"Шаҳодатномаи ақди никоҳ ҳамон рӯз ба ҳамёни ҳуҷҷатҳои ҳарду меояд.",
               ru:"Свидетельство о браке в тот же день появится в кошельке документов у обоих.",
               en:"The marriage certificate appears in both partners' document wallets the same day." } },
      { t:{ tg:"Пас аз тӯй: шиноснома ва маълумотномаҳо", ru:"После свадьбы: паспорт и справки", en:"After the wedding: passport and certificates" },
        p:{ tg:"Агар насаби ҳамсаратонро гиред, шиносномаро дар давоми як моҳ иваз кунед. Шаҳодатномаи никоҳ аллакай дар система ҳаст — онро бор кардан лозим нест.",
            ru:"Если берёте фамилию супруга, замените паспорт в течение месяца. Свидетельство о браке уже в системе — загружать его не нужно.",
            en:"If you take your spouse's surname, replace your passport within a month. The marriage certificate is already in the system — no need to upload it." },
        svc:[{ cat:"docs", re:/^Паспорт гражданина Республики Таджикистан/, t:{ tg:"Шиносномаи шаҳрванд", ru:"Паспорт гражданина", en:"National passport" } },
             { cat:"family", re:/^Справка о семейном положении/, t:{ tg:"Маълумотнома дар бораи вазъи оилавӣ", ru:"Справка о семейном положении", en:"Marital status certificate" } }] }
    ],
    faq:[
      { q:{ tg:"Аз чанд солагӣ никоҳ бастан мумкин аст", ru:"С какого возраста можно вступить в брак", en:"How old do you have to be" },
        a:{ tg:"Аз 18 солагӣ. Дар ҳолатҳои истисноӣ суд метавонад синнро на бештар аз як сол кам кунад.",
            ru:"С 18 лет. В исключительных случаях суд может снизить возраст не больше чем на год.",
            en:"18. In exceptional cases a court can lower the age by no more than one year." } },
      { q:{ tg:"Никоҳ бо шаҳрванди хориҷӣ", ru:"Брак с иностранным гражданином", en:"Marrying a foreign citizen" },
        a:{ tg:"Ариза ҳамин тавр дода мешавад. Ба шаҳрванди хориҷӣ тарҷумаи шиноснома бо тасдиқи нотариус ва маълумотнома дар бораи вазъи оилавӣ аз кишвари худаш лозим аст.",
            ru:"Заявление подаётся так же. Иностранному гражданину нужны нотариально заверенный перевод паспорта и справка о семейном положении из его страны.",
            en:"You apply the same way. The foreign partner needs a notarised translation of their passport and a marital status certificate from their country." } },
      { q:{ tg:"Агар санаро иваз кардан лозим шавад", ru:"Если нужно перенести дату", en:"If you need to change the date" },
        a:{ tg:"Санаро дар «Аризаҳои ман» то рӯзи бақайдгирӣ иваз кардан мумкин аст — аризаи нав додан лозим нест.",
            ru:"Дату можно перенести в «Моих заявлениях» до дня регистрации — подавать заявление заново не нужно.",
            en:"You can move the date in My applications until the day itself — there's no need to apply again." } }
    ] },

  { id:"baby", n:1, glyph:"i-baby", home:2, next:["kindergarten", "wedding", "move"],
    kw:"ребенок ребёнок родился рождение малыш свидетельство о рождении пособие кӯдак фарзанд таваллуд baby born birth child",
    t:{ tg:"Фарзанддор шудам", ru:"У меня родился ребёнок", en:"I just had a baby" },
    p:{ tg:"Шаҳодатнома, рақами андоз ва кумакпулӣ", ru:"Свидетельство, ИНН и пособие", en:"Certificate, taxpayer ID and child benefit" },
    lead:{
      tg:"Агар кӯдак дар таваллудхона таваллуд шуда бошад, маълумот аллакай дар система ҳаст: шаҳодатнома, рақами андоз ва кумакпулӣ бо як ариза дар 5 дақиқа омода мешаванд.",
      ru:"Если малыш родился в роддоме, данные уже в системе: свидетельство, ИНН и пособие оформляются одним заявлением за 5 минут.",
      en:"If your baby was born in a maternity hospital, the details are already in the system: the certificate, taxpayer ID and benefit take one 5-minute application." },
    act:{ href:"#/journey", t:{ tg:"Ҳамаашро якбора омода кардан", ru:"Оформить всё сразу", en:"Do it all at once" },
          meta:{ tg:"Тақрибан 5 дақиқа · ройгон", ru:"Около 5 минут · бесплатно", en:"About 5 minutes · free" } },
    steps:[
      { t:{ tg:"Таваллудро ба қайд мегиред", ru:"Регистрируете рождение", en:"You register the birth" },
        p:{ tg:"Таваллудхона маълумотро худаш ба САҲШ мефиристад. Ба шумо танҳо ном интихоб кардан ва маълумотро тасдиқ кардан мемонад — шаҳодатнома ба ҳамёни ҳуҷҷатҳо меояд.",
            ru:"Роддом сам передаёт сведения о рождении в ЗАГС. Вам остаётся выбрать имя и подтвердить данные — свидетельство придёт в кошелёк документов.",
            en:"The hospital sends the birth record to the registry itself. You choose the name and confirm the details — the certificate arrives in your document wallet." },
        need:{ tg:["Шиносномаҳои падару модар", "Шаҳодатномаи ақди никоҳ, агар бошад"],
               ru:["Паспорта родителей", "Свидетельство о браке, если есть"],
               en:["Both parents' IDs", "Marriage certificate, if any"] },
        svc:[{ cat:"family", re:/^Государственная регистрация рождения/, t:{ tg:"Шаҳодатномаи таваллуд", ru:"Свидетельство о рождении", en:"Birth certificate" } }] },
      { t:{ tg:"Рақами андози кӯдакро мегиред", ru:"Получаете ИНН ребёнка", en:"You get the child's taxpayer ID" },
        p:{ tg:"Рақами мушаххаси андозсупоранда барои кӯдакистон, мактаб ва кумакпулиҳо лозим мешавад. Ҳамроҳи шаҳодатнома дода мешавад.",
            ru:"Индивидуальный номер налогоплательщика понадобится для детского сада, школы и пособий. Оформляется вместе со свидетельством.",
            en:"The taxpayer ID is needed for kindergarten, school and benefits. It's issued together with the certificate." },
        svc:[{ cat:"tax", re:/^Учет физических лиц/, t:{ tg:"Рақами андозсупоранда (РМА)", ru:"ИНН — учёт физического лица", en:"Taxpayer ID registration" } }] },
      { t:{ tg:"Кумакпулӣ ба расмият медароред", ru:"Оформляете пособие", en:"You claim the child benefit" },
        p:{ tg:"Кумакпулии моҳона барои нигоҳубини кӯдак то сесолагӣ дода мешавад. Агар онро ҳамроҳи шаҳодатнома ба расмият дароред, аз моҳи аввал ҳисоб мешавад.",
            ru:"Ежемесячное пособие по уходу за ребёнком выплачивается до трёх лет. Если оформить его вместе со свидетельством, оно начисляется с первого месяца.",
            en:"A monthly childcare benefit is paid until the child turns three. Claimed together with the certificate, it starts from the first month." },
        note:{ tg:"Кумакпулӣ ба «Ҳамаашро якбора омода кардан» дар боло дохил аст.",
               ru:"Пособие входит в «Оформить всё сразу» вверху страницы.",
               en:"The benefit is part of “Do it all at once” at the top of the page." },
        svc:[{ cat:"family", re:/^Справка о составе семьи/, t:{ tg:"Маълумотнома дар бораи ҳайати оила", ru:"Справка о составе семьи", en:"Household composition certificate" } }] },
      { t:{ tg:"Кӯдакро ба дармонгоҳ мебандед", ru:"Прикрепляете малыша к поликлинике", en:"You register with a children's clinic" },
        p:{ tg:"Ҳамшираи патронажӣ дар рӯзҳои аввал пас аз ҷавобшавӣ меояд. Кӯдакро ба дармонгоҳи ҷойи зист бо шиносномаи яке аз волидайн мебандед — шаҳодатномаи таваллудро аз ҳамён нишон диҳед.",
            ru:"Патронажная медсестра придёт в первые дни после выписки. К поликлинике по месту жительства прикрепляют с паспортом родителя — свидетельство о рождении покажите из кошелька.",
            en:"A visiting nurse comes in the first days after discharge. Register with the clinic near your home with a parent's ID — show the birth certificate from your wallet." } }
    ],
    faq:[
      { q:{ tg:"Агар кӯдак на дар таваллудхона таваллуд шуда бошад", ru:"Если ребёнок родился не в роддоме", en:"If the baby wasn't born in a hospital" },
        a:{ tg:"Ба САҲШ маълумотномаи тиббии таваллуд ё аризаи шахси ҳозирбударо биёред — сабтро ҳамон рӯз мекунанд.",
            ru:"Принесите в ЗАГС медицинскую справку о рождении или заявление присутствовавшего при родах — запись сделают в тот же день.",
            en:"Bring a medical birth certificate, or a statement from someone present at the birth, to the registry — the record is made the same day." } },
      { q:{ tg:"Агар волидайн дар никоҳ набошанд", ru:"Если родители не в браке", en:"If the parents aren't married" },
        a:{ tg:"Падарӣ бо аризаи муштараки волидайн муқаррар карда мешавад — онро ҳамроҳи бақайдгирии таваллуд додан мумкин аст.",
            ru:"Отцовство устанавливается по совместному заявлению родителей — его можно подать вместе с регистрацией рождения.",
            en:"Paternity is established by a joint statement from both parents — it can be filed together with the birth registration." } }
    ] },

  { id:"biz", n:30, glyph:"i-biz", home:3, next:["home", "car", "abroad"],
    kw:"бизнес ип предприниматель открыть фирма регистрация бизнеса тиҷорат тичорат соҳибкор business company startup sole proprietor",
    t:{ tg:"Тиҷорат мекушоям", ru:"Открываю бизнес", en:"I'm starting a business" },
    p:{ tg:"Бақайдгирӣ, андоз ва суратҳисоби бонкӣ", ru:"Регистрация, налоги и банковский счёт", en:"Registration, taxes and a bank account" },
    lead:{
      tg:"Соҳибкори инфиродӣ дар Кумитаи андоз бо принсипи «равзанаи ягона» сабт мешавад: бақайдгирӣ ва рақами андоз — бо як ариза.",
      ru:"Индивидуальный предприниматель регистрируется в налоговом комитете по принципу «одного окна»: регистрация и налоговый номер — одним заявлением.",
      en:"Sole proprietors register with the Tax Committee through a single window: registration and a tax number in one application." },
    steps:[
      { t:{ tg:"Шакл ва намуди фаъолиятро интихоб мекунед", ru:"Выбираете форму и вид деятельности", en:"You choose the form and the activity" },
        p:{ tg:"Соҳибкори инфиродӣ мувофиқ аст, агар худатон ё бо дастаи хурд кор кунед; ҶДММ — агар бо шарикон оғоз кунед. Барои баъзе фаъолиятҳо иҷозатнома лозим аст — пешакӣ санҷед.",
            ru:"ИП подходит, если работаете сами или с небольшой командой; ООО — если открываете дело с партнёрами. Для некоторых видов деятельности нужна лицензия — проверьте заранее.",
            en:"A sole proprietorship suits working alone or with a small team; an LLC suits starting with partners. Some activities need a licence — check before you start." },
        svc:[{ cat:"ip", re:/^Справка о предварительном поиске товарного знака/, t:{ tg:"Санҷиши номи тиҷоратӣ", ru:"Проверка названия и товарного знака", en:"Brand name check" } }] },
      { t:{ tg:"Дар Кумитаи андоз ба қайд гирифта мешавед", ru:"Регистрируетесь в налоговом комитете", en:"You register with the Tax Committee" },
        p:{ tg:"Аризаро онлайн медиҳед; шаҳодатномаи бақайдгирӣ ва рақами андоз ба ҳамёни ҳуҷҷатҳо меоянд.",
            ru:"Заявление подаёте онлайн; свидетельство о регистрации и налоговый номер придут в кошелёк документов.",
            en:"You apply online; the registration certificate and tax number arrive in your document wallet." },
        need:{ tg:["Шиноснома", "Суроғаи фаъолият", "Намуди фаъолият"], ru:["Паспорт", "Адрес деятельности", "Вид деятельности"], en:["Your ID", "Business address", "Type of activity"] },
        svc:[{ cat:"tax", re:/^Учет физических лиц/, t:{ tg:"Бақайдгирӣ ва рақами андоз", ru:"Регистрация и налоговый номер", en:"Registration and tax number" } }] },
      { t:{ tg:"Дар бонк суратҳисоб мекушоед", ru:"Открываете счёт в банке", en:"You open a bank account" },
        p:{ tg:"Бонк шаҳодатнома ва иқтибос аз феҳристи давлатиро мепурсад — ҳарду дар ҳамён ҳастанд, коғаз бурдан лозим нест.",
            ru:"Банк попросит свидетельство о регистрации и выписку из госреестра — обе будут в кошельке, бумаги нести не нужно.",
            en:"The bank asks for the registration certificate and a register extract — both are in your wallet, no paper needed." },
        svc:[{ cat:"trade", re:/^Информация из Единого государственного реестра/, t:{ tg:"Иқтибос аз феҳристи давлатӣ", ru:"Выписка из госреестра", en:"State register extract" } }] },
      { t:{ tg:"Иҷозатҳо, агар лозим бошанд", ru:"Получаете разрешения, если нужны", en:"You get permits, if needed" },
        p:{ tg:"Барои хӯрок, тиб ва савдо хулосаи санитарӣ лозим аст; номи тиҷоратиро ҳамчун тамғаи молӣ ҳифз кардан мумкин аст.",
            ru:"Для общепита, медицины и торговли нужно санитарное заключение; название можно защитить как товарный знак.",
            en:"Food, health and retail need a sanitary clearance; you can protect your name as a trademark." },
        svc:[{ cat:"health", re:/^Санитарно-эпидемиологическое заключение на ведение/, t:{ tg:"Хулосаи санитарӣ-эпидемиологӣ", ru:"Санитарно-эпидемиологическое заключение", en:"Sanitary clearance" } },
             { cat:"ip", re:/^Свидетельство на товарные знаки/, t:{ tg:"Шаҳодатнома ба тамғаи молӣ", ru:"Свидетельство на товарный знак", en:"Trademark certificate" } }] },
      { t:{ tg:"Андоз месупоред", ru:"Платите налоги", en:"You pay taxes" },
        p:{ tg:"Огоҳиҳо дар бораи андоз ба кабинет ва бо SMS меоянд. Барои тендер ва қарз маълумотнома дар бораи набудани қарзи андоз лозим мешавад.",
            ru:"Уведомления о налогах приходят в кабинет и по SMS. Для тендеров и кредитов понадобится справка об отсутствии налоговой задолженности.",
            en:"Tax notices arrive in your account and by SMS. Tenders and loans ask for a certificate of no tax arrears." },
        svc:[{ cat:"tax", re:/^Справка налогоплательщику об отсутствии налоговой задолженности/, t:{ tg:"Маълумотнома дар бораи набудани қарзи андоз", ru:"Справка об отсутствии налоговой задолженности", en:"No tax arrears certificate" } }] }
    ],
    faq:[
      { q:{ tg:"Патент ё шаҳодатнома", ru:"Патент или свидетельство", en:"Patent or certificate" },
        a:{ tg:"Бо патент кор кардан мумкин аст, агар шумо худатон бе кормандон кор кунед — андоз маблағи собит аст. Бо шаҳодатнома метавонед кормандон гиред ва андоз аз даромад ҳисоб мешавад.",
            ru:"По патенту можно работать, если вы трудитесь сами, без работников, — налог фиксированный. По свидетельству можно нанимать сотрудников, налог считается от дохода.",
            en:"A patent suits working alone, without employees — the tax is fixed. A certificate lets you hire staff, and tax is based on income." } }
    ] },

  { id:"move", n:15, glyph:"i-move", next:["school", "home", "kindergarten"],
    kw:"переезд переезжаю другой город прописка регистрация по месту жительства адрес мекӯчам кӯчидан move moving relocate address",
    t:{ tg:"Ба шаҳри нав мекӯчам", ru:"Переезжаю в другой город", en:"I'm moving to a new city" },
    p:{ tg:"Қайд, мактаб ва духтури оилавӣ", ru:"Регистрация, школа и семейный врач", en:"Registration, school and a family doctor" },
    lead:{
      tg:"Кӯчидан — суроғаи нав дар ҳуҷҷатҳост. Аз бақайдгирӣ аз рӯи ҷойи зист оғоз кунед: мактаб, дармонгоҳ ва нозироти андоз аз он вобастаанд.",
      ru:"Переезд — это новый адрес в документах. Начните с регистрации по месту жительства: от неё зависят школа, поликлиника и налоговая инспекция.",
      en:"Moving means a new address on your documents. Start with your residence registration — school, clinic and tax office all depend on it." },
    steps:[
      { t:{ tg:"Дар суроғаи нав ба қайд гирифта мешавед", ru:"Регистрируетесь по новому адресу", en:"You register at the new address" },
        p:{ tg:"Бақайдгириро хадамоти шиносномавӣ мекунад. Агар дар хонаи шахсӣ зиндагӣ кунед, китоби ҳавлигӣ лозим мешавад.",
            ru:"Регистрацию оформляет паспортно-регистрационная служба. Если живёте в частном доме, понадобится домовая книга.",
            en:"The passport and registration service handles it. If you live in a private house, you'll need a house register book." },
        need:{ tg:["Шиноснома", "Ҳуҷҷати ҳуқуқ ба манзил ё розигии соҳиби он"], ru:["Паспорт", "Документ на жильё или согласие собственника"], en:["Your ID", "Proof of ownership or the owner's consent"] },
        svc:[{ cat:"docs", re:/^Регистрация и выдача домовых книг/, t:{ tg:"Китоби ҳавлигӣ", ru:"Домовая книга", en:"House register book" } },
             { cat:"docs", re:/^Справка с места жительства/, t:{ tg:"Маълумотнома аз ҷойи зист", ru:"Справка с места жительства", en:"Proof of residence" } }] },
      { t:{ tg:"Кӯдаконро ба мактаби нав мегузаронед", ru:"Переводите детей в новую школу", en:"You move the children to a new school" },
        p:{ tg:"Мактаби ҷойи нав кӯдакро бо аризаи волидайн қабул мекунад; парвандаи шахсӣ ва кортаи тиббиро мактаби пешина худаш мефиристад.",
            ru:"Школа по новому адресу принимает ребёнка по заявлению родителя; личное дело и медкарту прежняя школа передаёт сама.",
            en:"The school at your new address enrols your child on a parent's application; the old school forwards the records itself." },
        note:{ tg:"Маълумотнома аз ҷойи зистро аз қадами аввал мактаб метавонад пурсад — он аллакай дар ҳамён аст.",
               ru:"Справку с места жительства из первого шага школа может попросить — она уже будет в кошельке.",
               en:"The school may ask for the proof of residence from step one — it will already be in your wallet." } },
      { t:{ tg:"Ба дармонгоҳ мебандед", ru:"Прикрепляетесь к поликлинике", en:"You register with a clinic" },
        p:{ tg:"Духтури оилавиро дар дармонгоҳи суроғаи нав бо шиноснома интихоб кунед. Кортаи тиббиро аз дармонгоҳи пешина худи онҳо мепурсанд.",
            ru:"Выберите семейного врача в поликлинике по новому адресу — с паспортом. Медкарту из прежней поликлиники запросят сами.",
            en:"Choose a family doctor at the clinic near your new home — bring your ID. They request your records from the old clinic." } },
      { t:{ tg:"Андозҳоро месанҷед", ru:"Сверяете налоги", en:"You check your taxes" },
        p:{ tg:"Агар мошин ё манзил дошта бошед, пеш аз кӯчидан қарзи андозро санҷед — огоҳиҳо минбаъд ба нозироти нав меоянд.",
            ru:"Если у вас есть машина или жильё, перед переездом проверьте, нет ли долгов по налогам, — дальше уведомления будут приходить в новую инспекцию.",
            en:"If you own a car or a home, check for tax arrears before moving — notices will come from the new office after that." },
        svc:[{ cat:"tax", re:/^Справка налогоплательщикам об отсутствии задолженности по налогам на недвижимость/, t:{ tg:"Маълумотнома дар бораи набудани қарзи андоз", ru:"Справка об отсутствии долгов по налогам", en:"No tax arrears certificate" } }] }
    ] },

  { id:"job", n:18, glyph:"i-job", next:["abroad", "biz", "move"],
    kw:"работа работу ищу безработица пособие вакансии обучение кор ҷустуҷӯ бекор job work unemployed vacancy training",
    t:{ tg:"Кор меҷӯям", ru:"Ищу работу", en:"I'm looking for a job" },
    p:{ tg:"Кумак, бозомӯзӣ ва ҷустуҷӯи кор", ru:"Поддержка, обучение и поиск работы", en:"Support, training and job search" },
    lead:{
      tg:"Вақте ки кор меҷӯед, давлат кумак мекунад: кумакпулӣ барои бекорӣ, омӯзиши ройгони касби нав ва ҷойҳои холӣ аз марказҳои шуғл.",
      ru:"Пока вы ищете работу, государство помогает: пособие по безработице, бесплатное обучение новой профессии и вакансии центров занятости.",
      en:"While you look for work, the state helps: unemployment benefit, free training for a new profession and vacancies from job centres." },
    steps:[
      { t:{ tg:"Дар маркази шуғл ба қайд гирифта мешавед", ru:"Встаёте на учёт в центре занятости", en:"You register at a job centre" },
        p:{ tg:"Ба маркази шуғли ҷойи зист бо шиноснома, дафтарчаи меҳнатӣ ва ҳуҷҷати таҳсилот биёед. Мақоми бекорро дар давоми 10 рӯз медиҳанд.",
            ru:"Приходите в центр занятости по месту жительства с паспортом, трудовой книжкой и документом об образовании. Статус безработного присваивают в течение 10 дней.",
            en:"Visit the job centre for your area with your ID, employment record book and education document. Unemployed status is granted within 10 days." },
        need:{ tg:["Шиноснома", "Дафтарчаи меҳнатӣ", "Ҳуҷҷат дар бораи таҳсилот"], ru:["Паспорт", "Трудовая книжка", "Документ об образовании"], en:["Your ID", "Employment record book", "Education document"] },
        svc:[{ cat:"labor", re:/^Справка о подтверждении страхового стажа/, t:{ tg:"Маълумотнома дар бораи собиқаи суғуртавӣ", ru:"Справка о страховом стаже", en:"Insurance record certificate" } }] },
      { t:{ tg:"Кумакпулӣ мегиред", ru:"Получаете пособие", en:"You receive the benefit" },
        p:{ tg:"Кумакпулӣ барои бекорӣ таъин мешавад, агар дар се соли охир на камтар аз 12 моҳ кор карда бошед. Андозааш аз музди пешина вобаста аст.",
            ru:"Пособие по безработице назначают, если за последние три года вы работали не меньше 12 месяцев. Размер зависит от прежней зарплаты.",
            en:"Unemployment benefit is granted if you worked at least 12 months in the last three years. The amount depends on your previous salary." },
        svc:[{ cat:"tax", re:/^Справка об уплате подоходного налога и социального налога/, t:{ tg:"Маълумотнома дар бораи пардохти андози иҷтимоӣ", ru:"Справка об уплате социального налога", en:"Social tax payment certificate" } }] },
      { t:{ tg:"Касби нав меомӯзед", ru:"Учитесь новой профессии", en:"You train for a new profession" },
        p:{ tg:"Маркази шуғл ба курсҳои ройгон мефиристад; пас аз омӯзиш сертификати намунаи давлатӣ мегиред.",
            ru:"Центр занятости направляет на бесплатные курсы; после обучения вы получаете сертификат государственного образца.",
            en:"The job centre refers you to free courses; afterwards you receive a state-recognised certificate." },
        svc:[{ cat:"labor", re:/^Сертификат об обучении краткосрочных курсов/, t:{ tg:"Сертификати курсҳои кӯтоҳмуддат", ru:"Сертификат о краткосрочных курсах", en:"Short course certificate" } }] },
      { t:{ tg:"Ҳуҷҷатҳоро барои корфармо ҷамъ мекунед", ru:"Собираете документы для работодателя", en:"You gather documents for an employer" },
        p:{ tg:"Корфармоён аксар вақт маълумотнома дар бораи доғи судӣ ва маълумотномаи тиббӣ мепурсанд; барои кор бо хӯрок — дафтарчаи тиббӣ.",
            ru:"Работодатели часто просят справку о несудимости и медицинскую справку; для работы с продуктами — медицинскую книжку.",
            en:"Employers often ask for a criminal record certificate and a medical certificate; food jobs need a health record book." },
        svc:[{ cat:"docs", re:/наличии или отсутствии судимости/, t:{ tg:"Маълумотнома дар бораи доғи судӣ", ru:"Справка о несудимости", en:"Criminal record certificate" } },
             { cat:"health", re:/^Личная медицинская книжка/, t:{ tg:"Дафтарчаи шахсии тиббӣ", ru:"Личная медицинская книжка", en:"Health record book" } }] }
    ] },

  { id:"ret", n:19, glyph:"i-retire", home:5, next:["home", "move", "lost"],
    kw:"пенсия пенсию стаж выход на пенсию нафақа собиқа pension retire retirement",
    t:{ tg:"Ба нафақа мебароям", ru:"Выхожу на пенсию", en:"I'm retiring" },
    p:{ tg:"Ҳисоби собиқа ва таъини нафақа", ru:"Расчёт стажа и оформление пенсии", en:"Work record check and pension setup" },
    lead:{
      tg:"Нафақа аз рӯи синну сол ба мардон аз 63 ва ба занон аз 58 солагӣ таъин мешавад. Шаш моҳ пеш оғоз кунед: собиқаро санҷед, то давраҳои намерасидаро тасдиқ карда тавонед.",
      ru:"Пенсия по возрасту назначается мужчинам с 63 лет, женщинам — с 58. Начните за полгода: проверьте стаж, чтобы недостающие периоды успели подтвердить.",
      en:"The age pension starts at 63 for men and 58 for women. Begin six months ahead: check your work record so missing periods can still be confirmed." },
    steps:[
      { t:{ tg:"Собиқаро месанҷед", ru:"Проверяете стаж", en:"You check your work record" },
        p:{ tg:"Собиқаи суғуртавиро бо сабтҳои дафтарчаи меҳнатӣ муқоиса кунед. Агар давре ҳисоб нашуда бошад, онро бо маълумотнома аз ҷойи кори пешина ё бойгонӣ тасдиқ мекунанд.",
            ru:"Сверьте страховой стаж с записями в трудовой книжке. Если какой-то период не учтён, его подтверждают справкой с прежнего места работы или из архива.",
            en:"Compare your insurance record with your employment book. A missing period is confirmed with a certificate from the former employer or an archive." },
        svc:[{ cat:"labor", re:/^Справка о подтверждении страхового стажа/, t:{ tg:"Маълумотнома дар бораи собиқаи суғуртавӣ", ru:"Справка о страховом стаже", en:"Insurance record certificate" } },
             { cat:"labor", re:/^Свидетельство об обязательном пенсионном страховании/, t:{ tg:"Шаҳодатномаи суғуртаи ҳатмии нафақа", ru:"Свидетельство пенсионного страхования", en:"Pension insurance certificate" } }] },
      { t:{ tg:"Барои нафақа ариза медиҳед", ru:"Подаёте заявление на пенсию", en:"You apply for the pension" },
        p:{ tg:"Аризаро Агентии суғуртаи иҷтимоӣ ва нафақаи ҷойи зист як моҳ пеш аз синни нафақа қабул мекунад. Қарор — дар давоми 10 рӯзи корӣ.",
            ru:"Заявление принимает Агентство социального страхования и пенсий по месту жительства — за месяц до пенсионного возраста. Решение — в течение 10 рабочих дней.",
            en:"The Social Insurance and Pensions Agency for your area accepts the application a month before pension age. The decision takes up to 10 working days." },
        need:{ tg:["Шиноснома", "Дафтарчаи меҳнатӣ", "Рақами суратҳисоби бонкӣ"], ru:["Паспорт", "Трудовая книжка", "Номер банковского счёта"], en:["Your ID", "Employment record book", "Your bank account number"] },
        svc:[{ cat:"tax", re:/^Справка об уплате подоходного налога и социального налога/, t:{ tg:"Маълумотнома дар бораи пардохти андози иҷтимоӣ", ru:"Справка об уплате социального налога", en:"Social tax payment certificate" } }] },
      { t:{ tg:"Тарзи гирифтанро интихоб мекунед", ru:"Выбираете, как получать пенсию", en:"You choose how to receive it" },
        p:{ tg:"Ба корти бонкӣ ё тавассути почта. Кортро дар профил нишон диҳед — нафақа худкор ба он меояд.",
            ru:"На банковскую карту или через почту. Укажите карту в профиле — пенсия будет приходить на неё сама.",
            en:"To a bank card or through the post office. Add the card in your profile and the pension arrives on it automatically." } }
    ] },

  { id:"home", n:13, glyph:"i-cat-land", home:6, next:["move", "wedding", "biz"],
    kw:"квартира квартиру жильё жилье дом купить недвижимость нотариус манзил хона амвол home house apartment property buy",
    t:{ tg:"Манзил мехарам", ru:"Покупаю жильё", en:"I'm buying a home" },
    p:{ tg:"Бақайдгирии моликият, нотариус ва андози амвол", ru:"Регистрация права, нотариус и налог", en:"Title registration, notary and property tax" },
    lead:{
      tg:"Хона аз лаҳзаи бақайдгирии давлатии ҳуқуқ аз они шумо мешавад. Объектро пеш аз аҳд санҷед — як рӯз вақт мегирад ва аз баҳсҳо эмин медорад.",
      ru:"Квартира или дом становится вашим с момента государственной регистрации права. Проверьте объект до сделки — это день времени и защита от споров.",
      en:"A home becomes yours when the title is registered by the state. Check the property before the deal — it takes a day and saves you disputes." },
    steps:[
      { t:{ tg:"Объектро месанҷед", ru:"Проверяете объект", en:"You check the property" },
        p:{ tg:"Бифаҳмед, ки манзил ба кӣ тааллуқ дорад, оё ҳабс ё гарав надорад ва таърихи он чист.",
            ru:"Узнайте, кому принадлежит жильё, нет ли ареста или залога и какая у него история.",
            en:"Find out who owns it, whether it is under arrest or mortgage, and what its history is." },
        svc:[{ cat:"land", re:/^Справка об истории объекта недвижимости/, t:{ tg:"Таърихи объект", ru:"История объекта недвижимости", en:"Property history" } },
             { cat:"land", re:/^Справка о правах на недвижимое имущество, принадлежащее/, t:{ tg:"Маълумотнома дар бораи ҳуқуқ ба амвол", ru:"Справка о правах на недвижимость", en:"Property rights certificate" } }] },
      { t:{ tg:"Шартномаро назди нотариус мебандед", ru:"Заключаете договор у нотариуса", en:"You sign the contract at a notary" },
        p:{ tg:"Шартномаи хариду фурӯшро нотариус тасдиқ мекунад. Ӯ иқтибос аз феҳристро мепурсад — онро пешакӣ онлайн фармоиш додан мумкин аст.",
            ru:"Договор купли-продажи удостоверяет нотариус. Он запросит выписку из реестра — её можно заказать онлайн заранее.",
            en:"A notary certifies the sale contract. They need a register extract — you can order it online in advance." },
        svc:[{ cat:"land", re:/^Выписка из регистрационного листа для нотариального/, t:{ tg:"Иқтибос барои нотариус", ru:"Выписка для нотариуса", en:"Register extract for the notary" } },
             { cat:"justice", re:/^Удостоверение сделок/, t:{ tg:"Тасдиқи шартнома", ru:"Удостоверение договора", en:"Contract certification" } }] },
      { t:{ tg:"Ҳуқуқи моликиятро ба қайд мегиред", ru:"Регистрируете право собственности", en:"You register the title" },
        p:{ tg:"Пас аз аҳд ҳуқуқро ба қайд гиред — шаҳодатнома ба ҳамёни ҳуҷҷатҳо меояд. Агар бо ипотека харед, гарав ҳам ба қайд гирифта мешавад.",
            ru:"После сделки зарегистрируйте право — свидетельство придёт в кошелёк документов. Если покупаете в ипотеку, регистрируется и залог.",
            en:"After the deal, register the title — the certificate arrives in your wallet. With a mortgage, the pledge is registered too." },
        svc:[{ cat:"land", re:/^Свидетельство о государственной регистрации жилого и нежилого здания/, t:{ tg:"Бақайдгирии ҳуқуқ ба манзил", ru:"Регистрация права на жильё", en:"Home title registration" } },
             { cat:"land", re:/^Свидетельство о государственной регистрации договоров залога недвижимости/, t:{ tg:"Бақайдгирии ипотека", ru:"Регистрация ипотеки", en:"Mortgage registration" } }] },
      { t:{ tg:"Андози амволро месупоред", ru:"Платите налог на недвижимость", en:"You pay property tax" },
        p:{ tg:"Андоз ҳар сол ҳисоб мешавад; огоҳӣ ба кабинет ва бо SMS меояд.",
            ru:"Налог начисляется ежегодно; уведомление придёт в кабинет и по SMS.",
            en:"The tax is charged yearly; the notice arrives in your account and by SMS." },
        svc:[{ cat:"tax", re:/^Уведомление об уплате начисленных сумм налогов на недвижимость/, t:{ tg:"Огоҳӣ дар бораи андози амвол", ru:"Уведомление о налоге на недвижимость", en:"Property tax notice" } }] }
    ] },

  { id:"car", n:11, glyph:"i-cat-transport", home:4, next:["home", "move", "lost"],
    kw:"машина машину автомобиль купить регистрация авто госномер техосмотр мошин автомобил car vehicle buy plates inspection",
    t:{ tg:"Автомобил мехарам", ru:"Покупаю автомобиль", en:"I'm buying a car" },
    p:{ tg:"Бақайдгирӣ, муоинаи техникӣ ва рақами давлатӣ", ru:"Регистрация, техосмотр и госномера", en:"Registration, inspection and number plates" },
    lead:{
      tg:"Мошини харидаро ба номи худ ба қайд гиред: аз муоинаи техникӣ гузаред ва рақами давлатӣ гиред.",
      ru:"Купленный автомобиль нужно поставить на учёт на себя: пройти техосмотр и получить госномера.",
      en:"Register the car you bought in your name: pass the inspection and get number plates." },
    steps:[
      { t:{ tg:"Харидро ба расмият медароред", ru:"Оформляете покупку", en:"You formalise the purchase" },
        p:{ tg:"Маълумотнома-ҳисоб барои хариду фурӯшро Нозироти давлатии автомобилӣ медиҳад — он асоси бақайдгирӣ мешавад.",
            ru:"Справку-счёт для купли-продажи выдаёт Госавтоинспекция — она станет основанием для регистрации.",
            en:"The State Traffic Inspectorate issues the sale invoice — it becomes the basis for registration." },
        svc:[{ cat:"transport", re:/^Справка \(счет\) для купли-продажи/, t:{ tg:"Маълумотнома-ҳисоб барои харид", ru:"Справка-счёт для покупки", en:"Sale invoice" } }] },
      { t:{ tg:"Аз муоинаи техникӣ мегузаред", ru:"Проходите техосмотр", en:"You pass the inspection" },
        p:{ tg:"Аз 15 сентябр талон танҳо тавассути eKhizmat дода мешавад: аризаро онлайн медиҳед ва мошинро дар нуқтаи муоина нишон медиҳед.",
            ru:"С 15 сентября талон оформляется только через eKhizmat: подаёте заявление онлайн и показываете машину на пункте осмотра.",
            en:"From 15 September the talon is issued only through eKhizmat: apply online and show the car at an inspection station." },
        svc:[{ cat:"transport", re:/^Талон \(листовка\) технического осмотра/, t:{ tg:"Талони муоинаи техникӣ", ru:"Талон техосмотра", en:"Inspection talon" } }] },
      { t:{ tg:"Рақами давлатӣ мегиред", ru:"Получаете госномера", en:"You get number plates" },
        p:{ tg:"Рақамҳоро дар Нозироти давлатии автомобилӣ мегиред; шаҳодатномаи бақайдгирӣ ба ҳамён меояд.",
            ru:"Номера выдаёт Госавтоинспекция; свидетельство о регистрации придёт в кошелёк.",
            en:"The inspectorate issues the plates; the registration certificate arrives in your wallet." },
        svc:[{ cat:"transport", re:/^Государственный знак регистрации транспортных средств физических лиц/, t:{ tg:"Рақами давлатӣ", ru:"Госномер", en:"Number plate" } }] },
      { t:{ tg:"Агар шаҳодатнома ё шишаҳои сиёҳ лозим бошанд", ru:"Если нужны права или тонировка", en:"If you need a licence or tinting" },
        p:{ tg:"Шаҳодатномаи ронандагии биометрӣ ва иҷозат барои шишаҳои сиёҳ низ онлайн ба расмият дароварда мешаванд.",
            ru:"Биометрическое водительское удостоверение и разрешение на тонировку тоже оформляются онлайн.",
            en:"A biometric driving licence and a window tint permit can be applied for online too." },
        svc:[{ cat:"transport", re:/^Биометрическое водительское удостоверение/, t:{ tg:"Шаҳодатномаи ронандагӣ", ru:"Водительское удостоверение", en:"Driving licence" } },
             { cat:"transport", re:/тонированными стеклами/, t:{ tg:"Иҷозат барои шишаҳои сиёҳ", ru:"Разрешение на тонировку", en:"Window tint permit" } }] }
    ] },

  { id:"kindergarten", glyph:"i-cat-family", next:["school", "baby", "move"],
    kw:"детский сад садик сад очередь кӯдакистон боғча kindergarten nursery preschool",
    t:{ tg:"Кӯдак ба кӯдакистон меравад", ru:"Ребёнок идёт в детский сад", en:"My child is starting kindergarten" },
    p:{ tg:"Навбат, маълумотномаи тиббӣ ва ҳуҷҷатҳо", ru:"Очередь, медсправка и документы", en:"Waiting list, medical note and papers" },
    lead:{
      tg:"Ҷой дар кӯдакистони давлатӣ аз рӯи навбат дода мешавад — вақте ки кӯдак яксола шавад, ба навбат истед.",
      ru:"Место в государственном детском саду дают по очереди — встаньте в неё, как только ребёнку исполнится год.",
      en:"Places in state kindergartens follow a waiting list — join it as soon as your child turns one." },
    steps:[
      { t:{ tg:"Ба навбат меистед", ru:"Встаёте в очередь", en:"You join the waiting list" },
        p:{ tg:"Аризаро шӯъбаи маорифи ноҳия қабул мекунад. Шаҳодатномаи таваллуд ва шиносномаи волидайн аллакай дар ҳамёни ҳуҷҷатҳоянд.",
            ru:"Заявление принимает районный отдел образования. Свидетельство о рождении и паспорт родителя уже есть в кошельке документов.",
            en:"The district education office takes the application. The birth certificate and a parent's ID are already in your wallet." },
        svc:[{ cat:"docs", re:/^Справка с места жительства/, t:{ tg:"Маълумотнома аз ҷойи зист", ru:"Справка с места жительства", en:"Proof of residence" } },
             { cat:"family", re:/^Справка о составе семьи/, t:{ tg:"Маълумотнома дар бораи ҳайати оила", ru:"Справка о составе семьи", en:"Household composition certificate" } }] },
      { t:{ tg:"Аз муоинаи тиббӣ мегузаред", ru:"Проходите медкомиссию", en:"You get the medical check" },
        p:{ tg:"Пеш аз кӯдакистон духтури дармонгоҳ кӯдакро муоина мекунад ва маълумотнома медиҳад.",
            ru:"Перед садом педиатр поликлиники осматривает ребёнка и выдаёт справку.",
            en:"Before kindergarten the clinic's paediatrician examines your child and issues a certificate." },
        svc:[{ cat:"health", re:/^Медицинская справка$/, t:{ tg:"Маълумотномаи тиббӣ", ru:"Медицинская справка", en:"Medical certificate" } }] },
      { t:{ tg:"Роҳхат мегиред", ru:"Получаете направление", en:"You receive the referral" },
        p:{ tg:"Вақте навбат расад, шӯъбаи маориф роҳхат мефиристад — барои ба расмият даровардани кӯдак 30 рӯз вақт доред.",
            ru:"Когда подойдёт очередь, отдел образования пришлёт направление — на оформление ребёнка в сад будет 30 дней.",
            en:"When your turn comes, the education office sends a referral — you have 30 days to enrol your child." } }
    ],
    faq:[
      { q:{ tg:"Кӣ бе навбат қабул мешавад", ru:"Кого принимают вне очереди", en:"Who gets priority" },
        a:{ tg:"Кӯдакони оилаҳои серфарзанд ва кӯдакони дорои маъюбӣ. Барои ин маълумотнома дар бораи ҳайати оиларо замима кунед.",
            ru:"Детей из многодетных семей и детей с инвалидностью. Для этого приложите справку о составе семьи.",
            en:"Children from large families and children with disabilities. Attach the household composition certificate for this." } }
    ] },

  { id:"school", glyph:"i-cat-edu", next:["kindergarten", "move", "baby"],
    kw:"школа школу первый класс запись в школу мактаб синфи якум school first grade enrol",
    t:{ tg:"Кӯдак ба синфи якум меравад", ru:"Ребёнок идёт в первый класс", en:"My child is starting school" },
    p:{ tg:"Сабт ба мактаб, маълумотномаи тиббӣ ва ҳуҷҷатҳо", ru:"Запись в школу, медсправка и документы", en:"School enrolment, medical note and papers" },
    lead:{
      tg:"Ба синфи якум кӯдаконеро қабул мекунанд, ки то 1 сентябр 7-сола мешаванд. Сабт ба мактабҳои ҷойи зист баҳор оғоз мешавад.",
      ru:"В первый класс принимают детей, которым к 1 сентября исполнится 7 лет. Запись в школы по месту жительства начинается весной.",
      en:"First grade takes children who turn 7 by 1 September. Enrolment at local schools opens in spring." },
    steps:[
      { t:{ tg:"Маълумотномаҳоро ҷамъ мекунед", ru:"Собираете справки", en:"You gather certificates" },
        p:{ tg:"Мактаб маълумотномаи тиббӣ ва тасдиқи суроғаро мепурсад — ҳарду онлайн фармоиш дода мешаванд ва ба ҳамён меоянд.",
            ru:"Школа попросит медицинскую справку и подтверждение адреса — обе заказываются онлайн и приходят в кошелёк.",
            en:"The school asks for a medical certificate and proof of address — both can be ordered online and arrive in your wallet." },
        svc:[{ cat:"health", re:/^Медицинская справка$/, t:{ tg:"Маълумотномаи тиббӣ", ru:"Медицинская справка", en:"Medical certificate" } },
             { cat:"docs", re:/^Справка с места жительства/, t:{ tg:"Маълумотнома аз ҷойи зист", ru:"Справка с места жительства", en:"Proof of residence" } }] },
      { t:{ tg:"Ба мактаб ариза медиҳед", ru:"Подаёте заявление в школу", en:"You apply to the school" },
        p:{ tg:"Аризаро дар мактаби ҷойи зист менависед; шаҳодатномаи таваллуд ва шиносномаро аз ҳамёни ҳуҷҷатҳо нишон диҳед.",
            ru:"Заявление пишете в школе по месту жительства; свидетельство о рождении и паспорт покажите из кошелька документов.",
            en:"You fill in the application at your local school; show the birth certificate and your ID from the wallet." },
        need:{ tg:["Шаҳодатномаи таваллуд", "Шиносномаи яке аз волидайн", "Маълумотномаҳо аз қадами аввал"],
               ru:["Свидетельство о рождении", "Паспорт родителя", "Справки из первого шага"],
               en:["Birth certificate", "A parent's ID", "The certificates from step one"] } },
      { t:{ tg:"Ба 1 сентябр омода мешавед", ru:"Готовитесь к 1 сентября", en:"You get ready for 1 September" },
        p:{ tg:"Мактаб дар моҳи август рақами синф ва номи муаллимро хабар медиҳад.",
            ru:"Школа сообщит номер класса и имя учителя в августе.",
            en:"The school tells you the class and the teacher's name in August." } }
    ] },

  { id:"abroad", n:8, glyph:"i-cat-passport", next:["job", "lost", "biz"],
    kw:"за рубеж за границу работа за границей загранпаспорт мигрант хориҷа муҳоҷир abroad work abroad migrant travel passport",
    t:{ tg:"Барои кор ба хориҷа меравам", ru:"Еду работать за рубеж", en:"I'm going to work abroad" },
    p:{ tg:"Шиносномаи хориҷӣ, маълумотномаҳо ва тарҷумаҳо", ru:"Загранпаспорт, справки и переводы", en:"Travel passport, certificates and translations" },
    lead:{
      tg:"Пеш аз сафар шиносномаи хориҷӣ гиред ва ҳуҷҷатҳоеро, ки корфармо мепурсад, омода кунед: маълумотнома дар бораи доғи судӣ, маълумотномаи тиббӣ ва тарҷумаи дипломҳо.",
      ru:"Перед поездкой оформите загранпаспорт и соберите то, что попросит работодатель: справку о несудимости, медицинскую справку и переводы дипломов.",
      en:"Before you go, get a travel passport and the papers an employer will ask for: a criminal record certificate, a medical certificate and translated diplomas." },
    steps:[
      { t:{ tg:"Шиносномаи хориҷӣ мегиред", ru:"Оформляете загранпаспорт", en:"You get a travel passport" },
        p:{ tg:"Аризаро онлайн медиҳед ва танҳо як бор барои сурат ва изи ангуштон ба марказ меоед.",
            ru:"Заявление подаёте онлайн, в центр приходите один раз — для фото и отпечатков.",
            en:"You apply online and visit a centre once, for your photo and fingerprints." },
        svc:[{ cat:"docs", re:/^Общегражданский заграничный паспорт/, t:{ tg:"Шиносномаи хориҷӣ", ru:"Загранпаспорт", en:"Travel passport" } }] },
      { t:{ tg:"Маълумотномаҳоро мегиред", ru:"Получаете справки", en:"You get certificates" },
        p:{ tg:"Аксари корфармоён ва раводидҳо маълумотнома дар бораи доғи судӣ ва ҳолати саломатиро мепурсанд.",
            ru:"Большинство работодателей и визовых служб просят справку о несудимости и о состоянии здоровья.",
            en:"Most employers and visa offices ask for a criminal record certificate and a health certificate." },
        svc:[{ cat:"docs", re:/наличии или отсутствии судимости/, t:{ tg:"Маълумотнома дар бораи доғи судӣ", ru:"Справка о несудимости", en:"Criminal record certificate" } },
             { cat:"health", re:/^Медицинская справка$/, t:{ tg:"Маълумотномаи тиббӣ", ru:"Медицинская справка", en:"Medical certificate" } }] },
      { t:{ tg:"Ҳуҷҷатҳоро тарҷума ва тасдиқ мекунед", ru:"Переводите и заверяете документы", en:"You translate and certify documents" },
        p:{ tg:"Дипломҳо ва шаҳодатномаҳо бо тарҷумаи тасдиқшуда ва, барои баъзе кишварҳо, бо апостил қабул мешаванд.",
            ru:"Дипломы и свидетельства принимают с заверенным переводом, а в ряде стран — с апостилем.",
            en:"Diplomas and certificates are accepted with a certified translation and, in some countries, an apostille." },
        svc:[{ cat:"justice", re:/^Удостоверение верности перевода документа/, t:{ tg:"Тасдиқи тарҷума", ru:"Заверение перевода", en:"Translation certification" } },
             { cat:"docs", re:/^Апостиль на официальных документах, выданных/, t:{ tg:"Апостил", ru:"Апостиль", en:"Apostille" } }] },
      { t:{ tg:"Ба наздикон ваколатнома мемонед", ru:"Оставляете доверенность близким", en:"You leave a power of attorney" },
        p:{ tg:"То наздиконатон бе шумо масъалаҳоро ҳал кунанд — масалан, ҳуҷҷатҳоро гиранд ё мошинро фурӯшанд.",
            ru:"Чтобы родные могли решать вопросы без вас — например, получить документы или продать машину.",
            en:"So your family can handle things while you're away — collect documents or sell a car, for example." },
        svc:[{ cat:"justice", re:/^Удостоверение доверенностей/, t:{ tg:"Ваколатнома", ru:"Доверенность", en:"Power of attorney" } }] }
    ],
    faq:[
      { q:{ tg:"Чӣ тавр аз фиреб эмин мондан", ru:"Как не попасть к мошенникам", en:"How to avoid fraud" },
        a:{ tg:"Корро танҳо тавассути агентиҳое ҷӯед, ки иҷозатнома барои ба кор ҷойгир кардан дар хориҷа доранд. Шиносномаи худро ба касе нагузоред.",
            ru:"Ищите работу только через агентства с лицензией на трудоустройство за рубежом. Никому не оставляйте свой паспорт.",
            en:"Only use agencies licensed to place workers abroad. Never leave your passport with anyone." } }
    ] },

  { id:"lost", n:7, glyph:"i-shield", next:["abroad", "car", "move"],
    kw:"потерял потеряла украли документы паспорт пропал гум дузд lost stolen documents passport",
    t:{ tg:"Ҳуҷҷатҳоро гум кардам", ru:"Потерял документы", en:"I lost my documents" },
    p:{ tg:"Бекоркунӣ, шиносномаи муваққатӣ ва иваз", ru:"Блокировка, временный паспорт и замена", en:"Blocking, a temporary passport and replacements" },
    lead:{
      tg:"Аввал ҳуҷҷатҳои гумшударо бекор кунед — то касе аз онҳо истифода набарад. Шиносномаи муваққатии рақамӣ фавран дар ҳамён пайдо мешавад.",
      ru:"Сначала заблокируйте потерянные документы — чтобы ими никто не воспользовался. Временный цифровой паспорт сразу появится в кошельке.",
      en:"First block the lost documents so nobody can use them. A temporary digital passport appears in your wallet straight away." },
    act:{ href:"#/emergency", t:{ tg:"Бекор кардан ва шиносномаи муваққатӣ", ru:"Заблокировать и получить временный паспорт", en:"Block them and get a temporary passport" },
          meta:{ tg:"Тақрибан 10 дақиқа · ройгон", ru:"Около 10 минут · бесплатно", en:"About 10 minutes · free" } },
    steps:[
      { t:{ tg:"Ҳуҷҷатҳои гумшударо бекор мекунед", ru:"Блокируете потерянные документы", en:"You block the lost documents" },
        p:{ tg:"Қайд кунед, ки чӣ гум шуд — ҳуҷҷатҳо фавран бекор мешаванд ва дар ҳамён шиносномаи муваққатӣ барои 30 рӯз пайдо мешавад.",
            ru:"Отметьте, что пропало, — документы аннулируются сразу, а в кошельке появится временный паспорт на 30 дней.",
            en:"Mark what's gone — the documents are cancelled at once and a 30-day temporary passport appears in your wallet." },
        svc:[{ href:"#/emergency", t:{ tg:"Реҷаи фаврӣ", ru:"Экстренный режим", en:"Emergency mode" },
               meta:{ tg:"Тақрибан 10 дақиқа", ru:"Около 10 минут", en:"About 10 minutes" } }] },
      { t:{ tg:"Агар ҳуҷҷатҳоро дузданд", ru:"Если документы украли", en:"If they were stolen" },
        p:{ tg:"Ба милитсия муроҷиат кунед — аризаро дар ҳар шӯъба додан мумкин аст. Рақами ариза ба бонк ва суғурта лозим мешавад.",
            ru:"Обратитесь в милицию — заявление о краже принимают в любом отделении. Номер заявления понадобится банку и страховой.",
            en:"Report it to the police — any station takes the report. Your bank and insurer will need its number." } },
      { t:{ tg:"Ҳуҷҷатҳои нав фармоиш медиҳед", ru:"Заказываете новые документы", en:"You order new documents" },
        p:{ tg:"Аризаҳо бо тамғаи фаврӣ мераванд; боҷро дар охир як бор месупоред.",
            ru:"Заявления уходят с отметкой о срочности; пошлину платите один раз, в конце.",
            en:"Applications go out marked urgent; you pay the fees once, at the end." },
        svc:[{ cat:"docs", re:/^Паспорт гражданина Республики Таджикистан/, t:{ tg:"Шиносномаи шаҳрванд", ru:"Паспорт гражданина", en:"National passport" } },
             { cat:"transport", re:/^Биометрическое водительское удостоверение/, t:{ tg:"Шаҳодатномаи ронандагӣ", ru:"Водительское удостоверение", en:"Driving licence" } },
             { cat:"family", re:/^Справка о выдаче дубликата свидетельства/, t:{ tg:"Нусхаи дубликати шаҳодатномаи САҲШ", ru:"Дубликат свидетельства ЗАГС", en:"Duplicate civil registry certificate" } }] }
    ] }
];

/* Situations without a hand-written page. Number in the catalogue: id, search icon.
   The id also names the picture: ekhizmat-icons/life-cards/cards/<id>.mjs. */
const PLAIN = {
  3:["divorce", "i-cat-family"],
  4:["name", "i-cat-passport"],
  5:["loss", "i-cat-family"],
  6:["passport", "i-cat-passport"],
  9:["arrival", "i-cat-visas"],
  10:["driving", "i-cat-transport"],
  12:["garage", "i-cat-transport"],
  14:["plot", "i-cat-land"],
  16:["study", "i-cat-edu"],
  17:["thesis", "i-cat-edu"],
  20:["illness", "i-cat-health"],
  21:["support", "i-cat-family"],
  22:["taxes", "i-cat-tax"],
  23:["notary", "i-cat-justice"],
  24:["court", "i-cat-justice"],
  25:["loan", "i-cat-finance"],
  26:["animals", "i-cat-agro"],
  27:["weapons", "i-cat-safety"],
  28:["leisure", "i-cat-culture"],
  29:["invention", "i-cat-ip"],
  31:["company", "i-biz"],
  32:["corporatetax", "i-cat-tax"],
  33:["hiring", "i-job"],
  34:["advertising", "i-biz"],
  35:["tenders", "i-biz"],
  36:["trade", "i-cat-customs"],
  37:["construction", "i-cat-gov"],
  38:["roadworks", "i-move"],
  39:["carriage", "i-move"],
  40:["carservice", "i-cat-transport"],
  41:["aviation", "i-move"],
  42:["food", "i-biz"],
  43:["clinic", "i-cat-health"],
  44:["academy", "i-cat-edu"],
  45:["farm", "i-cat-agro"],
  46:["vet", "i-cat-agro"],
  47:["tourism", "i-cat-culture"],
  48:["media", "i-cat-culture"],
  49:["bank", "i-cat-finance"],
  50:["jewellery", "i-cat-finance"],
  51:["lottery", "i-cat-finance"],
  52:["telecom", "i-cat-telecom"],
  53:["esignature", "i-cat-telecom"],
  54:["mining", "i-cat-subsoil"],
  55:["energy", "i-cat-utilities"],
  56:["hazard", "i-cat-safety"],
  57:["radiation", "i-cat-safety"],
  58:["nature", "i-cat-ecology"],
  59:["weather", "i-cat-ecology"],
  60:["certification", "i-cat-accred"],
  61:["organisation", "i-cat-gov"],
  62:["lawyers", "i-cat-justice"]
};

const LANGS = ["tg", "ru", "en"];
const names = o => ({ tg:o.tg, ru:o.ru, en:o.en });
/* the card's line: the first steps, as many as fit under a title */
function firstSteps(steps, lang){
  let line = steps[0][lang];
  for (const step of steps.slice(1)){
    const next = line + ", " + step[lang].replace(/^\p{Lu}(?=\p{Ll})/u, ch => ch.toLowerCase());
    if (next.length > 56) break;
    line = next;
  }
  return line;
}

const OFFICIAL = window.EKHIZMAT_SITUATIONS;
const services = s => s.steps.flatMap(step => step.services);
const idOf = n => PLAIN[n]?.[0] || WRITTEN.find(l => l.n === n).id;
/* the three situations of the same audience that share the most services, then the closest in the list */
function neighbours(s){
  const mine = new Set(services(s));
  return OFFICIAL.filter(o => o !== s && o.audience === s.audience)
    .map(o => ({ o, shared:services(o).filter(key => mine.has(key)).length }))
    .sort((a, b) => b.shared - a.shared || Math.abs(a.o.n - s.n) - Math.abs(b.o.n - s.n))
    .slice(0, 3).map(({ o }) => idOf(o.n));
}

/* every situation: the catalogue's list in its order, then the two pages it does not have
   (kindergarten and school). `name` is the title of the list, the page and the search; the
   home row keeps the citizen's own words (`t`). */
export const LIFE = OFFICIAL.map(s => {
  const written = WRITTEN.find(l => l.n === s.n);
  const name = names(s);
  const words = LANGS.map(lang => s[lang]).join(" ").toLowerCase();
  if (written) return { ...written, name, audience:s.audience, official:s.steps, kw:written.kw + " " + words };
  const [id, glyph] = PLAIN[s.n];
  return { id, n:s.n, glyph, name, audience:s.audience, kw:words, next:neighbours(s),
    p:Object.fromEntries(LANGS.map(lang => [lang, firstSteps(s.steps, lang)])),
    steps:s.steps.map(step => ({ t:names(step), keys:step.services })) };
}).concat(WRITTEN.filter(l => !l.n).map(l => ({ ...l, name:l.t, audience:"person" })));

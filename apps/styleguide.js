import { getLang, getTheme, setLang, toggleTheme } from '/design-system/js/preferences.js';
import { openDialog } from '/design-system/js/dialog.js';
import { toast } from '/design-system/js/toast.js';
import { popularIconTile, initPopularIcons, playPopularIcon } from '/design-system/js/service-icons.js';
import { renderQr } from '/design-system/js/qr.js';

// Read the rendered weights so the sample labels follow the shared type scale.
for (const row of document.querySelectorAll('#font-weights > div')) {
  row.firstElementChild.append(' · ' + getComputedStyle(row).fontWeight);
}

const theme = document.getElementById('theme');
const language = document.getElementById('language');
const density = document.getElementById('density');
function labels() { theme.textContent = getTheme() === 'dark' ? 'Light' : 'Dark'; language.textContent = getLang() === 'ru' ? 'TG' : 'RU'; }
theme.addEventListener('click', () => { toggleTheme(); labels(); });
language.addEventListener('click', () => { setLang(getLang() === 'ru' ? 'tg' : 'ru'); labels(); });
density.addEventListener('click', () => { const compact = document.body.dataset.density === 'compact'; document.body.dataset.density = compact ? 'comfortable' : 'compact'; density.textContent = compact ? 'Compact' : 'Comfortable'; });
document.getElementById('dialogDemo').addEventListener('click', event => openDialog({ title:'Тасдиқи амал', description:'Маълумот санҷида шуд. Амалро идома медиҳед?', trigger:event.currentTarget, actions:[{label:'Бекор кардан',className:'btn-sec'},{label:'Идома додан',className:'btn-pri',autofocus:true}] }));
document.getElementById('toastDemo').addEventListener('click', () => toast('Тағйирот сабт шуд', { kind: 'success', closeLabel: 'Пӯшидан' }));
document.getElementById('toastErrorDemo').addEventListener('click', () => toast('Принтер ҷавоб намедиҳад', { kind: 'error', text: 'PDF-ро зеркашӣ кунед ва аз ҷойи дигар чоп кунед', closeLabel: 'Пӯшидан' }));
renderQr(document.getElementById('sgQr'), 'styleguide');
labels();

// Preview the same icons and motion as the portal. Only the catalogue
// provides explicit replay buttons. On the portal a click opens the service.
const iconGrid = document.getElementById('sgServiceIcons');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const services = [
  ['transport', 'Нақлиёт', 'Транспорт', 'Transport'],
  ['certs', 'Маълумотнома', 'Справка', 'Certificate'],
  ['docs', 'Шиноснома', 'Паспорт', 'Passport'],
  ['tax', 'Андоз', 'Налоги', 'Taxes'],
  ['family', 'Оила', 'Семья', 'Family'],
  ['health', 'Саломатӣ', 'Здоровье', 'Health'],
  ['license', 'Иҷозатнома', 'Лицензия', 'Licence'],
  ['land', 'Амвол', 'Недвижимость', 'Property'],
  ['justice', 'Адлия', 'Юстиция', 'Justice'],
];
const hints = {
  tg: ['Барои дидани ҳаракат нишонаро пахш кунед ё курсорро болои он баред.', 'Ҳаракат дар танзимоти дастгоҳ маҳдуд шудааст.'],
  ru: ['Наведите курсор на значок или нажмите на него, чтобы увидеть анимацию.', 'В настройках устройства включено уменьшение движения.'],
  en: ['Hover over an icon or select it to play the animation.', 'Reduced motion is on for this device.'],
};
function renderServiceIcons() {
  const lang = getLang();
  document.getElementById('sgIconHint').textContent = hints[lang][reduced.matches ? 1 : 0];
  iconGrid.innerHTML = services.map(([category, tg, ru, en]) =>
    `<button class="sg-service-icon" type="button" ${reduced.matches ? 'disabled' : ''}>
      ${popularIconTile(category)}<span>${{ tg, ru, en }[lang]}</span>
    </button>`
  ).join('');
}
initPopularIcons(iconGrid);
iconGrid.addEventListener('click', event => {
  const card = event.target.closest('.sg-service-icon');
  if (card) playPopularIcon(card);
});
reduced.addEventListener('change', renderServiceIcons);
language.addEventListener('click', renderServiceIcons);
renderServiceIcons();

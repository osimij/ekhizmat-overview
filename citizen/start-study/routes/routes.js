// Same 100-unit grid and two line weights as the life-event drawings.
// The SMS takes the place of the QR code on the account phone.
const sms = `<g stroke="var(--ill-line)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <rect x="19" y="12" width="46" height="76" rx="6" fill="var(--ill-tint-2)"/>
  <rect x="24" y="21" width="36" height="58" rx="3" fill="var(--ill-paper)"/>
  <path d="M37 16.5h10M35 71h14" stroke-width="1.44"/>
  <path d="M48 28h31q6 0 6 6v16q0 6-6 6H57l-10 8v-8q-5-1-5-6V34q0-6 6-6Z" fill="var(--ill-tint-5)"/>
  <g fill="var(--ill-paper)" stroke-width="1.44">
    <circle cx="53" cy="42" r="2.8"/><circle cx="63.5" cy="42" r="2.8"/><circle cx="74" cy="42" r="2.8"/>
  </g>
  <path d="M74 21l3-7m3 10 7-4" fill="none" stroke-width="1.62"/>
</g>`;
const illustration = name => `<use href="/design-system/assets/illustrations.svg#ill-${name}"/>`;
const drawings = [sms, illustration('document-passport'), illustration('account-my-documents')];

const hero = ['start-phone','cat-passport','start-folder'].map(name =>
  `<use href="/design-system/assets/icons.svg#i-${name}"/>`);

function artwork(i, solid, view){
  const art = view === 'B2' && i === 1 ? illustration('document-id-card') : drawings[i];
  return `<div class="route-picture" aria-hidden="true">
    <svg class="route-object ${solid ? 'solid' : 'moment-art'}" viewBox="0 0 ${solid ? '24 24' : '100 100'}">
      ${solid ? hero[i] : art}
    </svg>
    ${view === 'B1' && i < 2 ? `<svg class="route-trail" viewBox="0 0 240 54" preserveAspectRatio="none" fill="none">
      <path d="M3 36C64 -6 167 1 231 36" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="1 7"/>
      <path d="M224 39l10-2-4-9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>` : ''}
  </div>`;
}

export function routeMarkup({view,title,step,t}){
  const solid = view === 'B4';
  const help = i => `<a class="start-how" href="#/help/sign-in">${t(i === 1 ? 'start.how' : 'start.2.how')}</a>`;
  const inlineHelp = view === 'B2';
  const actions = `<div class="route-buttons"><span data-login></span>${inlineHelp ? '' : help(1)}</div>`;
  const list = [0,1,2].map(i => `
    <li>
      ${artwork(i,solid,view)}
      <div class="route-stop"><span class="start-n">${i+1}</span><small>${step(i+1,'k')}</small></div>
      <h3>${t(`start.${i+1}.t`)}</h3>
      <p>${t(`start.${i+1}.p`)}</p>
      ${inlineHelp && i < 2 ? help(i+1) : ''}
    </li>`).join('');
  return `<div class="study route ${view}">
    <div class="route-intro">${title}${view==='B5' ? '' : actions}</div>
    <ol>${list}</ol>
    ${view==='B5' ? actions : ''}
  </div>`;
}

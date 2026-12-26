import layers from '/design-system/assets/icon-layers.json';
import '../css/service-icons.css';

export const CAT_ICONS = {
  docs:"i-cat-passport", family:"i-cat-family", edu:"i-cat-edu", health:"i-cat-health",
  transport:"i-cat-transport", land:"i-cat-land", tax:"i-cat-tax", justice:"i-cat-justice",
  certs:"i-cat-cert", culture:"i-cat-culture", gov:"i-cat-gov", other:"i-cat-other",
  license:"i-cat-license", accred:"i-cat-accred",
  /* the new portal's categories (docs/portal-catalogue); labor and trade reuse the job and shop drawings */
  visas:"i-cat-visas", utilities:"i-cat-utilities", labor:"i-job", trade:"i-biz",
  finance:"i-cat-finance", customs:"i-cat-customs", ip:"i-cat-ip", telecom:"i-cat-telecom",
  agro:"i-cat-agro", ecology:"i-cat-ecology", subsoil:"i-cat-subsoil", safety:"i-cat-safety",
  /* no drawing of their own yet: the moving van, the palace and the checked rosette stand in */
  roads:"i-move", building:"i-cat-gov", standards:"i-cat-accred"
};
/* each category keeps its own semantic gouache hue (ekhizmat-icons/icons3.mjs
   and catalogue.mjs, `why`): midnight navy for identity, bright sky blue for family, rose for
   health, deep treasury emerald for taxes & fines, sunny marigold for culture
   & sport, terracotta for hearth & land, calm slates and blues for agencies and law. */
export const CAT_TILES = {
  docs:"t-navy", family:"t-sky", edu:"t-indigo", health:"t-rose",
  transport:"t-cyan", land:"t-terra", tax:"t-emerald", justice:"t-violet",
  certs:"t-teal", culture:"t-amber", gov:"t-steel", other:"t-gray",
  license:"t-slate", accred:"t-olive",
  visas:"t-teal", utilities:"t-cyan", labor:"t-slate", trade:"t-blue",
  finance:"t-emerald", customs:"t-terra", ip:"t-pink", telecom:"t-sky",
  agro:"t-toffee", ecology:"t-green", subsoil:"t-umber", safety:"t-coral",
  roads:"t-indigo", building:"t-steel", standards:"t-olive"
};

let clipId = 0;

export function popularIconTile(category) {
  const icon = CAT_ICONS[category] || 'i-cat-other';
  const tone = CAT_TILES[category] || 't-gray';
  return `<span class="tile pop-icon-tile ${tone}" aria-hidden="true">${popularIcon(icon)}</span>`;
}

const use = (id, part = '') =>
  `<use ${part ? `class="pop-part-${part}" ` : ''}href="/design-system/assets/icons.svg#${id}"/>`;

function popularIcon(icon) {
  if (!layers[icon]) return `<svg>${use(icon)}</svg>`;
  return `<svg viewBox="0 0 24 24" class="pop-icon ${icon}">${serviceIconParts(icon)}</svg>`;
}

// The cards and getting-started sequence animate the same sprite layers.
// Coordinates and pivots are in the sprite's 24 × 24 viewBox.
export function serviceIconParts(icon) {
  if (!layers[icon]) return use(icon);
  // Each windshield and receipt needs its own clip when an icon repeats.
  const clip = `pop-clip-${++clipId}`;
  const part = name => use(`${icon}-${name}`, name);
  let drawing = layers[icon].map(part).join('');
  switch (icon) {
    case 'i-start-phone':
      drawing = part('device') + `<g class="start-message">${part('bubble')}${part('dot1')}${part('dot2')}${part('dot3')}</g>`;
      break;
    case 'i-start-folder':
      drawing = part('back') + `<g class="start-file">
        <g class="start-writing" transform="translate(12 12) scale(1.1 1.16) translate(-12 -12)">${use('i-start-folder-sheet')}</g>
        ${part('sheet')}
        <g class="start-writing" transform="rotate(-6 12 12) translate(1 1) scale(.85)">
          ${use('i-cat-cert-line')}${use('i-cat-cert-sign')}
        </g>
      </g>` + part('flap');
      break;
    case 'i-cat-transport':
      // The reflection is another instance of the glass, so it can't escape
      // the windshield. Only the diagonal opening travels across it.
      drawing += `<clipPath id="${clip}"><rect class="pop-sweep" x="-2" width="3" height="12"/></clipPath>
        <g class="pop-reflection" clip-path="url(#${clip})">${part('glass')}</g>`;
      break;
    case 'i-cat-passport':
      // The shoulders and both lines start at x = 9.4 after scaling.
      drawing = part('pages') + `<g class="pop-id">
        <g transform="translate(8.44 3.75) scale(.48)">${use('i-cat-family-left')}${use('i-cat-family-shoulders')}</g>
        <g transform="translate(4.6 7.15) scale(.85)">${use('i-cat-cert-line')}${use('i-cat-cert-sign')}</g>
      </g>` + part('cover');
      break;
    case 'i-cat-family':
      drawing += `<g class="pop-love">${use('i-cat-health-heart')}</g>`;
      break;
    case 'i-cat-tax':
      drawing = part('slip') + part('receipt') +
        `<clipPath id="${clip}"><rect x="4" y="5" width="13" height="13"/></clipPath>
         <g clip-path="url(#${clip})">${part('percent')}
           <g class="pop-entries">${use('i-cat-cert-line')}${use('i-cat-cert-sign')}</g>
         </g>`;
      break;
    case 'i-cat-land':
      drawing = part('house') + `<g class="pop-doorway">${part('door')}</g>` +
        part('door') + part('window') + part('tree');
      break;
    case 'i-cat-justice':
      drawing = part('stand') + `<g class="pop-balance">
        <g class="pop-tray-left">${part('left')}${part('leftPan')}</g>
        <g class="pop-tray-right">${part('right')}${part('rightPan')}</g>
        ${part('beam')}</g>`;
      break;
  }
  return drawing;
}

// Finish a single gesture even if the pointer leaves. Re-entering mid-gesture
// keeps the current frame, and a stationary pointer never starts a loop.
export function playPopularIcon(card) {
  const icon = card.querySelector('.pop-icon');
  if (!icon || icon.classList.contains('is-playing') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  icon.classList.add('is-playing');
  const animations = icon.getAnimations({ subtree: true });
  Promise.allSettled(animations.map(a => a.finished)).then(() => icon.classList.remove('is-playing'));
}

export function initPopularIcons(grid) {
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  grid.addEventListener('pointerenter', event => {
    if (!hover.matches || event.pointerType === 'touch' || event.target.parentElement !== grid) return;
    playPopularIcon(event.target);
  }, true);
}

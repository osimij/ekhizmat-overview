# eKhizmat service icons: how to draw the next one

This is the contract for the coloured pictograms in the hero catalogue and Popular Services (pack 3, `icons3.mjs`).
Give an agent a list of subjects and this file, and the new icons should look like the same hand drew them.

Small interface icons (search, chevrons, close) are a different family. They are not covered here.

<p>
<img src="v3/svg/cat-passport.svg" width="64" alt="Passport"> <img src="v3/svg/cat-transport.svg" width="64" alt="Car">
<img src="v3/svg/cat-land.svg" width="64" alt="House"> <img src="v3/svg/cat-cert.svg" width="64" alt="Certificate">
<img src="v3/svg/cat-gov.svg" width="64" alt="Palace"> <img src="v3/svg/cat-culture.svg" width="64" alt="Trophy">
<img src="v3/svg/cat-tax.svg" width="64" alt="Receipt"> <img src="v3/svg/cat-accred.svg" width="64" alt="Rosette">
</p>

## Ask for icons

Paste the list into the chat, or save it in `requests/` using [requests/_TEMPLATE.md](requests/_TEMPLATE.md). A raw list of names is enough. The agent then:

1. Reads this guide and looks at the pack, large: `node ekhizmat-icons/study.mjs <any study> --png <dir>`, or `index.html`.
2. Writes the brief to `requests/<yyyy-mm>-<name>.md`: subject, slug, hints, and three ideas each.
3. Draws `studies/<same name>.mjs`. Copy the shape of [studies/2026-12-service-categories.mjs](studies/2026-12-service-categories.mjs).
4. Runs `node ekhizmat-icons/study.mjs <name> --png <dir>`, **opens the PNGs**, fixes what looks weak and repeats. Two or three rounds is normal.
5. Gets a critique from an agent that did not draw them and has not read the reasons ([The critique](#the-critique)). Fixes or drops what it fails.
6. Shows `studies/<name>/index.html`: every idea at 88, 40 and 28 px, light and dark, next to the icons already in the hero.
7. Waits for the choice. Nothing reaches the app before that (see [Put a chosen icon in the app](#put-a-chosen-icon-in-the-app)).

## The idea behind the style

**Cut paper, one subject, one colour.** Each icon is a small object built from two or three big pieces of coloured paper: a dark piece, a light piece of the same colour, and small white details.

- **An object you could hold or stand in front of.** A receipt, a car, a pair of scales. Not an abstract sign for an idea.
- **Solid shapes, never outlines.** Outline icons were tried and rejected: whatever they show, they look like stock.
- **The colour speaks first.** Each subject has its own hue, chosen for a reason that can be said in one sentence.
- **Round and sturdy.** Shapes are plump and planted. Nothing is thin, sharp or fussy.
- **Clean edges.** No wobble, texture, gradient, shadow or perspective. A wobbly hand-cut edge was tried and rejected.
- **One or two details that carry meaning.** The percent sign makes the paper a fine. The seal makes the sheet official. A detail that adds no meaning goes: the user had the ribbon tails taken off the © seal because they made it look decorative.

## Anatomy

| Part | Class | Rule |
| --- | --- | --- |
| Dark tone | `B()` | The main mass. It leads: 45–80% of the inked area, never under 33%. |
| Light tone | `K()` | One clear second piece: a page behind, a roof, a lid, a seal. A mark that is whole without it (the heart, the © seal) may skip it: set `oneTone`. 9–60%. |
| Paper white | `W()` | Small details only, and only on top of a coloured piece. 0–19%, up to 26% when a white ring is the subject. |

White turns into the panel colour in the dark theme, and the dark and light tones swap brightness. So white never forms an outer edge (it would vanish on a white card), and a white detail sits on the dark tone. White on the light tone is too faint for anything the icon depends on.

**Grid and size**, measured from the 20 icons in the pack:

| | |
| --- | --- |
| Artboard | 24 × 24, nothing outside 1.5–22.5 |
| Size | 17–21 wide, 15–20 high; the longer side at least 18.5. Tall objects may be slim (from 12 wide) if they use the full height |
| Ink | 24–58% of the artboard, 19% for a slim object. Centred within 0.85 |
| Pieces | 2–4 large shapes, then details. 3–8 paths is typical |

**Shapes**

| | |
| --- | --- |
| Corners | continuous, never a plain arc: `R`, `R4` and `poly` ease in and out of the turn. One main radius of 2.4–3 on the big piece, 0.8–1.6 on second pieces, 0.3–0.7 on small ones |
| Crisp points | where the object is crisp: a leaf tip, an umbrella rib, a collar. Round the object, keep the cuts sharp |
| Bars and lines | round ends, 1.5–1.9 thick. Text is two bars, long then short |
| Holes and dots | radius 0.85 or more |
| Gap between pieces | one width in the whole icon, 1.1–1.4. Less than 1 closes up at 28 px |
| Viewpoint | straight on and upright. A tilt only when the object needs it: a pen, a pickaxe, a ship's crane |
| Wheels, feet, bases | everything stands on something, with a white gap round each wheel |

## Colour

One hue per icon, always as its dark and light pair. The pairs are in `PALETTE3` (`icons3.mjs`) for both themes. In drawings, name the hue and never write a hex.

| Hue | Says | Used by |
| --- | --- | --- |
| navy | state identity | Documents and passport |
| sky | openness, air | Family, communications |
| cyan | the road, water | Transport, utilities |
| blue | trade | Shop, business and trade |
| indigo | study, capability | Education, finding work |
| steel | institutions | Agencies |
| slate | regulated work | Licences, labour |
| teal | in order, verified | Certificates, moving, visas (not final) |
| emerald | money | Taxes and fines, finance |
| green | living nature | Ecology |
| olive | merit, the field | Accreditation |
| amber | light, celebration | Culture and sport, retirement |
| terra | clay, freight | Land and housing, customs |
| coral | new life, alert | Birth, safety |
| rose | the middle of the user's pink-to-red heart (#eb566e), always flat | Health |
| pink | festivity, ideas | Wedding, intellectual property |
| violet | law | Justice |
| gray | everything else | Other services |
| umber | bare earth | Subsoil |
| toffee | a cow's coat | Agriculture |

- A common subject stays plain and gets drawn well: one object, two solid pieces, nothing hidden inside. For Ecology the user sent back four leaves in a row: a plain one ("like everyone does"), one with mountains inside ("gimmick"), and two with cut veins ("a cheap illustration"). Lines and cuts drawn over a shape to make it interesting read as cheap. A plain broad tree was right: one dark crown of three soft masses, a light trunk with three short branches on it. A tree built like the SF Symbols one (five lobes, boughs parted by white cuts) was drawn on request and lost to it, partly because it read as broccoli.
- **Judge at 24 px first.** The visa card with a photo, a plane and a coded strip looked right large and turned to noise in the grid. One card holds one mark. If a drawing needs three things inside a frame, pick another drawing.
- **Centre by eye, not by origin.** A tilted plane placed at the middle of its own coordinates sat a unit too far left and low, and the user saw it. Measure the drawn edges and leave equal space, and keep a mark to about 60% of the card's width.
- **The big piece carries the strong tone.** A light page with a dark plane on it looked washed out beside the rest, and the user sent it back. Make the page the dark tone and cut the marks out of it in paper white.
- **No thorns.** Where two outlines meet at a narrow angle, round the tip or move the meeting point. The user marks these.
- Start from the meaning, then check the neighbours: two icons side by side in the catalogue never share a hue, nor two shades of one colour (olive beside green was sent back). Keep new hues clean and bright: a dulled, brownish yellow (ochre) was called ugly, and yellow itself was turned down for the cow in favour of brown.
- Two subjects may share a hue when they share the meaning (taxes and finance are both money). Say so in `why`.
- **Red is not available.** It means an error in the portal. Coral is the closest, for alert or warmth.
- Avoid a new hue. If none of the 20 can carry the meaning, add a pair to `NEW_HUES` in the study with light and dark values, at the same strength as its neighbours: a dark tone like `#96694c`, a light tone like `#dcbfa6`. In the dark theme the order flips.

## Marks that keep one meaning

Reuse these instead of inventing a rival, and never use one for something else.

| Mark | Means | Helper |
| --- | --- | --- |
| Wavy seal | issued by the state | `waveSeal` |
| Percent | money owed | in `cat-tax` |
| Eight-pointed star | eKhizmat itself. Not on coins: at 28 px it reads as a machine nut | `star8Soft` |
| Five-pointed star | winning | `star5` |
| Ribbon medal | a permission granted | in `cat-license` |
| Tick | checked and passed | `check` |
| Plus | medicine | in `cat-health` |

## Choosing what to draw

Give three ideas that differ in **object**, not in detail. Leave out a filler:

- **A** the hint from the brief, or the most expected object
- **B** the second hint, or the object from the person's side: what they hold, wear or meet
- **C** a less expected one that covers the whole name, if it stays a plain object. An umbrella over a coin for «Финансы и страхование» said both words, and the user still removed it: a safe is one thing you know at once.

For an abstract category, draw the **object a person handles**, then add at most one thing that belongs to its definition. A person in front of a globe says «foreign citizen»; a globe on a stand says «school». A drop with a bolt says water and power; a tap says only water. Things beat processes: a parcel is clearer than «delivery».

Then test each idea:

1. **Cover the label.** Would someone in Khujand or Khorog name the subject within a second?
2. **Check the pack for a twin.** A new passport beside the passport needs a different object, not a different detail. Two chosen icons should not both be bulbs.
3. **Prefer what is seen here.** A cypress, an арча, a гаҳвора, a domed hall. Never a flag, the state emblem, a religious sign or another country's symbol.
4. **No letters or currency signs**, apart from © and %, which are signs in every language of the portal.
5. **Know what the sign already means.** A plain bulb is an idea, a plain globe is a language, an even stack of coins is a database, two peaks are a missing picture, a «!» triangle is an app error, a shield with a tick is an antivirus. The user turned down a shield for Safety, so danger is a warning cone. The insurance umbrella was removed too; finance is a safe. No sickle, no crossed tools, no pig, and no wheat bent into a wreath (the state emblem).
6. **Reuse first.** If the pack already has the right object (`job`, `biz`), offer it as one of the ideas.

## Drawing

The first set of 36 followed every number above and was still called ugly. An independent critic passed 3 of them. The reason was always the same: **the icons were assembled from circles, boxes and pills, not drawn.** So:

1. **One contour first.** Draw the whole object as a single black shape and look at it. If you can list the circles and pills it is made of, draw it again. Only then cut it into tones.
2. **Let widths change.** A tap swells at the valve and narrows at the neck. A handle widens towards the grip. A stem bends into its leaf. Constant thickness is what makes a drawing look like a kit.
3. **Set a straight side against a curved one.** Put the curves where the object is recognised (the spout, the brim, the leaf edge) and leave the rest plain.
4. **True proportions, then one exaggeration.** Tall things stay tall. Push the part that names the object by 15–25% and shrink the rest: the car has wide hips and tiny mirrors, the house too much roof.
5. **Three sizes.** One dominant mass, one second piece, one small detail. Two equal pieces compete.
6. **Overlap clearly or leave the full gap.** Shapes that just touch look like a mistake. Where one piece passes in front of another, cut a white gap that follows the front one: draw the front shape again in `W`, larger by the gap, before painting it.
7. **The light tone is a real part.** A lid, a brim's rib, the page behind, the far side of a leaf. Never a stripe that means nothing.
8. **One witty true detail, inside the object.** The torn hem of the receipt, the cow's nostrils, the vent slots of the hard hat. A coin or an arrow placed next to the object is not a detail, it is a second icon.
9. **Take away until it breaks, then put one thing back.**
10. **Equal weight, not equal box.** A solid square is smaller than a circle; a tap or a wheat ear reaches further than both. Finish with `settle(scale, dx, dy, …)` and compare in the catalogue.

### The tools

`shapes.mjs` has everything. Start with the first two:

| | |
| --- | --- |
| `curve(points)` | The calmest curve through a few points. `[x, y]` flows through; `[x, y, r]` is a corner softened over `r` (0 is sharp); two corners in a row make a straight side |
| `sym(points, cx)` | List the left half from the top down, get the whole outline. For anything seen from the front |
| `poly(points, r)`, `R`, `R4` | Straight-sided pieces with continuous corners |
| `settle(s, dx, dy, svg)`, `group(transform, svg)` | Final optical size and centring; a tilt |
| `C E pill arc` | True circles and bars only: wheels, eyes, coins, text lines, radio waves |
| `waveSeal star8Soft star5 gear check arrow` | Marks |

```js
a: { draws: 'A cow, for both the farm and the vet',
  svg: … +
    B(curve(sym([[12, 4], [8.2, 4.8], [6.5, 8.2], [7.1, 12.6], [7.7, 17], [12, 20]]))) +      // the head: five points and their mirror
    K(curve(sym([[12, 14.4], [8.6, 14.1], [5.9, 17.2], [8, 21], [12, 21.8]]))) + … },         // the muzzle, wider than life
```

- Use few points, at the places where the outline turns: its topmost, widest and lowest places. More points make lumps.
- A straight bottom needs two corners (`[4, 22, .5], [20, 22, .5]`). Without them the curve bulges below the ground line.
- Never copy or trace another set. SF Symbols are licensed only for apps on Apple devices, so their outlines cannot go in the portal. Study how they are built, then draw your own.
- Paint back to front. The order of calls is the order of the paper.
- Paths use the evenodd rule. A circle inside a circle in the **same** call is a hole. Solids that overlap need **separate** calls, or the overlap turns into a hole.
- Only filled `<path>` elements inside `<g>`. No strokes, masks, clips, filters or gradients: Figma, the sprite and the hover animation all depend on it.
- `draws` says what is drawn in a few plain words. `why` gives the reason for the hue in one sentence.

## Before showing it

`study.mjs` measures margins, size, centring, ink and the balance of tones, and exits with 1 if one is off. The numbers cannot see a bad drawing, so open the PNGs and check by eye:

- [ ] At 28 px the object is still recognisable and no detail has turned to noise.
- [ ] Squint at the catalogue: no new icon is heavier, lighter, smaller or busier than the first twelve.
- [ ] Filled all black, the outline alone still names the object.
- [ ] It does not look like something else. Caught so far: a passport globe that looked like a washing machine, a mountain like a tent, a bag like a padlock, a staff badge on straps like an old television, a pickaxe like a sickle, an amber water drop like oil.
- [ ] The dark theme reads as well as the light one.
- [ ] Pieces of the same tone do not merge where they touch.
- [ ] Neighbours have different hues, and no two chosen icons share an object.

## The critique

The hand that drew an icon cannot see its faults, and passing the measured checks says nothing about beauty. Before the user sees anything, give the PNGs to a separate agent that has not read the brief's reasoning. Ask it, for each icon, for beauty and recognition out of 10, what it could be mistaken for, a verdict (ship, fix, drop) and the one correction that matters most. Name the bar: the car, house, trophy, receipt and scales. Redraw everything under 7. Show the user fewer ideas rather than a weak one.

## Put a chosen icon in the app

Only after the user has chosen.

1. Move the drawing (and any helper only it uses) from the study into `catalogue.mjs` as `cat-<short-name>` with `ru`, `hue`, `why`, `draws` and `svg`, and point the study's variant at `CATALOGUE['cat-<short-name>'].svg`, so there is one drawing. `catalogue.mjs` may import `shapes.mjs`; `icons3.mjs` may not (it would be a circular import). If an existing icon already fits, add nothing and use its symbol in step 4.
2. New hue only: add the pair to `PALETTE3`, `--ic-<hue>` and `--ic-<hue>-2` to `design-system/tokens/color.css` for both themes (with `--h-<hue>-bg` and `--h-<hue>-fg`), and a `.t-<hue>` class to `design-system/css/components.css`.
3. Run `node ekhizmat-icons/build.mjs`. It adds `#i-cat-<short-name>` to `design-system/assets/icons.svg`. Never edit the sprite by hand.
4. Map the category in `CAT_ICONS` and `CAT_TILES` (`design-system/js/service-icons.js`).
5. Update the colour table above, then run `npm run lint:design-system` and `npm test`.

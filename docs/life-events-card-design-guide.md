# Life-event cards: design guide

How the picture cards for life situations look, why, and how to make a new one that belongs to the set. For people and for AI agents.

It covers the picture. Where the cards stand on the site, their text sizes and spacing are in [design-guide.md](design-guide.md), «Citizen life situations» and «Citizen home». The official list of situations is [portal-catalogue](portal-catalogue/README.md).

![All 64 cards by day](images/life-cards/set-day.webp)

## 1. The idea in five lines

1. **One real thing in a quiet place.** A cradle by a window. A suitcase ready to go. No people, no story, no symbols.
2. **One pastel for the whole place.** The floor, the wall and the hills are close steps of one of the site's six pastels.
3. **A few soft colours for the thing.** Six inks at most, two or three of them doing most of the work.
4. **Simple solid shapes, flat inks.** You see the angle and the volume, but it is a printed picture, not a 3D render. On the site it is an SVG: plain shapes, one colour each.
5. **The top is empty.** That is where the words go.

If a new card needs a sentence to explain it, choose another thing.

## 2. Anatomy

![Anatomy of a card](images/life-cards/anatomy.webp)

All heights are measured from the foot, in **card widths**. The picture is 3:4, so its top is at 1.33.

| Part | Rule |
| --- | --- |
| Highest point of the thing | **0.82 at most.** The words stand above this line. `check.mjs` measures it. |
| Foot of the thing | About 0.03. Nothing is cut by the bottom edge. |
| Width of the thing | 0.7 to 0.9 of the card, roughly centred. The shadow does not count. |
| Behind the words | One flat colour. Only a pale window, arch, disc or cloud may reach up there. |
| Running off the edge | Only things that really go on, and only at the sides: rails, a fence. |

The card on the site can be taller than the picture (long titles, phones). It then continues in the flat colour at the top of the picture, so **never put a gradient, a texture or a dark shape at the top**.

## 3. Choosing the thing

Ask: *what would lie on the table, or stand in front of you, on that day?*

- **Take the thing, not the symbol.** Moving home is boxes and a lamp, not a house with an arrow. A name change is a name card being rewritten, not a person icon with a pencil badge.
- **Take what people here know**: a gahvora, a tapchan, a tandoor with round bread, folded quilts, a stall at the bazaar. Do not force it: a bus is just a bus.
- **One main thing, up to two small ones** that complete the thought: a medicine bottle, a thermometer, tea.
- **A different outline from every other card.** At 170 px wide you recognise a card by its outline and colour. Look through section 12 first.
- **Events that belong together may share things.** Marriage is one pile of quilts with two rings; divorce is the same quilts in two piles with one ring each.
- **Be gentle.** The death of a loved one is two white tulips (an even number, as people bring them), not a grave. Illness is a bedside table, not a hospital bed.

Never draw:

| Not this | Because |
| --- | --- |
| People, hands, faces | They bring age, sex and dress into a card that is for everyone. The vet's dog and the sheep are allowed: they are the subject. |
| Words, letters, numbers, prices | The site speaks three languages. Text on paper is drawn as lines. |
| Arrows, ticks in circles, plus signs, badges | That is an icon's language. Official marks that are part of the real thing are fine: a hazard label, a tick on a shield. |
| A red cross on white | A protected emblem. Medicine uses a green or blue cross. |
| The state emblem, flag, real logos | A passport carries a plain gold ring instead. |

## 4. Colour

![The colours](images/life-cards/colours.webp)

### The place: one pastel in five steps

The colour is chosen by name: `pink`, `cream`, `green`, `mint`, `blue`, `lavender`. Everything that is not the thing uses only its five steps.

| Step | Lightness, chroma | Used for |
| --- | --- | --- |
| `WALL` | L .945, C .024 | the wall, the sky, the top of the card |
| `LOW` | L .926, C .032 | a band on the wall, the verge, a far edge |
| `FLOOR` | L .908, C .040 | the floor, the ground, the road |
| `SHAPE` | L .890, C .046 | hills, trees, buildings, a rug |
| `LIGHT` | L .985, C .008 | window light, an arch, a disc, clouds |

Hues (OKLCH): pink 4, cream 84, green 155, mint 192, blue 252, lavender 282. **Do not add a seventh**, and do not make one stronger: these are the site's own tints.

Which one?

- Not the colour of the three cards before or after it in the list (there are four in a row on a computer). `check.mjs` tells you.
- One that lets the thing stand out: no blue safe on blue. A thing may have a part in the card's hue when it is clearly darker.
- When two still fit, the calmer one for a sad subject, the warmer one for food, home and family.

### The thing: named inks only

Take inks from the table by name (`ink.wood`, `ink.coral`). Each has three tones: lit, turned away, deep. Never type a hex value into a card.

- **Six inks at most.** Aim for one main colour, one or two companions, one small accent.
- A white thing is `plaster` when it has sides (a van, a building) and `white` when it is flat (paper).
- Big dark areas are `slate`. `glass` and `dark` are for car windows and tyres. There is no black.
- Metal is `steel` or `gold`, flat. No shine.

If nothing fits, add an ink to `kit.mjs` with `soft(L, C, h)`: lightness .74 to .91, chroma .12 at most. First try to do without.

## 5. Shape, camera and light

These are the same for every card. They are what makes 64 pictures one set.

| | |
| --- | --- |
| Camera | From the right and a little above: turned 30°, looking down 24°, no perspective (parallel lines stay parallel). Low long things (the two cars) use 15°. |
| Light | One sun, from the upper left and in front. |
| Tones | Three per ink: tops are light, sides are the ink itself, what turns away is deep. No gradient between them. |
| Shadow | One flat shape on the floor, falling to the right, in a darker step of the card's colour. |
| Edges | Slightly rounded, clean and sharp at any size. |

**Detail.** Draw the parts that say what the thing is, then stop. A tractor needs its big and small wheels, the cab and the exhaust pipe; it does not need lights inside the cab. A line for a seam, a plank or a quilted square is welcome when it follows the form. A useful limit: if a detail is not visible on a card 170 px wide, it must at least not disturb there.

**Proportions** are a little stout and simple, never toy-like, and the thing must be right: a car has the car's stance, a roller has two drums. If you are not sure how it is built, look at photographs first.

## 6. The place

Pick the simplest that fits. It is never the subject.

| Place | When | Code |
| --- | --- | --- |
| A room | things from home, a desk, paper, tools | `room({ on: 'window' })`, or `'arch'`, `'disc'`, `'band'`; `rug` for a rug |
| Outdoors | buildings, machines, animals | `outside({ back: [hill(…), poplar(…), cloud(…)] })`; `wall` for a low garden wall |
| A road | cars and buses | `road({ back: [peak(…)] })` |

One quiet mark on the wall is enough. Outdoors, two or three shapes: `peak`, `hill`, `poplar`, `fir`, `tree`, `block` (a far building), `cloud`. Keep them away from the thing's outline: a peak behind a tent's peak makes one confusing shape.

## 7. Night

![All 64 cards by night](images/life-cards/set-night.webp)

Every card has a second picture for the dark theme: the same scene after sunset. The printer makes it: the place turns into a deep grey tint of its hue, the thing is dimmed.

If the thing has a light of its own (a lamp, a doorway, a screen, a tent with somebody in it), name that ink in `glow` and it stays lit. One light per card, and only a real one. Always look at the night picture too.

## 8. Three pictures from one drawing

![Card, night, page](images/life-cards/example.webp)

| File in `apps/citizen/assets/life-scenes/` | What | Where |
| --- | --- | --- |
| `<id>.svg`, `<id>-dark.svg` | the thing in its place, 3:4 | the card: the home row, the full list, «other situations» |
| `<id>-page.svg`, `<id>-page-dark.svg` | the thing and its shadow with nothing behind them, cut to its height; the page's own colour shows through | the head of the guide page |
| `sky.json` | the flat colour at the top of each card | the background of the card and of the page's head |

You draw once. The commands below make all of them. Never edit these files by hand.

**Why SVG, and how.** Until 2026-12-27 these were WebP pictures. As SVG they look the same, stay sharp at any size, weigh about half and can be opened in Figma. Nobody draws the SVG: `render.mjs` gives every pixel exactly one ink, and `pack.py` follows the borders between the inks and writes them down as curves. This only works while the inks are flat, which is one more reason never to add a gradient, a blur or a texture.

A usual card has 30 to 150 shapes and travels as 2 to 8 KB; the most detailed one, the lottery drum, has 260 and 12 KB. `pack.py` prints both numbers. If a new card goes over 150 shapes, take away detail that nobody sees at 170 px.

## 9. What was tried and rejected

The owner of the product has already said no to these. Do not bring them back.

| Tried | Verdict |
| --- | --- |
| Ikat and other ornament as the style | too much, overdone |
| Strong, saturated colours | too much contrast, the colours pop out |
| Everything beige | completely off: the site's pastels were meant, not one brown family |
| Deep dark grounds by day | not approved |
| Realistic, glossy objects | a firm no |
| Soft 3D renders | the site has nothing 3D |
| Flat front views, thin gaps between parts | they look like icons |
| Bright flat scenes with a certificate behind | clip art |
| A small cut-out on an even fill | looks like a sticker |
| A short toy car | replaced by a long, low fastback |

## 10. Making a new card

Everything is in [`ekhizmat-icons/life-cards/`](../ekhizmat-icons/life-cards/). You need Node, Google Chrome and Python with Pillow, NumPy and SciPy. Run the commands in that folder.

**1. Write one line.** The event, then the thing: «Getting letters at a new address: the postbox by the gate, one letter just put in». It becomes the comment on top of the card. If the line is hard to write, the idea is not ready.

**2. Copy the nearest card** in `cards/` to `cards/<id>.mjs`. The id is lowercase Latin letters only and is the situation's id in `apps/citizen/js/life-data.js`. Good ones to learn from: `lawyers` (boxes and books), `hiring` (furniture), `bank` (a solid with details), `farm` (a vehicle), `study` (a pile), `loss` (a vase and flowers).

**3. Draw.** Shapes are distance functions in GLSL, measured in units where a table is about 1 high. This is a complete card (it made the pictures in section 8):

```js
/* Getting letters at a new address: the postbox by the gate, one letter just put in */
import { ink, outside, poplar, cloud } from '../kit.mjs';
export default {
  ground: 'blue', aim: [0, 1.25, 0], span: 3.5, lift: .43,
  inks: { BOX: ink.coral, POST: ink.wood, LETTER: ink.plaster, FLAG: ink.gold },
  place: outside({ back: [poplar(.36, .2, .42), cloud(-.3, .98)] }),
  glsl: `
    vec3 box(vec3 p){ return at(p, vec3(0., 1.62, 0.), -14.); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = box(p);
      add(m, box3(p - vec3(0., .6, 0.), vec3(.1, .6, .1), .03), POST);
      float body = max(box3(q, vec3(.86, .56, .52), .14), -box3(q - vec3(0., .22, .5), vec3(.56, .05, .12), .02)); add(m, body, BOX);
      add(m, box3(q - vec3(.06, .42, .56), vec3(.38, .24, .02), .01), LETTER);
      add(m, box3(q - vec3(.92, .3, .1), vec3(.03, .34, .05), .02), FLAG); add(m, box3(q - vec3(.92, .54, -.06), vec3(.03, .1, .2), .02), FLAG); return m; }
    float relief(vec3 p, vec3 n, float id){ if (id != BOX) return 0.; vec3 q = box(p); return n.z > .5 ? seam(box2(q.xy - vec2(0., -.18), vec2(.6, .2), .04)) : 0.; }`,
};
```

| Field | Meaning |
| --- | --- |
| `ground` | one of the six pastels |
| `inks` | your names for the inks. Each becomes a constant in the GLSL. |
| `place` | `room`, `outside`, `road` |
| `aim`, `span`, `lift` | the point the camera looks at, how many units fit across the card (bigger = smaller thing), and how high that point stands on the card |
| `glow` | the name of the ink that stays lit at night (optional) |
| `pitch` | camera angle, only for low long things (optional) |
| `map(p)` | the thing: `add(m, distance, INK)` for every part |
| `relief(p, n, id)` | drawn lines: return `seam(distance to the line)` (optional) |
| `paint(p, n, id)` | another ink on part of a surface: a label, a screen (optional) |
| `lamp(p, n)` | 0 to 1: where the `glow` ink falls as light (optional) |

Directions: `+y` is up, `+x` goes right and slightly down, `+z` comes left and down, towards you. `at(p, centre, degrees)` moves and turns a part; a **negative** angle turns its front towards the camera. All shapes and their arguments are at the top of `kit.glsl`: boxes, cylinders, cones, rings, capsules, arches, gables, outlines.

**4. Look, often.** `--draft` takes under a second:

```bash
node render.mjs <id> --draft
```

The picture is in `draft/`. Expect five to ten rounds.

| You see | Do this |
| --- | --- |
| Speckles on a flat face | It is tilted to the edge between two tones. Tilt it less than 10° or more than 28°. |
| Ragged or missing parts | The distance is stretched. Multiply it by .8 (or .6 after a strong bend). |
| A tiny part is gone in the finished SVG | Patches and slivers under 2 to 3 px on a card 840 px wide join their neighbour: at card size they would be a row of dots. Make the part bigger or leave it out. |
| Two parts melt together | Give them different inks, or let one stand out by .03 or more. |
| The thing is too high or cut at the foot | Raise `span` to make it smaller, change `lift` to move it. |
| A GLSL error | `render.mjs` prints the line. |

**5. Finish.** Both themes, card and page, as SVG into the app:

```bash
node render.mjs <id> && python3 pack.py <id>
```

**6. Check** the limits (inks, height, neighbours' colours, missing files):

```bash
node check.mjs
```

**7. Compare with the whole set**, day and night. The new card should not be the one you notice first:

```bash
python3 sheet.py sheet.png out 8 && python3 sheet.py sheet-night.png out 8 --dark
```

## 11. Adding the event to the site

1. **An official situation** comes from the catalogue: follow «When a new version arrives» in [portal-catalogue/README.md](portal-catalogue/README.md). Do not type names or counts by hand.
2. In `apps/citizen/js/life-data.js` add its number to `PLAIN` with the id and a search icon: `63:["postbox", "i-cat-telecom"]`. A page written by hand goes into `WRITTEN` instead.
3. Make the card (section 10). The card, the list, the page and the search pick it up by the id.
4. The tests count the cards: change 64 in `qa/functional/citizen-life-moments.spec.js` and `citizen-catalogue-complete.spec.js`.
5. Add the new row to section 12 of this guide.
6. Run `npm run lint:design-system` and `npm test`, then look at `#/life` and the new page on a phone and on a computer, in both themes, in all three languages.

**Before you call it done**

- [ ] You can name the event from the picture and the title, without the text line.
- [ ] No people, words, badges or protected emblems.
- [ ] One pastel, six inks at most, and it looks as quiet as its neighbours.
- [ ] The outline is unlike any other card at 170 px wide.
- [ ] Nothing speckled, cut or floating at full size, and `pack.py` counts no more than about 150 shapes.
- [ ] The night picture is readable, and only a real light glows.
- [ ] `node check.mjs` says «all in order».

### If you cannot use the kit

Draw it by hand (Figma, Illustrator) at 960 × 1280 with the same rules: the camera, light and shadow of section 5, hex values below, no gradients, no strokes, no blur. Bring it to the set as code before it goes live, so that the night picture and the page picture exist too. For an image model, this describes the style; its result is a **sketch for the idea only**, never the final picture:

> A single [THING] standing on the floor of a quiet empty place, seen from the right and slightly above in parallel projection. Simple, slightly stout, softly rounded solid shapes in flat matte colours with three tones each, no gradients, no gloss, no outlines, no texture. The whole background is one pale [PINK] in close steps, with one flat shadow falling to the right. Muted soft colours on the thing. The upper third is empty. No people, no text, no icons. Portrait 3:4.

| Pastel | Floor | Wall and top | Low band | Shapes | Light | Shadow |
| --- | --- | --- | --- | --- | --- | --- |
| pink | `#f9d6dd` | `#fce7eb` | `#fadee4` | `#f7cfd7` | `#fff8f9` | `#f5cbd4` |
| cream | `#eddfc3` | `#f4ecdb` | `#f1e5cf` | `#e9d9b9` | `#fdfaf4` | `#e7d5b4` |
| green | `#cde9d5` | `#e1f2e6` | `#d7eddd` | `#c4e4ce` | `#f6fcf8` | `#bfe2ca` |
| mint | `#c3eae7` | `#dcf2f1` | `#cfeeec` | `#b9e5e2` | `#f4fcfb` | `#b3e2e0` |
| blue | `#cee3fb` | `#e2eefd` | `#d8e9fc` | `#c5ddf9` | `#f6fbff` | `#c1daf8` |
| lavender | `#dcdefb` | `#eaebfd` | `#e3e4fc` | `#d5d8f9` | `#f9faff` | `#d2d4f8` |

## 12. The set today

62 official situations and two extra pages. «Glows» means one light stays on at night.

### Citizens

| No. | id | Situation | The thing | Colour |
| --- | --- | --- | --- | --- |
| 1 | `baby` | Birth or adoption of a child | A gahvora, the cradle with its carrying bar, in the light of a window | blue |
| 2 | `wedding` | Getting married | The family quilts folded in their niche, two rings on top | pink |
| 3 | `divorce` | Getting divorced | The wedding's quilts and rings again, now in two piles with a gap between | mint |
| 4 | `name` | Changing a name or surname | A folded name card with the new name just written, the pencil beside it | green |
| 5 | `loss` | Death of a loved one | Two white flowers, as people bring them, in the quiet light of a window | lavender |
| 6 | `passport` | Passport, residence registration and citizenship | The passport standing half open, the identity card in front of it | cream |
| 7 | `lost` | Replacing lost documents | The archive drawer pulled out, and the one folder found | blue |
| 8 | `abroad` | Travelling or moving abroad | A suitcase ready to go, the passport on top of a small bag | mint |
| 9 | `arrival` | Coming to Tajikistan as a foreigner | The passport open at the visa, the border stamp put down beside it | pink |
| 10 | `driving` | Getting a driving licence | The training ground, its traffic light and cones | green |
| 11 | `car` | Buying or selling a car | A long two-tone fastback on the road over the pass | lavender |
| 12 | `garage` | Owning a car | A wheel off for the season, the spare ones, the toolbox | blue |
| 13 | `home` | Buying or selling a home | The front door ajar, the hall light on, the key on the step | cream, glows |
| 14 | `plot` | Land plot and building a house | The brick walls half up, the first rafters on | mint |
| 15 | `move` | Moving into a new home | The boxes just carried in, the lamp and the plant beside them | pink, glows |
| 16 | `study` | Admission and studies | The textbooks in a pile, the graduate's cap on top | lavender |
| 17 | `thesis` | Defending a dissertation | The lectern, the bound thesis on it, the microphone on | green |
| 18 | `job` | Work, civil service and professional development | A desk ready for the day, the lamp on | blue, glows |
| 19 | `ret` | Retirement | A tapchan in the garden, tea, and nowhere to hurry to | mint |
| 20 | `illness` | Illness and incapacity for work | The bedside things: medicine, a thermometer, tea with lemon | pink |
| 21 | `support` | Proof of income and social support | A full basket: bread, milk, apples | cream |
| 22 | `taxes` | Personal taxes | A purse, and what is set aside from it | green |
| 23 | `notary` | Powers of attorney, wills and other notary services | A deed with its wax seal, the pen in its stand | blue |
| 24 | `court` | Court dispute or investigation | The scales, level, with the case folders on the table beside them | lavender |
| 25 | `loan` | Secured loan | The house is the pledge, so it wears the padlock | pink |
| 26 | `animals` | Pets and livestock | A sheep in the meadow, tagged and healthy | mint |
| 27 | `weapons` | Buying and keeping weapons | The hunting gun locked away in its steel cabinet, the door just opened | cream |
| 28 | `leisure` | Leisure, hunting and culture | A painted jar on its museum stand, the rope in front | blue |
| 29 | `invention` | Invention, book or trademark | The lamp that works, on its test stand | lavender, glows |
| – | `kindergarten` | My child is starting kindergarten | A ring pyramid, and the blocks somebody has just built with | pink |
| – | `school` | My child is starting school | The satchel packed the evening before | green |

### Business and organisations

| No. | id | Situation | The thing | Colour |
| --- | --- | --- | --- | --- |
| 30 | `biz` | Starting a business | A stall in the bazaar street, the first goods laid out | green |
| 31 | `company` | Developing, reorganising and closing a company | An office whose floors can still be moved | blue, glows |
| 32 | `corporatetax` | Company taxes | The adding machine and the long paper it has printed | cream |
| 33 | `hiring` | Hiring employees | A new office chair, nobody in it yet, the pass waiting on its back | lavender |
| 34 | `advertising` | Advertising and signage | A hoarding by the road, lit at night | pink, glows |
| 35 | `tenders` | Taking part in public procurement | The sealed bid, handed in before it is opened | mint |
| 36 | `trade` | Exporting and importing goods | Three containers stacked on the quay | blue |
| 37 | `construction` | Constructing a building | The frame three floors up, the crane over it | cream |
| 38 | `roadworks` | Building roads and railways | The roller on the new asphalt | lavender |
| 39 | `carriage` | Passenger and freight transport | The morning bus on its route | green, glows |
| 40 | `carservice` | Car service, driving school and car sales | The car up on the lift | pink |
| 41 | `aviation` | Aviation and drones | An aeroplane on its stand, a small drone above it | blue |
| 42 | `food` | Café, shop and food production | The tandoor hot, the first round loaves out | cream, glows |
| 43 | `clinic` | Clinic, pharmacy and medicines | The medicine case, a mortar and a bottle. The cross is green: a red cross on white is a protected emblem. | mint |
| 44 | `academy` | School, university or academic journal | The old faculty building, its clock and its steps | lavender, glows |
| 45 | `farm` | Farming | The tractor at the edge of the field | green |
| 46 | `vet` | Veterinary clinic or pharmacy | A puppy in a collar, one paw bandaged | pink |
| 47 | `tourism` | Tourism and sport | A tent under the mountains, a light on inside | blue, glows |
| 48 | `media` | Television, publishing and culture | The studio camera, on air | cream, glows |
| 49 | `bank` | Banking, insurance and financial services | The safe, and the reserve beside it | mint |
| 50 | `jewellery` | Jewellery and precious metals | One ring, one stone, in its box | lavender |
| 51 | `lottery` | Lotteries and betting | The drum and its numbered balls, one already out | pink |
| 52 | `telecom` | Communications, internet and post | The tower on the hill | blue, glows |
| 53 | `esignature` | Electronic signature and information security | Signed on the phone, kept behind a shield | green, glows |
| 54 | `mining` | Mining of mineral resources | A cart of ore on its rails, coming out of the hill | cream |
| 55 | `energy` | Energy, oil and gas | One fuel pump, and a can being filled | mint, glows |
| 56 | `hazard` | Hazardous production, explosives and weapons | The marked drums, stood apart behind a cone | pink |
| 57 | `radiation` | Radiation sources and radiation safety | The shielded cask, shut, marked and strapped to its pallet | lavender |
| 58 | `nature` | Environmental impact and waste | Three bins, sorted, and a young tree | green |
| 59 | `weather` | Hydrometeorology | The white instrument house and the wind cups | blue |
| 60 | `certification` | Product certification and instrument testing | A dial scale and the weights it is checked against | cream |
| 61 | `organisation` | Public, political and religious organisations | The round table before the meeting | pink |
| 62 | `lawyers` | Legal practice | The advocate's briefcase and the codes they work from | mint |

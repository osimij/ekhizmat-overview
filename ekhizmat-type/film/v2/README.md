# NavKhat film, version 4: six letters, six crafts

The typeface was renamed from NavJovid to NavKhat (НавХат) on 17 December 2026. Хат means writing, hand and line. The film reads `design-system/assets/fonts/NavKhat.woff2`.

All six Tajik letters are a Russian letter plus one small line. The film shows each letter made by a craft: paper, lantern, carved plaster, embroidery, engraved copper, carved wood. The line is always red and always sits in the middle of the frame. The film opens on the same paper: a red cursor types «Фарқ дар як хат.» (the difference is in one line). No scene carries corner labels or captions that only fill space. After the crafts the line opens into a page: the type specimen, set in the colours of atlas silk. After that come six weights on six strings, the cloth, the phone, and paper again.

| File | What it is |
| --- | --- |
| `cues.json` | Every cut and hit. Picture and sound both read it |
| `film.mjs` | The order of scenes, the poem, the cloth, the ending |
| `sheets.mjs` | The specimen posters: alphabet, one letter typed in three languages, tea house, 7495, words, name, price |
| `look.mjs`, `atlas.mjs` | Drawing tools, and the cloth woven from mirrored letters |
| `3d/crafts.js`, `3d/relief.js` | The six crafts and the closing stamp, and the tool that carves outlines into a surface |
| `3d/` (others) | Silk (`cloth.js`, close-up in `fold.js`), phone, and the renderer. `plate.js` and `book.js` are scenes cut from version 4 |
| `score.py`, `tuning.json`, `master.sh` | The music: arrangement, measured tuning of each recording, loudness |
| `render.mjs`, `sheet.mjs` | The film, or a sheet of chosen moments |

```bash
node six.mjs && node 3d/tile.mjs && ./3d/rest.sh && MIN=300000 SPP=56 TILES=4 ./3d/chunks.sh plaster 78 && ./3d/clean.sh && PY=python3 ./master.sh && node render.mjs
```

## Sound

Every note is a recording of a player. Nothing is synthesised. The recordings are not in git: put them in `samples/`.

- Instruments: [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) and [Meta Open Sound](https://github.com/facebookincubator/Meta-open-sound), both CC0.
- Hands at work (paper, cloth, copper, wood, switch): [Mixkit](https://mixkit.co/free-sound-effects/). Check the [licence](https://mixkit.co/license/) before a public release.

## On screen

The menu prices, flight time and tea house are made up. Peak Ismoil Somoni is 7,495 m. Tajik has 35 letters, Russian 33, English 26. The couplet is Rudaki's, 10th century. Master: `node render.mjs --scale 2`, after re-rendering the 3D frames larger.

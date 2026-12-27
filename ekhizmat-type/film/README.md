# First film

A 67-second film made before the font was renamed from NavJovid to NavKhat, so the old name is on screen. Everything on screen is the font itself, interpolated from its nine master corners, so each letter can move through width and weight on its own.

| File | What it does |
| --- | --- |
| `font-data.py` | Reads `design-system/assets/fonts/NavKhat.woff2` and writes `build/font.json` (needs `fonttools` and `uharfbuzz`) |
| `type.mjs`, `kit.mjs` | Glyph interpolation, line setting, easing, colours |
| `scenes.mjs`, `wall.mjs` | The film, scene by scene. All copy lives here |
| `score.py`, `master.sh` | The soundtrack, fully synthesised, and its loudness pass |
| `render.mjs` | Frames with motion blur, sent to ffmpeg |

Picture and sound share one clock: 6/8, an eighth note is 0.2 s (12 frames at 60 fps), a bar is 1.2 s. Move a cue in `scenes.mjs` and move its sound in `score.py`.

```bash
npm install && python3 font-data.py && ./master.sh && node render.mjs
```

`node render.mjs --at 4.8,12 ` writes those moments to `build/sheet.jpg`. Add `--scale 1` for 1080p.

The wall scene needs screenshots of the portal in `build/shots/`: `cit-d.png` (1440×900 @2x), `cit-m.png` and `mob.png` (390×844).

The film leaves out the glyph called `logo`, inherited from Onest, which draws a Moldova mark when someone types `*moldova*`.

# NavKhat, the film (v5)

41 seconds, 24 fps, 6/8 at one bar a second. Every frame is path-traced in Blender Cycles. Three colours only: ink, bone, one red.

| Seconds | Shot | What happens |
|---|---|---|
| 0–3.5 | `open` | «Фарқ дар як хат.» is typed by a red caret |
| 3.5–10 | `Q F J U H I` | Six letters in porcelain, steel, travertine, plaster, glass and lacquer. One red line lands on each |
| 10–12 | `row` | All six together |
| 12–18 | `var1 var2 var3` | One word, one string. Each pluck changes weight or width |
| 18–19.5 | `threads` | One string becomes hundreds |
| 19.5–22 | `unfold` | Ҳ folds over its own edge: 1, 2, 4 … 256 |
| 22–26.25 | `weave silk1 silk2` | The pattern becomes silk |
| 26.25–32.5 | `phone1 phone2 phone3` | iPhone: edge, status bar, page |
| 32.5–36.5 | `mac1 mac2` | MacBook opens, the weight slider moves |
| 36.5–41 | `end` | The name is typed, the lights go out |

## Make it

```
./t.sh Q@1.05,1.9                 stills of one shot
./stage.sh NAME "SHOTS" 1920 144  folder for the render server (SCREENS=1 adds the device screens)
./fetch.sh JOB build/f1           bring frames home
./master.sh                       play the score, master to −14.5 LUFS
./film.sh build/f1 NAME           grade, encode, add sound -> build/NAME.mp4
python qa_frames.py build/png_NAME   scan every frame for glitches
```

- `blender/shots.py` holds every shot, `lib.py` the tools and materials, `device.py` the iPhone and MacBook.
- `cut.txt` is the edit: shot, seconds, exposure.
- `page/` is the page shown on the devices. The phone screens are photographs of the iOS Simulator (`capture.py`), so the clock, signal, battery and address bar are Apple's own. The Mac screen is `mac.html` with SF Symbols (`mac_capture.mjs`).
- `score.py` uses the player and the CC0 recordings in `../v2`. Nothing is synthesised.
- The font is read from `~/Desktop/NavKhat/NavKhat.ttf`. No copies are made.

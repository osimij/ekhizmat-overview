# Building NavKhat

Use Python 3.12. From this folder:

```sh
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python -r requirements.txt
.venv/bin/python -I tools/build.py out
.venv/bin/python -I tools/check.py out
.venv/bin/python -I tools/geometry.py out
.venv/bin/python -I tools/strokes.py out
```

The build writes `out/NavKhat.ttf` and the same font as `out/NavKhat.woff2`. Copy the WOFF2 to `design-system/assets/fonts/`, then delete `out`.

Open `sources/NavKhat.designspace` in a UFO 3 editor. Keep the points, component order and glyph names compatible in all nine masters. Regular sets the default and the glyph order. Kerning, mark positions and features live in `sources/layout.ttx`, and `tools/layout_width.py` spreads them across the width axis. Update `sources/overlaps.txt` if an edit adds or removes an intentional overlap.

`tools/width.py` is optional. It redraws the six condensed and expanded masters from the three normal ones and overwrites them, so run it only in a disposable copy.

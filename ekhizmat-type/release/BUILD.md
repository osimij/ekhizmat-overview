# Building NavJovid

Use a clean Python 3.12 environment with pip. These commands run from the project root. The build reads local files only. Building overwrites the generated font and CSS files. Keep manual design changes in sources.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -I tools/build.py
.venv/bin/python -I tools/check.py
.venv/bin/python -I tools/geometry.py
.venv/bin/python -I tools/strokes.py
.venv/bin/python -I tools/render.py
.venv/bin/python -I tools/preview.py
```

Open sources/NavJovid.designspace in a UFO 3 editor. Keep topology, component order and glyph names compatible in the nine quadratic masters. The Regular master defines the default and glyph order. The four corners and five intermediate masters use the registered wdth and wght axes in that order. The original weight-only positioning data lives in sources/layout.ttx. tools/layout_width.py reads it at three weight locations and rebuilds the kerning, mark attachment, caret and metric data for the new axes. Update sources/overlaps.txt if an edit adds or removes an intentional overlap.

The finished UFOs are the input to the compiler. The optional tools/width.py design script recreates the six off-axis UFOs and designspace from the original three normal-width drawings. Run it only in a disposable copy as it replaces those six drawings. Work on the finished masters directly for manual refinements. The optional command `python -I tools/compare.py /path/to/previous.ttf` checks advances at 45 settings and three shaped lines against the private 1.101 variable TrueType build.

The build uses fontmake, then adds shaping and naming data with fontTools. Static instances have overlaps removed. The static CFF edition converts those final outlines into cubic curves. CFF2 is built from all nine masters. The web versions remove glyph names and the UI file also limits character coverage.

The build sets SOURCE_DATE_EPOCH to 2026-12-16 UTC. For a subsequent release update the source version, names, dates, copyright as appropriate, checks and FONTLOG. Regenerate the PDF proof, reports and checksum manifest before packaging. The specimen and third-party reports are release artifacts outside the font build.

Optional external checks used for this release, installed separately from the build environment, are Fontspector 1.9.3 and FontBakery 1.1.0.

```sh
fontspector -p googlefonts fonts/variable/*.ttf
fontbakery check-googlefonts --skip-network fonts/variable/*.ttf
fontspector -p universal --skip-network fonts/ttf/*.ttf
fontspector -p universal --skip-network fonts/otf/*.otf
fontspector -p universal --skip-network fonts/cff2/*.otf
```

Use the dedicated Nav Jovid upstream project for Google Fonts. Its build includes all five width labels. See documentation/Google-Fonts.md for outstanding decisions.

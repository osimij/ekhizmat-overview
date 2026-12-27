# NavKhat

NavKhat (НавХат) is eKhizmat's typeface for Tajik, Russian and English. It is one variable font: weight 300 to 800, width 75% to 125%. It was called NavJovid until 17 December 2026.

| Path | What it is |
| --- | --- |
| `../design-system/assets/fonts/NavKhat.woff2` | The font every eKhizmat platform loads |
| `release/sources/` | The nine master drawings. Edit these to change the font |
| `release/BUILD.md` | How to rebuild and check the font |
| `Type Studio.html` | Offline editor for sketching letters. Open it in Chrome |
| `film/` | The font films |

Do not add static weights or other copies. Rebuild after a change to the drawings and replace the font everywhere it is used.

## Type Studio

It edits 167 letters, numbers and symbols at normal width. Projects saved under the earlier names NavJovid, Pereval and Anor38 still open. To rebuild and test it from this folder:

```sh
uv run --with fonttools==4.62.1 --with brotli==1.2.0 python studio/pack.py
node studio/test.mjs
```

NavKhat builds on Onest and Manrope and is under the SIL Open Font License 1.1. Keep `OFL.txt` with any copy you share. History and sources are in `release/FONTLOG.txt`.

# NavJovid 1.00 quality review

16 December 2026 · Upright, width 75–125%, weight 300–800

## Optical weight

The proof in documentation/NavJovid Weight.png compares private builds 1.100 and 1.101. The final 1.00 drawing is the right column.
The source package includes tools/strokes.py and its measurements of 130 uppercase and lowercase letters in nine masters. It measures perpendicular distances to roughly parallel edges in the letter body. The medians below are in design units per 1000. These samples complement visual review, since curves, joins and open counters influence how heavy each letter looks.

| Setting | Stroke | 1.100 | 1.101 | Comparison in 1.101 |
| --- | --- | ---: | ---: | --- |
| Regular | a / а horizontal | 57 | 71 | e 75 |
| Regular | д horizontal | 68 | 75 | н 75 |
| Regular | y diagonal | 81 | 86 | v 87 |
| Regular | M vertical | 83 | 86 | H 87 |
| Condensed Regular | и diagonal | 50 | 76 | н vertical 81 |
| ExtraBold | Д horizontal | 125 | 146 | Н 149 |
| ExtraBold | д horizontal | 102 | 131 | н 143 |

All 865 glyph advances and three shaped English, Russian and Tajik lines matched the private build 1.101 at five widths and nine weights. Line lengths increased at each of 101 width settings at five weights. Chrome reported identical text layout on the eKhizmat home page in 16 combinations of viewport, language and theme.

## Desktop and web package results

| Scope | Test | Pass | Warnings | Fail | Tool errors | Skipped | Info |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Variable TTF | Fontspector 1.9.3, Google Fonts profile | 132 | 5 | 2 | 0 | 59 | 15 |
| Variable TTF | FontBakery 1.1.0, Google Fonts profile offline | 127 | 4 | 1 | 0 | 96 | 8 |
| Six static TTFs | Fontspector universal | 445 | 0 | 0 | 0 | 242 | 53 |
| Six static OTFs | Fontspector universal | 414 | 0 | 0 | 0 | 278 | 48 |
| Variable CFF2 OTF | Fontspector universal | 88 | 3 | 0 | 1 | 35 | 8 |

Skipped checks include tests that require other file types or public project metadata. These figures describe local checks only. Google Fonts has not reviewed the design.

- **29 of 29 files** passed OpenType Sanitizer, metadata, embedding, required character, shaping, kerning and tabular figure checks. Tested NFC and decomposed strings in Tajik, Russian and English, plus Russian stress marks. At 600 the static vertical position of an acute accent differs by one design unit from variable interpolation, within rounding tolerance.
- The full builds cover the GF Latin Core, Cyrillic Core and Cyrillic Plus character lists. The reduced UI build retains both tested Cyrillic lists. Coverage is a character inventory, not native-speaker review of every language.
- Across five widths and eight weights, the outline checker found no crossings in the sampled glyphs. This check excludes 15 intentionally overlapping composites listed in sources/overlaps.txt. Curves are sampled as line segments.
- **263,250 pair tests** at 256 pixels per em detected no contact between the tested same-script letter pairs. This check covered the six named weights at 75%, 87.5%, 100%, 112.5% and 125% width. It excludes substitutions, mixed-script pairs and custom tracking.
- **23,520 raster comparisons** covered 784 characters in the six static TTF and OTF weights and at three widths in the variable CFF2 file against the variable TTF. At 128 pixels per em the regression limit was 5%.
- Chrome loaded each stylesheet offline. The tester exercised both axes with all three scripts at five viewport sizes. The six-page PDF was checked for font fallback and clipping. macOS Core Text read both installed axes and returned increasing line widths at five settings for each of four weight values. Physical print proofs and Windows, iOS and Android device testing remain open.

## Separate Google Fonts candidate

Nav Jovid 1.00 is built in a separate upstream project. It retains the same letterforms and layout with a space in the family name and all five width labels. Fontspector 1.9.3 on the Google candidate reported 134 passes, 5 warnings, 59 skips and 15 informational results with zero failures or errors. FontBakery 1.1.0 flagged one Windows length check for three theoretical style combinations. The six actual named instances fit the limit. See the candidate’s documentation for the test scope.

## Why the local edition has different results

Both Google Fonts profiles flag the family name. The internal capital J in NavJovid triggers their CamelCase naming rule. This is the local brand spelling.

Fontspector also requests intermediate STAT labels at 87.5% and 112.5%. The shipped STAT table identifies Condensed, Normal and Expanded. Both intermediate values are available on the continuous slider. In a trial build, the longer SemiCondensed ExtraBold label exceeded FontBakery’s 31-character Windows compatibility limit when combined with the family name. The separate Google candidate uses all five labels and flags this issue for review.

Both axes are linear and omit a redundant avar mapping. Vendor ID NONE is unregistered. The font keeps the source design’s varying right margin on Vietnamese Ể. Some auxiliary characters or mark sequences for other languages are incomplete, including Bulgarian, Danish, Finnish, Igbo, Macedonian, Mongolian and Yoruba. Google Fonts serving subsets and editorial article images still require project-level review.

The optional CFF2 build has three warnings for the linear axes, retained component glyphs and Ể. The Fontspector overlap check tried to read gvar, a TrueType-specific variation table. CFF2 stores its variations in CFF2 instead. This check did not run to completion. The file passed the sanitizer, shaping and independent rendering checks. Use the variable TTF by default.

The source archive includes machine-readable reports. Rebuild instructions and the QA scripts are in BUILD.md and tools.

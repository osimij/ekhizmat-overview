# NavJovid 1.00

A variable sans serif for Tajik, Russian and English, designed by NavTech for eKhizmat. See the [six-page specimen](documentation/NavJovid-1.00.pdf).

If you have a development copy, remove it first. NavJovid and the proposed Google Fonts edition Nav Jovid share PostScript names. Install only one.

## Try both controls

Open [Try NavJovid](documentation/Try%20NavJovid.html) in a browser. Edit the sample, then move Width or Weight. The tester works without a connection. Reset keeps your text.

| Control | Minimum | Default | Maximum |
| --- | --- | --- | --- |
| Width (wdth) | 75% Condensed | 100% Normal | 125% Expanded |
| Weight (wght) | 300 Light | 400 Regular | 800 ExtraBold |

Both controls are continuous. Try 85% and 650 for a compact headline, or 115% and 360 for a wide title. Width 100% is the default. Public release 1.00 uses OpenType version 1.000. Private development builds had higher numbers. A line's actual length depends on the characters.

## Start here

For a modern desktop app, install **fonts/variable/NavJovid[wdth,wght].ttf**. One file covers all six named weights and everything in between. If another family named NavJovid is active, disable it first to avoid a name conflict. Install only one edition at a time. Restart open design apps after installation.

| Weight | Name | Typical use |
| --- | --- | --- |
| 300 | Light | Large type |
| 400 | Regular | Reading |
| 500 | Medium | Labels |
| 600 | SemiBold | Headings |
| 700 | Bold | Emphasis |
| 800 | ExtraBold | Posters |

The family is upright. It has no drawn italics. The fixed weights all use 100% width. The full variable TTF has 865 glyphs covering 784 Unicode characters, including Ғғ Ӣӣ Ққ Ӯӯ Ҳҳ Ҷҷ. Try tabular figures for receipts and timetables. The default design matches Latin a and Cyrillic а. Switching on stylistic sets can change the letterforms.

## Choose one edition

| Folder under fonts | Best fit |
| --- | --- |
| variable | One variable TTF for modern design tools, apps and system installation |
| ttf | Six fixed weights for older software and apps that request individual fonts |
| otf | Six fixed CFF files for layout, print and PDF workflows |
| cff2 | Alternative variable OTF for applications with explicit CFF2 support |
| web | WOFF2 and WOFF files, plus three alternative stylesheets |

For mobile apps, bundle the variable TTF if the rendering system exposes both axes. Otherwise bundle just the static TTF weights you use. Include OFL.txt in the app’s license notices.

## On the web

Keep each stylesheet beside its font files. Load just one stylesheet. For the full range, copy the web folder and use this example.

```html
<link rel="stylesheet" href="/fonts/web/navjovid.css">
<style>
  body { font-family: NavJovid, sans-serif; font-weight: 400; }
  h1 { font-weight: 650; font-stretch: 85%; }
  .amount { font-variant-numeric: tabular-nums; }
</style>
```

- **navjovid.css** loads the variable WOFF2 (143,332 bytes), with a WOFF alternative. Choose this for editorial content or multilingual user input.
- **navjovid-ui.css** loads the smaller variable WOFF2 (99,232 bytes). Its 400 characters include the English, Russian and Tajik alphabets. Use this when you control the text. Check the [character map](documentation/Character%20map.pdf) before using it for international names or extra symbols.
- **navjovid-static.css** defines each named weight separately. This can save bandwidth when a page uses only one weight.

## Permission and credit

NavJovid is free for personal and commercial work under the [SIL Open Font License 1.1](OFL.txt). Use it in products, logos, websites, documents and apps. Your designs and documents remain yours. You may share or modify the font. Include the copyright notices and OFL with redistributed font files, keep derivatives under the OFL and never sell the font by itself. No Reserved Font Names are declared here.

NavJovid builds on Onest and Manrope. See [FONTLOG.txt](FONTLOG.txt) for exact sources, changes and credits. The original license files are in documentation. See [quality notes](qa/REPORT.md) for tests and limits. The companion source distribution contains editable masters and build instructions.

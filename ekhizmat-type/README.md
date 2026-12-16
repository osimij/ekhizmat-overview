# NavJovid, Davr, Monday 38 and Anor

## Production release

Use [NavJovid 1.00](release/README.md) for continuous width (75–125%) and weight (300–800). The [offline tester](release/documentation/Try%20NavJovid.html) embeds the two-axis webfont. The editor loads NavJovid 1.00 at normal width and maps earlier edits by character.

## Original studies

Four upright type studies for eKhizmat. Open Type Studio to edit any family. The earlier comparison shows Monday 38 and Anor.

- **NavJovid** is based on Anor with a redrawn double-storey **a**, a scooped join and a flat foot. Cyrillic **а** uses the same drawing and width at every weight in Russian and Tajik. Choose Anor in the family menu to compare. The Latin **M** and Cyrillic **М** have low, straight diagonals. The smaller Cyrillic **м** has a slightly raised center. Latin **m** keeps its rounded arches. Cyrillic **Д** and **д** use Monday 38’s shorter feet and curved left strokes, fitted to NavJovid’s heights and widths. Lowercase **y** has Monday 38’s straight diagonal tail, fitted to the width of NavJovid’s **v**. Cyrillic **у** retains Anor’s curved tail. Tajik **Ӣ ӣ Ӯ ӯ** have square-ended bars at every weight. The descenders on **Қ қ Ҳ ҳ Ҷ ҷ** have straight sides and flat ends. The sources are Onest and Manrope under the SIL Open Font License. Keep the combined OFL.txt with this family.
- **Davr** (Давр) starts with [Onest](https://github.com/google/fonts/tree/4c1db3aec83c67dd223dd82a68c039cab30917a9/ofl/onest) and takes its proportions from the circular lettering in the supplied reference. Its redrawn forms include a wide C, a round o, a double-storey a, a single-storey g, a straight diagonal y and у, squared dots and compact Tajik marks. **Davr-Poster.ttf** opens at the specimen weight of 570 under the separate name Davr Poster. **Davr.ttf** and **Davr.woff2** carry the full variable range.
- **Monday 38** draws on [Manrope](https://github.com/google/fonts/tree/b31870aff700ab7a1d74fa0c6887d95beb9e0037/ofl/manrope). It adds twelve Tajik characters to that source, a gently rising bar in е and ё, beveled descenders and an angled foot on l. The name refers to [Dushanbe’s Monday market](https://www.getty.edu/vow/TGNFullDisplay?english=Y&find=&nation=&place=&subjectid=7012178) and [its latitude](https://ungegn.un.org/dashboard/cities/details?id=97).
- **Anor** draws on [Onest](https://github.com/google/fonts/tree/4c1db3aec83c67dd223dd82a68c039cab30917a9/ofl/onest). It gives Latin a and Cyrillic а a single bowl, rounds the terminals on Қ, Ҷ and Ҳ, and adds rounded macrons and a barred capital I.

All four families include English, Russian and Tajik, variable weights from 300 to 800, and tabular figures. Use the TTF in desktop design tools or the WOFF2 on the web. Keep the corresponding OFL.txt with redistributed fonts. NavJovid uses the production build. The other three are studies at version 0.100. Italics are outside this first study.

## Rebuild

From the repository’s ekhizmat-type directory, run the following commands. The first command fetches source files pinned by revision and checks their hashes. You can also pass a directory containing Manrope.ttf and Onest.ttf to build.py.

```sh
uv run --with fonttools==4.62.1 --with brotli==1.2.0 python build.py
uv run --with fonttools==4.62.1 --with brotli==1.2.0 python davr.py
uv run --with fonttools==4.62.1 --with brotli==1.2.0 python -I navjovid.py
uv run --with fonttools==4.62.1 --with brotli==1.2.0 --with uharfbuzz python verify.py
```

## Type Studio

Open **Type Studio.html** directly in Chrome. The editor runs offline in one tab. Saved projects under the earlier Pereval and Anor38 names open as NavJovid. It opens on NavJovid and includes all four families, with 167 editable letters, numbers and symbols in each. No installation or server is required.

- The letter grid starts collapsed. Click **Letters** to open it. **Adjust** toggles the right panel. Click **Live preview** to fold or unfold the sample below the canvas. Click **Focus** or press `\` to hide all three. **Restore** or the same shortcut brings back your layout. On small screens, use the tabs to switch between panels.
- Choose **Bend** and pull directly on a straight or curved edge. **Keep curves smooth** spreads the change along a smooth arc and stops at corners. Select **Points** to move individual squares and round handles. **Smooth join** realigns handles at a selected curve junction.
- **Smart snapping** is on by default. Green guides show alignment with other points, letter centers, flat or upright tangents and the baseline. Keep pulling to break away, or hold Option (Alt) to temporarily disable magnets, grid and linked handles. Press Esc to cancel a drag.
- Click empty space to clear the selection and preview the letter without blue marks or guides. Click the canvas again to resume with the same tool. **P** also toggles this view.
- Slide two fingers on the trackpad to pan and pinch to zoom. With a mouse, use Space-drag to pan and Ctrl-scroll to zoom. Press 0 to recenter.
- Drag from empty space to select a group of points. Shift-drag to add another group. On a touchscreen, hold empty space briefly before dragging to select. Select two points to align them horizontally or vertically. Click an accent and choose **Center on letter** or move it as one piece.
- Hold Shift during a drag to snap horizontally, vertically or at 45°. You can press or release Shift mid-drag. Shift-click still selects multiple points.
- Double-click an edge to add a point. Select a point to turn it into a curve or delete it. Use **Undo**, **Redo** or **Reset letter** as needed.
- Type a phrase in the live preview. **Original** switches the canvas and preview to the starting design. Click it again to resume.
- A change applies across weights 300–800. Check both ends of the slider after a large change. Letters are independent, including Latin and Cyrillic lookalikes and accented characters.
- **Save project** downloads a JSON file with edits to all four families. **Open** reads that file. Save before closing the tab. Undo history lasts for the current session only.
- **Export font** downloads a separately named variable TTF of the active family. Save the license alongside it if sharing. The editor accepts the included fonts and its own project files. It does not import arbitrary fonts or create new Unicode characters.

From this folder, after installing repository dependencies, rebuild and check the standalone file with the following commands.

```sh
uv run --with fonttools==4.62.1 python studio/pack.py
node studio/test.mjs
```

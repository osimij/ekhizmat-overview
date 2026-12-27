# Life-event cards

The pictures on the citizen portal's life-situation cards, drawn in code and saved as SVG: 64 cards, each by day and by night. **Read [docs/life-events-card-design-guide.md](../../docs/life-events-card-design-guide.md) before drawing or changing one.**

| File | What it is |
| --- | --- |
| `cards/<id>.mjs` | One card: its colour, inks, place and shapes |
| `kit.mjs`, `kit.glsl` | The colours, places and shapes every card shares, and the one camera and light. A change here changes all cards. |
| `render.mjs` | `node render.mjs <id> --draft` to look, `node render.mjs <id>` for the finished pictures (`out/`, `page/`) |
| `sheet.py` | A contact sheet, to judge the cards together |
| `pack.py` | Turns the finished pictures into SVG in `apps/citizen/assets/life-scenes/` |
| `shapes.py` | How: the outlines of the inks, as curves. Used by `pack.py`. |
| `check.mjs` | Is the set complete and within the guide's limits? |

`out/`, `page/` and `draft/` are not in git; `node render.mjs all` makes them again in under a minute. The studies that led here are in `../still/space/`.

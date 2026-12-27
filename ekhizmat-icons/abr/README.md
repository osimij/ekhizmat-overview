# Абр · life event illustrations

A proposal for the 64 life events: 16 drawn, 48 described in `events.mjs`. The portal does not use it yet.

`node ekhizmat-icons/abr/build.mjs` writes `svg/*.svg` and `index.html`.

## Rules

1. **Things, not people or arrows.** Two or three objects from the chain of steps: where it begins, what it passes through, what you take home. No faces, and nothing that reads as one (the car lost its bonnet line because it smiled).
2. **Full, clean silhouettes, no contour line.** Everything stands on y = 222 of a 240 grid. It must read at 64 px.
3. **Shade only with `above` / `below`, pattern only with `spot`.** All threads are vertical and share one 2.5-unit grid, even when the object is tilted. No gradients, blur or drop shadows.
4. **Dyes shift hue as they deepen** (`DYE` in `loom.mjs`). One lead dye, one counter dye and undyed silk in a picture. The ring pyramid is the exception.
5. **Related events share objects.** Divorce is the wedding stack, shared out.
6. **A flat pattern needs a reason.** Ikat spots go on cloth and painted things: quilts, cradle covers, teapots, stall fronts.

The feathering follows adras and atlas, on [UNESCO's list for Tajikistan since 2023](https://ich.unesco.org/en/RL/traditional-knowledge-and-skills-of-production-of-the-atlas-and-adras-fabrics-01484).

The SVGs use literal colours and clip groups, one file for both themes.

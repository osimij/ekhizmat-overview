# eKhizmat — instructions for AI agents

## One design contract

Before any UI/UX work — building or changing pages, styling, "polish", de-cluttering, design review — read [docs/design-guide.md](docs/design-guide.md) and follow it. It is the canonical design contract for every platform; `admin/services.html` is the reference implementation to compare against.

Definition of done for UI changes: `npm run lint:design-system` and `npm test` pass, plus the §11 verification review in the guide.

Life-event cards (the pictures on life-situation cards) have their own guide: read [docs/life-events-card-design-guide.md](docs/life-events-card-design-guide.md) before drawing or changing one. They are drawn in code in `ekhizmat-icons/life-cards/`; never edit `apps/citizen/assets/life-scenes/` by hand.

## One service catalogue

[docs/portal-catalogue/](docs/portal-catalogue/README.md) is the source of truth for what the new portal offers: 24 categories, 138 subcategories, 928 services, 25 document types and 62 life situations. Before any work that names, groups, counts, illustrates or searches services (icons, illustrations, UI, UX, copy, mock data), read its README, then look up what you need in `catalogue.md` or `catalogue.json`.

The citizen portal's `apps/citizen/services-data.js` is generated from it by `scripts/build-citizen-services.py`; never edit it by hand. Older service lists in the repo (`admin/src/mocks/nsi/`, `legacy/`) predate it. Where they disagree, the catalogue wins; tell the user about the difference before changing a live screen.

## Git: never commit `spatial/`

`spatial/` is the user's separate repository (the WebGL blur editor, github.com/osimij/spatial), checked out here only so `npm run art:hero` can read `spatial/dist`. **Never stage or commit it**: not its files, not a new submodule pointer, whatever the request says ("commit everything", "the current state of the project"). `.gitmodules` sets `ignore = all` so `git status` and `git diff` stay quiet about it; that is not permission to add it.

- Stage explicit paths (`git add <files>` or `git add --pathspec-from-file=<list>`), never `git add -A`, `git add .` or `git commit -a`.
- Before every commit, `git diff --cached --name-only` must not list `spatial`; if it does, `git restore --staged spatial`.
- Other agent sessions edit this working tree at the same time: never `git stash`, `git checkout -- .` or `git reset --hard`.

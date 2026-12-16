# Architecture and product decisions

## One static multi-page application

Vite serves clean HTML routes without iframes. This preserves browser history, deep links, full-screen presentation, keyboard behavior, and reliable screenshots. The launcher contains exactly four agency-facing destinations.

## One canonical design system

Home/Citizen supplied the baseline visual language. Proven workstation and back-office primitives from ЦОН, Ministry, and Admin were added as variants. Foundation files, the bundled NavJovid font, logo, icon sprite, dialog behavior, preferences, and platform switching exist only under `design-system/`.

The binding visual rules — action color, typography, surfaces, density variants per platform, and the polish method — live in [docs/design-guide.md](design-guide.md), the canonical design contract.

## Privacy on one shared origin

Only `ekh.preferences.*` and approved non-personal, app-namespaced settings may persist. Ministry application fixtures stay in memory. ЦОН uses an explicit storage allow-list and wipes citizen session data when the visit ends, is revoked, or the page reloads. Operator sign-in for ЦОН and Ministry may live in `sessionStorage` (`ekh.tson.arm`, `ekh.ministry.arm`) for the life of the tab so a normal refresh does not return to MFA; it must never include citizen fields. Deterministic query parameters affect a visit but do not overwrite saved preferences.

## One theme contract per console

Every page of a console resolves the theme the same way, before first paint:
query override → stored `ekh.preferences.theme` → OS preference. Two Admin
pages (`admin/services.html`, `admin/forms.html`) were pinned to
`data-system-theme` so screenshot runs always matched the host OS; the cost was
that navigating registry → form editor flipped the whole console from dark to
light, and the profile popover's theme choice was disabled on two pages out of
seven. Screenshot runs pass `?theme=` explicitly, which the shared boot script
honours, so the pin bought nothing the query parameter does not.

The `data-system-theme` mechanism stays in `design-system/js/preferences.js`
for surfaces that genuinely must follow the OS (embedded or kiosk views); no
page uses it today.

## Presentation and developer separation

Normal and `?present=1` views contain no developer chrome. `?dev=1` deliberately enables reset/debug/material controls. ЦОН's demo controller is not initialized outside developer mode, so its hidden keyboard panel cannot appear during a presentation.

## Stable shared assets

All runtime icon references use `/design-system/assets/icons.svg#…`. Vite copies the sprite to the same stable production path after bundling. This avoids local sprite copies and prevents hashed-asset rewrites from breaking dynamically generated icons.

## Archived originals

The old application folders are retained under `legacy/` for reference but are excluded from build inputs and launcher destinations. The Git tag `pre-unified-2026-07-27` is the authoritative recovery point. Generated dependencies, `.DS_Store` files, and redundant active-route copies are removed rather than carried into the new architecture.

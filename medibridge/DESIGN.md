# MediBridge design system

The workspace and the public landing page share one visual world: a calm, low-contrast
clinical surface where the only loud colour is an emergency.

## Tokens

Defined once in `app/globals.css` as Tailwind v4 `@theme` entries, so utilities such as
`bg-mist`, `text-ink` and `border-line` come straight from them.

| Token | Value | Use |
| --- | --- | --- |
| `--color-ink` | `#14233b` | Body text, headings, illustration line work |
| `--color-muted` | `#4c5b70` | Secondary text, placeholders, captions |
| `--color-sky` | `#56cbf9` | Primary action fill, brand mark |
| `--color-mint` | `#81f4e1` | Illustration fill only |
| `--color-mist` | `#e9f8ff` | Selected nav item, info surfaces, icon tiles |
| `--color-rose` | `#ff729f` | Emergency and urgent warnings only |
| `--color-line` | `#d3c4d1` | Hairline borders and dividers |
| `--color-paper` | `#f8fafc` | Page ground for auth and landing bands |
| `--color-deep` | `#16728d` | Links on white, brand period |
| `--color-alert` | `#fff6df` | Offline and error banners, safety panel |
| `--color-danger` | `#a72d59` | Emergency nav icon, flagged result |

Soft fills used next to the tokens: `#d6faf2` (success/plain-language), `#ffe2ec`
(rose tint), `#e8efff`, `#d9f4ee`, `#e6efff`, `#efe9f5` (avatar and tile tones),
`#b5e6f8` (tinted border on mist panels).

Type: Plus Jakarta Sans (400–800), loaded from the Google Fonts stylesheet at the top of
`app/globals.css`. Base size 14px. Headings are 800 weight with `-0.045em` to `-0.06em`
tracking; body copy sits at 15–16px with `leading-relaxed`. Numeric data uses
`tabular-nums`.

Shape and spacing: 12px radius (`rounded-xl`) for controls and cards, 16px
(`rounded-2xl`) for panels and hero surfaces. Touch targets are 44px minimum
(`min-h-11`/`min-h-12`, mobile nav `min-h-14`). Spacing follows the 8px grid; section
rhythm is 48/64/96px.

## Shared components

- `components/ui/icon.js` — 29-path stroked icon set (1.7 stroke) plus `BrandMark`.
- `components/ui/primitives.js` — `Button` (primary/outline/danger, `href` or `onClick`),
  `Badge`, `Tile`, `Avatar`, `Brand`, `Heading`, `Empty`, `Input`, and the `card`,
  `field`, `link` class strings.
- `components/charts/pain-trend.js` — the recovery line chart, labelled for screen
  readers.
- `components/layouts/app-shell.js` — sidebar, header, notifications panel, mobile bottom
  bar, footer and toast; active state from `usePathname`.
- `components/layouts/role-shell.js` — resolves today's date per request and provides it
  to the demo store.
- `components/shared/` — appointment card, auth forms, help panel.

## Rules

- Pink is reserved for emergencies and urgent warnings; never decoration.
- Status is never colour alone — every badge and step carries its own word.
- One primary action per screen; secondary actions are outline buttons.
- Playful illustration lives inside mint/sky shapes with ink outlines; UI chrome stays
  flat, 1px and shadow-free except for the notification and toast surfaces.
- Focus is always visible (2px `currentColor` outline), and every animation collapses
  under `prefers-reduced-motion`.

# Theming

A theme is a flat set of about 24 colour **tokens** — surfaces, ink, the accent roles and the status colours. On the DOM
they become CSS variables, so every component (and your own CSS) reads the same source.

| Token                          | CSS variable                            | Used for                                   |
| ------------------------------ | --------------------------------------- | ------------------------------------------ |
| `bg`                           | `--bg`                                  | Page background                            |
| `s1` `s2` `s3`                 | `--s1` `--s2` `--s3`                    | Surfaces: cards, fields, hover             |
| `on` `onVar`                   | `--on` `--on-var`                       | Text: primary and muted                    |
| `outline` `track`              | `--outline` `--track`                   | Hairlines, slider and progress tracks      |
| `primary` `onPrimary`          | `--primary` `--on-primary`              | The accent and the ink on it               |
| `pc` `onPc`                    | `--pc` `--on-pc`                        | Primary container (tonal fills, selection) |
| `tertiary` `onTertiary`        | `--tertiary` `--on-tertiary`            | The second accent and the ink on it        |
| `tc` `onTc`                    | `--tc` `--on-tc`                        | Tertiary container (tonal fills, FAB)      |
| `ok` `warn` `crit` (+ `okC` …) | `--ok` `--warn` `--crit` (+ `--ok-c` …) | Status colours and their containers        |
| `onStatus`                     | `--on-status`                           | Ink on a solid status fill                 |
| `scrim`                        | `--scrim`                               | Behind dialogs                             |

## Built-in palettes

23 palettes × dark and light. Each one is four numbers in **oklch** (a primary hue and chroma, a secondary hue and
chroma); the engine derives every token with fixed lightness steps and converts it to sRGB — so React Native, which
understands neither `oklch()` nor CSS variables, gets the very same colours.

```tsx
import { getTheme, PALETTE_LIST } from '@lazarus-ui/web'

const theme = getTheme('electropop', 'light')
PALETTE_LIST.map((p) => p.label) // ['Palenight', 'Oceanic', 'Stormy morning', …]
```

## Your own palette

`createTheme` builds a theme from a built-in palette, from your own seed, or both — then lets you pin any token:

```tsx
import { createTheme } from '@lazarus-ui/web'

// A brand hue: everything else (surfaces, containers, ink) is derived.
const green = createTheme({ seed: { h: 150, c: 0.14 }, scheme: 'light' })

// Two hues: the second one drives `tertiary` and its container.
const duo = createTheme({ seed: { h: 25, c: 0.18, h2: 250, c2: 0.12 } })

// Start from a palette and pin exact colours.
const brand = createTheme({
  palette: 'cobalt',
  scheme: 'dark',
  tokens: { primary: '#4f8cff', crit: '#ff4d6d' },
})
```

| Option        | Meaning                                                                    |
| ------------- | -------------------------------------------------------------------------- |
| `palette`     | Start from a built-in palette (default `palenight`).                       |
| `seed`        | `{ h, c, h2?, c2? }` — hue in degrees, chroma 0–0.37. Wins over `palette`. |
| `scheme`      | `'dark'` (default) or `'light'`.                                           |
| `tokens`      | Exact colours for any token, applied last.                                 |
| `shadowColor` | Colour of the card and button shadows.                                     |

## Contrast

Every built-in palette keeps its text pairs at **WCAG AA (4.5:1)** in both schemes — ink on every surface, `onPrimary`
on `primary`, `onTertiary` on `tertiary`, ink on each container, status colours on surfaces and containers, `onStatus` on
a status fill. A test holds all 23 palettes to it. A seed of your own or a pinned token can break a pair, so check it with
`contrastRatio`:

```tsx
import { contrastRatio, createTheme } from '@lazarus-ui/web'

const t = createTheme({ seed: { h: 95, c: 0.2 }, scheme: 'light' })
contrastRatio(t.onPrimary, t.primary) // ≥ 4.5 for body text, ≥ 3 for large text and icons
```

## Several themes on one page

`ThemeScope` puts a theme on a subtree — a light preview inside a dark app, a branded section, a sidebar in another
palette:

```tsx
;<ThemeScope theme={getTheme('peach', 'light')} style={{ padding: 24, borderRadius: 20 }}>
  <Button>Light, peach</Button>
</ThemeScope>
```

## Reading the theme in your own CSS

The variables are plain CSS, so styled-components, CSS modules, Tailwind (`bg-[var(--s2)]`) and inline styles can all
use them:

```css
.my-card {
  background: var(--s1);
  color: var(--on);
  border: 1px solid var(--outline);
}
.my-card:hover {
  background: var(--s2);
}
```

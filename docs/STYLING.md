# Styling conventions

How the DOM components (`@unspoken/vessel-ui`) are styled, and the rules every component follows. The conventions follow
the headless and styled libraries that set the bar today — [Radix](https://www.radix-ui.com/primitives/docs/guides/styling),
[React Aria](https://react-spectrum.adobe.com/react-aria/styling.html), [Base UI](https://base-ui.com/react/handbook/styling)
and [Ark UI](https://ark-ui.com/docs/guides/styling) — and the CSS platform features they rely on.

## Goals

1. **Your CSS wins.** Any rule you write overrides the library without `!important` or a specificity fight.
2. **Every part and every state is addressable** with a stable, documented selector.
3. **No runtime styling.** Plain CSS files, no CSS-in-JS: nothing to inject, nothing to hydrate, works in React Server
   Components, nothing to install beside React.
4. **Accessible by default**: keyboard focus, reduced motion, high-contrast mode, touch devices, right-to-left text.

## Files

Every component module has a CSS file next to it and imports it (`buttons.tsx` → `import './buttons.css'`). The shared
rules — the layer, the utilities, reduced motion — are in `src/styles/base.css`; the spring easings, font stacks and
keyframes are in `src/styles/motion.css`, generated from `@unspoken/vessel-ui-core` (`src/css.ts`, the same source React
Native Web injects) by `npm run css`. `system.ts` (imported by every component) brings both in. Any bundler that handles CSS imports (Vite, Next.js, webpack,
Parcel, Rspack, esbuild) picks them up; importing a component brings exactly its own CSS.

## The cascade layer

Every rule sits in `@layer vessel`. Styles outside any layer beat layered ones whatever their specificity, so your
`.my-button { background: … }` simply wins. If you use layers yourself, declare the order once, first:

```css
@layer reset, vessel, app;
```

A global reset outside a layer (`button { all: unset }`) would also beat the library — put resets in a layer below
`vessel`.

## Class names: BEM

Each component is a **block**, each of its parts an **element**:

| Selector                 | Meaning                                     |
| ------------------------ | ------------------------------------------- |
| `.vsl-button`            | Block — the component's root.               |
| `.vsl-button__icon`      | Element — a part, always inside its block.  |
| `.vsl-text-field__input` | Element of a multi-word block (kebab case). |

Rules:

- Prefix `vsl-`, then the component name in kebab case. Elements use `__`. A name is API: changing one is a
  breaking change, and the changelog says so (before 1.0 a minor version may bring one).
- Every element a user might reasonably restyle gets a class; there are no anonymous hashed classes.
- Selectors are one class deep wherever possible (`.vsl-button__icon`, not `.vsl-button .vsl-button__icon`), so
  overriding never needs more than one class.
- A primitive that other components compose (`Icon`) is styled through `:where()` (zero specificity), so the
  composing component's element class wins.

## Variants and states: data attributes

Modifiers are **data attributes**, not modifier classes. They are visible in the DOM, never combine into class
explosions, and read like the props that set them:

| Attribute                       | Set by                                                 |
| ------------------------------- | ------------------------------------------------------ |
| `data-variant="tonal"`          | `variant` prop                                         |
| `data-size="small"`             | `size` prop                                            |
| `data-tone="crit"`              | `tone` prop (`data-color` for a `color` role)          |
| `data-selected`, `data-checked` | selection (`data-checked="mixed"` for a tri-state box) |
| `data-disabled`, `data-invalid` | `disabled`, `error`                                    |
| `data-open`, `data-active`      | an open popup, the current item                        |
| `data-dragging`, `data-editing` | transient interaction states                           |

A boolean state is present (`data-selected=""`) or absent — style it with `[data-selected]`. ARIA attributes stay for
assistive technology; styles key on the data attributes so they read the same across components.

## Dynamic values: custom properties

A value that comes from a prop (a colour, a width) or from state (a fill percentage) is passed as an inline custom
property and used in the CSS — never as an inline declaration of the property itself, so a stylesheet can still
override the property:

```tsx
const fill = <div className="vsl-progress__fill" style={{ '--_pct': '42%' } as CSSProperties} />
```

```css
.vsl-progress__fill {
  width: var(--_pct);
}
```

A component's internal variables start with `--_` (`--_bg`, `--_pct`) and are not API. They are declared on the element
that reads them, or on the component's root when several of its own parts read the same value (Slider's `--_pct`),
and never read outside the component. Public tokens (`--vsl-button-height`, `--vsl-chip-selected-bg`, …) are documented
on each component page; a prop that has a token (`color`, `width`, `radius`) sets that token inline.

The one deliberate exception is the **style-shorthand props**, which exist to write an inline style for you: the layout
props every root takes (`width`, `flex`, `margin`, …), the box props of `View` / `Stack` / `Grid` (`padding`, `bg`,
`radius`, `direction`, `gap`, …) and `Text`'s overrides (`size`, `weight`, `tracking`, `lineHeight`, `align`, a custom
`color`, `truncate={n}`). They land on the element as ordinary inline declarations, exactly like `style`, and are left
out when the prop is not given, so the CSS defaults (a `Stack` is a column with an 8px gap) stay in the stylesheet.

## Sizes

Every length follows the global knobs. Write them out in full — CSS custom properties resolve where they are
declared, so a shared helper variable would ignore a `--vsl-scale` set lower in the tree:

```css
height: var(--vsl-button-height, calc(48px * var(--vsl-scale, 1)));              /* a dimension token */
border-radius: var(--vsl-button-radius, calc(24px * var(--vsl-scale, 1) * var(--vsl-radius-scale, 1)));
font-size: var(--vsl-button-font-size, calc(15px * var(--vsl-scale, 1) * var(--vsl-font-scale, 1)));
gap: calc(8px * var(--vsl-scale, 1));                                            /* no token */
```

A hairline (1px) stays 1px, and a circle by meaning (`50%`: a radio, a status dot) stays round. A test
(`src/styles/knobs.test.ts`) fails on any other length, corner or text that misses a knob.

## Interaction and accessibility rules

- **Focus**: `:focus-visible` with `outline: var(--vsl-focus-ring, 2px solid var(--vsl-primary))` — one token re-colours
  every focus ring (box-shadow rings disappear in forced-colours mode, so it is an outline).
- **Hover** only under `@media (hover: hover)`, so a tap on a phone doesn't leave a sticky hover.
- **Reduced motion**: `base.css` makes transitions instant and stops decorative loops under
  `prefers-reduced-motion: reduce`. A loader that must keep moving marks its root `data-motion="essential"`.
- **Forced colours** (Windows high contrast): a state shown only by background colour also gets a border or outline
  under `@media (forced-colors: active)`.
- **Right-to-left**: spacing uses logical properties (`padding-inline`, `margin-inline-start`, `inset-inline-end`).
  Geometry that follows the pointer also mirrors: slider fills and fader handles use `inset-inline-*`, and the pointer
  maths and arrow keys read the nearest `[dir]`.
- **Floating layers** (`Select floating`, `Tooltip`) use `popover="manual"`, so they sit in the browser's top layer
  above any `overflow` or `z-index`. JS sets `--_fx` / `--_fy` / `--_fw` and `data-side`; the CSS positions with
  `position: fixed`. The layer stays in the DOM tree, so theme custom properties still inherit.
- **React Server Components**: every component module starts with `'use client'`.

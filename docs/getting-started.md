# Getting started

VesselUI is a React component library with **one design and two renderers**: `@vessel-ui/web` for React DOM and
`@vessel-ui/native` for React Native (iOS, Android and the web through react-native-web). Both are driven by
`@vessel-ui/core` — a pure TypeScript engine with the palettes, theme tokens, grid maths and icons.

This guide covers the DOM package; for the other one see [React Native](#/docs/native). Everything here works the same in Vite, Next.js, Remix or any React 19 app.

## Install

The packages ship as TypeScript sources and are not on npm yet. Add the repository to your project and let your bundler
compile them:

```bash
git submodule add https://github.com/polushkin-a/LazarusUI vessel-ui
```

Then add `vessel-ui/packages/*` to your npm workspaces (or point a path alias at them):

```json
{
  "workspaces": ["vessel-ui/packages/*"]
}
```

Peer dependencies: `react` 19+ and `react-dom` 19+. There is no CSS-in-JS runtime: every component imports its own
plain CSS file, so your bundler has to handle CSS imports — Vite, Next.js, webpack (with `css-loader`) and Parcel all do
out of the box. Only the CSS of the components you import ends up in your bundle.

> **Next.js:** add `transpilePackages: ['@vessel-ui/web', '@vessel-ui/core']` to `next.config.js` so the sources
> are compiled like your own code. Component modules are marked `'use client'`, so they work from Server Components.

## Set up the theme

Wrap your app once. `VesselProvider` puts the theme's colours on a wrapper element as CSS variables (`fonts` also
loads the UI fonts, see [Fonts](#fonts)):

```tsx
import { createTheme, VesselProvider } from '@vessel-ui/web'

const theme = createTheme({ palette: 'palenight', scheme: 'dark' })

export function App() {
  return (
    <VesselProvider theme={theme} fonts>
      <YourApp />
    </VesselProvider>
  )
}
```

Prefer the variables on `<html>` (so your own CSS outside the provider can read `var(--vsl-primary)` too)? Use the two
building blocks instead:

```tsx
import { VesselGlobalStyle, useThemeVars, getTheme } from '@vessel-ui/web'

function App() {
  useThemeVars(getTheme('oceanic', 'light'), 'light')
  return (
    <>
      <VesselGlobalStyle fonts />
      <YourApp />
    </>
  )
}
```

## Use a component

```tsx
import { iconArrowForward } from '@vessel-ui/core/icons'
import { Button, Stack, TextField } from '@vessel-ui/web'

export function SignIn() {
  return (
    <Stack gap={16} width={360}>
      <TextField label="Email" type="email" />
      <Button block icon={iconArrowForward}>
        Continue
      </Button>
    </Stack>
  )
}
```

## Import one component at a time

Every component lives in its own module and can be imported on its own — the module pulls in nothing but what it uses:

```tsx
import { Button } from '@vessel-ui/web/buttons'
import { Select } from '@vessel-ui/web/select'
import { Toggle } from '@vessel-ui/web/toggle'
```

The root import (`@vessel-ui/web`) is tree-shakable too: a bundler drops the components you don't import, so a `Button`
costs the same from either. The module names are listed at the top of every component page.

## Icons

Pass an icon itself: each one is its own export, and only those you import are bundled. Any 24×24 SVG path works too.

```tsx
import { iconBolt } from '@vessel-ui/core/icons'
;<Button icon={iconBolt}>Run</Button>
```

To write names instead, `icon="bolt"`, register the icons once, at startup. The glyphs the components draw by
themselves (close, chevrons, check, the status icons …) are registered already:

```tsx
import { iconBolt, iconRocketLaunch, registerIcons } from '@vessel-ui/core/icons'

registerIcons({ bolt: iconBolt, rocket_launch: iconRocketLaunch, logo: 'M12 2 …' /* any 24×24 path */ })
```

A plain name is the outlined glyph; its filled form is `<name>_fill` (`iconBoltFill`). Selected tabs, segments, icon
buttons and icon cells, badges, alerts and toasts draw the filled one. Register both for an icon you use there
(`registerIcons({ home: iconHome, home_fill: iconHomeFill })`); without it the outlined glyph stays.

`import '@vessel-ui/web/all-icons'` registers the whole set (about 180 KB, 60 KB gzipped). A name that is not registered
draws a generic glyph and logs a warning that says how to register it. The code samples on this site use names.

**Next.js (App Router):** components draw in the browser as well as on the server, so the registry has to be filled in
both. Register names in the client component around your app; an import in a server layout alone does nothing. An icon
passed itself needs none of this.

```tsx
// app/providers.tsx, rendered by app/layout.tsx around its children
'use client'
import '@vessel-ui/web/all-icons' // or registerIcons({ … })

export function Providers({ children }: { children: ReactNode }) {
  return <VesselProvider theme={theme}>{children}</VesselProvider>
}
```

## Fonts

The UI faces are **Onest** and **Geist Mono**. Nothing is fetched from a third party by default: pass `fonts` to
`VesselProvider` (or render `<VesselGlobalStyle fonts />`) to load them from Google Fonts. Without it the stacks fall
back to system fonts; to self-host them or use your own families, set the font variables:

```tsx
<VesselProvider theme={theme} fontFamily="Inter, sans-serif" monoFamily="'JetBrains Mono', monospace">
```

## Next steps

- [Theming](#/docs/theming) — palettes, light and dark, your own colours.
- [Customization](#/docs/customization) — sizes, units, flex, typography, tokens, class names.
- [React Native](#/docs/native) — the same controls and the touch grid on iOS and Android.
- [Components](#/components/button) — every component with live, editable examples.
